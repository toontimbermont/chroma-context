import {ItemView, WorkspaceLeaf, Notice, TFile, MarkdownView} from "obsidian";
import type {ChromaResult} from "./ChromaService";

export const VIEW_TYPE_CHROMA_CONTEXT = "chroma-context-view";

export class ChromaContextView extends ItemView {
  private results: ChromaResult[] = [];
  private isLoading = false;
  private plugin: any;
  private currentFile: TFile | null = null;
  private isSelection = false;
  private isCustomSearch = false;
  private searchInput: HTMLInputElement | null = null;

  constructor(leaf: WorkspaceLeaf, plugin: any) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType() {
    return VIEW_TYPE_CHROMA_CONTEXT;
  }

  getDisplayText() {
    return "Chroma Context";
  }

  async onOpen() {
    const container = this.containerEl.children[1];
    container.empty();

    // Header with controls
    const headerDiv = container.createDiv({cls: "chroma-header"});
    headerDiv.createEl("h4", {text: "Related Notes"});

    const controlsDiv = headerDiv.createDiv({cls: "chroma-controls"});

    const refreshButton = controlsDiv.createEl("button", {
      text: "🔍",
      cls: "chroma-refresh-button",
      attr: {"aria-label": "Find related notes"},
    });
    refreshButton.addEventListener("click", () => {
      this.plugin.findRelatedNotes();
    });

    const connectionButton = controlsDiv.createEl("button", {
      text: "📡",
      cls: "chroma-connection-button",
      attr: {"aria-label": "Test Chroma connection"},
    });
    connectionButton.addEventListener("click", async () => {
      const isConnected = await this.plugin.chromaService.testConnection();
      new Notice(
        isConnected ? "Chroma connection: OK" : "Chroma connection: Failed",
      );
    });

    // Custom search input
    const searchDiv = container.createDiv({
      cls: "chroma-search-input-container",
    });
    this.searchInput = searchDiv.createEl("input", {
      type: "text",
      placeholder: "Search by text...",
      cls: "chroma-search-input",
    });

    const searchButton = searchDiv.createEl("button", {
      text: "Search",
      cls: "chroma-search-button",
    });

    const handleSearch = () => {
      const query = this.searchInput?.value?.trim();
      if (query && query.length > 0) {
        this.plugin.searchByText(query);
      } else {
        new Notice("Please enter a search term");
      }
    };

    searchButton.addEventListener("click", handleSearch);
    this.searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        handleSearch();
      }
    });

    this.renderContent();
  }

  async onClose() {
    // Cleanup if needed
  }

  private async insertNoteLink(filename: string, filePath: string) {
    // Simple approach - try to insert into any available markdown editor
    try {
      // Try to find any markdown view with an editor
      let markdownView: MarkdownView | null = null;
      let editor: any = null;

      // Method 1: Try to get the active markdown view
      markdownView = this.app.workspace.getActiveViewOfType(MarkdownView);

      // Method 2: If no active view, look for any markdown view in the workspace
      if (!markdownView) {
        const leaves = this.app.workspace.getLeavesOfType("markdown");
        for (const leaf of leaves) {
          const view = leaf.view as MarkdownView;
          if (view && view.editor) {
            markdownView = view;
            break;
          }
        }
      }

      // Method 3: Check all leaves for any markdown view with an editor
      if (!markdownView) {
        this.app.workspace.iterateAllLeaves((leaf) => {
          if (
            !markdownView &&
            leaf.view instanceof MarkdownView &&
            (leaf.view as MarkdownView).editor
          ) {
            markdownView = leaf.view as MarkdownView;
            return false; // Stop iteration
          }
        });
      }

      if (!markdownView) {
        new Notice(
          "No markdown editor found. Please open a markdown note in edit mode and try again.",
        );
        return;
      }

      // Get the editor - prioritize the direct editor property
      editor = markdownView.editor;

      if (!editor) {
        new Notice(
          "The markdown note must be in edit mode to insert links. Please switch to edit mode and try again.",
        );
        return;
      }

      // Create the link text - use filename without extension as the display text
      const displayName = filename.replace(/\.md$/, "");
      const linkText = `[[${filePath.replace(/\.md$/, "")}|${displayName}]]`;

      // Insert the link at the current cursor position
      const cursor = editor.getCursor();
      editor.replaceRange(linkText, cursor);

      // Position cursor after the inserted link
      const newCursor = {
        line: cursor.line,
        ch: cursor.ch + linkText.length,
      };
      editor.setCursor(newCursor);

      // Focus the editor so user can see the inserted link
      this.app.workspace.setActiveLeaf(markdownView.leaf);
      if (editor.focus) {
        editor.focus();
      }

      new Notice(`Link to "${displayName}" inserted!`);
    } catch (error) {
      console.error("Error inserting link:", error);
      new Notice(
        "Failed to insert link. Please make sure you have a markdown note open in edit mode.",
      );
    }
  }

  setLoading(loading: boolean) {
    this.isLoading = loading;
    this.renderContent();
  }

  updateResults(
    results: ChromaResult[],
    currentFile: TFile | null = null,
    isSelection: boolean = false,
    isCustomSearch: boolean = false,
  ) {
    this.results = results;
    this.currentFile = currentFile;
    this.isSelection = isSelection;
    this.isCustomSearch = isCustomSearch;
    this.renderContent();
  }

  private renderContent() {
    const container = this.containerEl.children[1];
    const existingContent = container.querySelector(".chroma-content");
    if (existingContent) {
      existingContent.remove();
    }

    const contentDiv = container.createDiv({cls: "chroma-content"});

    if (this.isLoading) {
      contentDiv.createEl("div", {
        text: "Searching for related notes...",
        cls: "chroma-loading-message",
      });
      return;
    }

    if (this.results.length === 0) {
      const emptyDiv = contentDiv.createDiv({cls: "chroma-empty-message"});
      emptyDiv.createEl("p", {
        text: "No related notes found.",
      });
      emptyDiv.createEl("p", {
        text: "Click 🔍 to search for notes related to the current note.",
      });
      return;
    }

    // Group results by file
    const fileGroups = new Map<string, ChromaResult[]>();
    this.results.forEach((result) => {
      const path = result.metadata.path;
      if (!fileGroups.has(path)) {
        fileGroups.set(path, []);
      }
      fileGroups.get(path)!.push(result);
    });

    // Add search mode indicator
    if (this.results.length > 0) {
      const statusDiv = contentDiv.createDiv({cls: "chroma-search-status"});
      let modeText: string;
      if (this.isCustomSearch) {
        modeText = "Based on custom search";
      } else if (this.isSelection) {
        modeText = "Based on selected text";
      } else {
        modeText = "Based on full note";
      }
      statusDiv.createEl("small", {
        text: modeText,
        cls: "chroma-mode-indicator",
      });
    }

    // Render grouped results
    fileGroups.forEach((chunks, filePath) => {
      // Skip the current file
      if (this.currentFile && filePath === this.currentFile.path) {
        return;
      }

      const fileDiv = contentDiv.createDiv({cls: "chroma-file-group"});

      // File header
      const headerDiv = fileDiv.createDiv({cls: "chroma-file-header"});
      const filename = chunks[0].metadata.filename;
      const folder = chunks[0].metadata.folder;

      // Left side: file info
      const fileInfoDiv = headerDiv.createDiv({cls: "chroma-file-info"});

      const fileLink = fileInfoDiv.createEl("a", {
        text: filename,
        cls: "chroma-file-link",
        href: "#",
      });
      fileLink.addEventListener("click", async (e) => {
        e.preventDefault();
        try {
          await this.app.workspace.openLinkText(filePath, "", true);
        } catch (err) {
          new Notice(`Could not open file: ${filename}`);
        }
      });

      fileInfoDiv.createEl("span", {
        text: ` (${folder})`,
        cls: "chroma-folder-info",
      });

      // Right side: controls
      const controlsDiv = headerDiv.createDiv({cls: "chroma-file-controls"});

      // Similarity score (average of chunks)
      const avgSimilarity =
        chunks.reduce((sum, chunk) => sum + (1 - chunk.distance), 0) /
        chunks.length;
      const similarityDiv = controlsDiv.createDiv({cls: "chroma-similarity"});
      similarityDiv.createEl("span", {
        text: `${Math.round(avgSimilarity * 100)}% similar`,
        cls: "chroma-similarity-score",
      });

      // Add "Insert Link" button for easy link insertion
      const insertButton = controlsDiv.createEl("button", {
        text: "🔗 Insert",
        cls: "chroma-insert-link-button",
        attr: {"aria-label": "Insert link at cursor"},
      });
      insertButton.addEventListener("click", async (e) => {
        e.preventDefault();
        await this.insertNoteLink(filename, filePath);
      });

      // Show best matching chunks (max 2 per file)
      const bestChunks = chunks.slice(0, 2);
      bestChunks.forEach((chunk, index) => {
        const chunkDiv = fileDiv.createDiv({cls: "chroma-chunk"});

        // Remove chunk type indicator to reduce visual clutter

        // Document content preview
        const contentDiv = chunkDiv.createDiv({cls: "chroma-chunk-content"});
        let preview = chunk.document.trim();
        if (preview.length > 200) {
          preview = preview.substring(0, 200) + "...";
        }
        contentDiv.createEl("p", {text: preview});

        // Similarity for this chunk
        const chunkSimilarity = 1 - chunk.distance;
        const chunkSimilarityDiv = chunkDiv.createDiv({
          cls: "chroma-chunk-similarity",
        });
        chunkSimilarityDiv.createEl("small", {
          text: `${Math.round(chunkSimilarity * 100)}%`,
          cls: "chroma-chunk-score",
        });
      });

      if (chunks.length > 2) {
        const moreDiv = fileDiv.createDiv({cls: "chroma-more-chunks"});
        moreDiv.createEl("small", {
          text: `+ ${chunks.length - 2} more related sections`,
          cls: "chroma-more-info",
        });
      }
    });
  }
}
