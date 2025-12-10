import {
  App,
  MarkdownView,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  WorkspaceLeaf,
} from "obsidian";
import {ChromaService} from "./ChromaService";
import {ChromaContextView, VIEW_TYPE_CHROMA_CONTEXT} from "./ChromaContextView";

interface ChromaContextSettings {
  chromaHost: string;
  chromaPort: string;
  chromaSsl: boolean;
  collectionName: string;
  maxResults: number;
}

const DEFAULT_SETTINGS: ChromaContextSettings = {
  chromaHost: "localhost",
  chromaPort: "8087",
  chromaSsl: false,
  collectionName: "notes",
  maxResults: 8,
};

export default class ChromaContextPlugin extends Plugin {
  settings: ChromaContextSettings;
  chromaService: ChromaService;
  contextView: ChromaContextView | null = null;

  async onload() {
    await this.loadSettings();
    this.chromaService = new ChromaService(
      this.settings.chromaHost,
      this.settings.chromaPort,
      this.settings.chromaSsl,
      this.settings.collectionName,
    );

    // Register the view
    this.registerView(VIEW_TYPE_CHROMA_CONTEXT, (leaf) => {
      const view = new ChromaContextView(leaf, this);
      this.contextView = view;
      return view;
    });

    // Add ribbon icon
    this.addRibbonIcon("brain-circuit", "Find Related Notes", () => {
      this.activateView();
    });

    // Add command
    this.addCommand({
      id: "find-related-notes",
      name: "Find Related Notes",
      callback: () => {
        this.findRelatedNotes();
      },
    });

    // Add command to open view
    this.addCommand({
      id: "open-chroma-context-view",
      name: "Open Chroma Context View",
      callback: () => {
        this.activateView();
      },
    });

    // Add settings tab
    this.addSettingTab(new ChromaContextSettingTab(this.app, this));

    // Auto-open the view on startup
    this.app.workspace.onLayoutReady(() => {
      this.activateView();
    });
  }

  async activateView() {
    const {workspace} = this.app;
    let leaf: WorkspaceLeaf | null = null;
    const leaves = workspace.getLeavesOfType(VIEW_TYPE_CHROMA_CONTEXT);

    if (leaves.length > 0) {
      leaf = leaves[0];
    } else {
      leaf = workspace.getRightLeaf(false);
      if (!leaf) {
        new Notice("Could not open Chroma Context view: no available leaf");
        return;
      }
      await leaf.setViewState({type: VIEW_TYPE_CHROMA_CONTEXT, active: true});
    }
    workspace.revealLeaf(leaf);
  }

  async findRelatedNotes() {
    // Try to get the active markdown view
    let activeView = this.app.workspace.getActiveViewOfType(MarkdownView);

    // If no active markdown view, try to get the active file directly
    if (!activeView) {
      const activeFile = this.app.workspace.getActiveFile();
      if (activeFile && activeFile.extension === "md") {
        // Find any markdown view showing this file
        const leaves = this.app.workspace.getLeavesOfType("markdown");
        for (const leaf of leaves) {
          const view = leaf.view as MarkdownView;
          if (view.file && view.file.path === activeFile.path) {
            activeView = view;
            break;
          }
        }
      }
    }

    if (!activeView) {
      new Notice(
        "No active markdown note found. Please open a markdown note and try again.",
      );
      return;
    }

    const file = activeView.file;
    if (!file) {
      new Notice("No file in active view");
      return;
    }

    const contextView = this.app.workspace.getLeavesOfType(
      VIEW_TYPE_CHROMA_CONTEXT,
    )[0]?.view as ChromaContextView;
    if (!contextView) {
      new Notice("Chroma Context view not open");
      await this.activateView();
      return;
    }

    contextView.setLoading(true);

    try {
      // Test connection first
      const isConnected = await this.chromaService.testConnection();
      if (!isConnected) {
        throw new Error("Cannot connect to ChromaDB");
      }

      // Get note content - use selection if available, otherwise full note
      console.log("Processing file:", file.path);
      console.log("File name:", file.name);

      let content: string;
      let isSelection = false;

      // Check if there's selected text in the active view
      const editor = activeView.editor;
      const selection = editor.getSelection();

      if (selection && selection.trim().length > 0) {
        content = selection;
        isSelection = true;
        console.log("Using selected text, length:", content.length);
      } else {
        content = await this.app.vault.read(file);
        console.log("Using full note content, length:", content.length);
      }

      // Extract text chunks for query
      const queryTexts = this.chromaService.extractTextFromNote(content);
      if (queryTexts.length === 0) {
        throw new Error("No meaningful content found in note");
      }

      // Query ChromaDB
      const results = await this.chromaService.queryCollection(
        queryTexts,
        this.settings.maxResults,
      );

      // Update view with results
      contextView.updateResults(results, file, isSelection);

      if (results.length === 0) {
        new Notice("No related notes found");
      } else {
        new Notice(
          `Found ${results.length} related note${results.length === 1 ? "" : "s"}`,
        );
      }
    } catch (error) {
      console.error("Error finding related notes:", error);
      new Notice(`Error: ${error.message}`);
      contextView.updateResults([], file, false);
    } finally {
      contextView.setLoading(false);
    }
  }

  async searchByText(searchText: string) {
    const contextView = this.app.workspace.getLeavesOfType(
      VIEW_TYPE_CHROMA_CONTEXT,
    )[0]?.view as ChromaContextView;
    if (!contextView) {
      new Notice("Chroma Context view not open");
      await this.activateView();
      return;
    }

    contextView.setLoading(true);

    try {
      // Test connection first
      const isConnected = await this.chromaService.testConnection();
      if (!isConnected) {
        throw new Error("Cannot connect to ChromaDB");
      }

      console.log("Searching by custom text:", searchText);

      // Extract text chunks for query
      const queryTexts = this.chromaService.extractTextFromNote(searchText);
      if (queryTexts.length === 0) {
        throw new Error("No meaningful content in search text");
      }

      // Query ChromaDB
      const results = await this.chromaService.queryCollection(
        queryTexts,
        this.settings.maxResults,
      );

      // Update view with results - pass null for file and set isCustomSearch to true
      contextView.updateResults(results, null, false, true);

      if (results.length === 0) {
        new Notice("No related notes found");
      } else {
        new Notice(
          `Found ${results.length} related note${results.length === 1 ? "" : "s"}`,
        );
      }
    } catch (error) {
      console.error("Error searching by text:", error);
      new Notice(`Error: ${error.message}`);
      contextView.updateResults([], null, false, true);
    } finally {
      contextView.setLoading(false);
    }
  }

  onunload() {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_CHROMA_CONTEXT);
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    // Update service with new settings
    this.chromaService = new ChromaService(
      this.settings.chromaHost,
      this.settings.chromaPort,
      this.settings.chromaSsl,
      this.settings.collectionName,
    );
  }
}

class ChromaContextSettingTab extends PluginSettingTab {
  plugin: ChromaContextPlugin;

  constructor(app: App, plugin: ChromaContextPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const {containerEl} = this;
    containerEl.empty();

    containerEl.createEl("h2", {text: "Chroma Context Settings"});

    new Setting(containerEl)
      .setName("HTTP Wrapper Host")
      .setDesc("Hostname or IP address of your HTTP wrapper server")
      .addText((text) =>
        text
          .setPlaceholder("localhost")
          .setValue(this.plugin.settings.chromaHost)
          .onChange(async (value) => {
            this.plugin.settings.chromaHost = value.trim();
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("HTTP Wrapper Port")
      .setDesc("Port number of your HTTP wrapper server")
      .addText((text) =>
        text
          .setPlaceholder("8087")
          .setValue(this.plugin.settings.chromaPort)
          .onChange(async (value) => {
            this.plugin.settings.chromaPort = value.trim();
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Use SSL")
      .setDesc("Connect to HTTP wrapper using SSL/HTTPS")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.chromaSsl)
          .onChange(async (value) => {
            this.plugin.settings.chromaSsl = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Collection Name")
      .setDesc("Name of the ChromaDB collection containing your notes")
      .addText((text) =>
        text
          .setPlaceholder("notes")
          .setValue(this.plugin.settings.collectionName)
          .onChange(async (value) => {
            this.plugin.settings.collectionName = value.trim();
            await this.plugin.saveSettings();
          }),
      );

    const maxResultsSetting = new Setting(containerEl)
      .setName("Max Results")
      .setDesc("Maximum number of related notes to show")
      .addSlider((slider) =>
        slider
          .setLimits(3, 20, 1)
          .setValue(this.plugin.settings.maxResults)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.maxResults = value;
            await this.plugin.saveSettings();
            // Update the displayed value
            maxResultsSetting.setName(`Max Results (${value})`);
          }),
      );

    // Set initial name with current value
    maxResultsSetting.setName(
      `Max Results (${this.plugin.settings.maxResults})`,
    );

    // Test connection button
    new Setting(containerEl)
      .setName("Test Connection")
      .setDesc("Test connection to HTTP wrapper")
      .addButton((button) =>
        button.setButtonText("Test Connection").onClick(async () => {
          button.setButtonText("Testing...");
          try {
            const isConnected =
              await this.plugin.chromaService.testConnection();
            button.setButtonText(isConnected ? "✅ Connected" : "❌ Failed");
            setTimeout(() => button.setButtonText("Test Connection"), 2000);
          } catch (error) {
            button.setButtonText("❌ Error");
            setTimeout(() => button.setButtonText("Test Connection"), 2000);
          }
        }),
      );
  }
}
