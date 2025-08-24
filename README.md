# Chroma Context Plugin for Obsidian

Find semantically related notes in your Obsidian vault using ChromaDB vector embeddings. This plugin helps you discover connections between your notes based on content similarity rather than just keyword matching.

![Obsidian Plugin](https://img.shields.io/badge/obsidian-plugin-purple)
![License](https://img.shields.io/badge/license-MIT-blue)

## Features

- **Semantic Search**: Find related notes based on content meaning, not just keywords
- **Real-time Results**: Get instant suggestions for related notes as you write
- **Smart Grouping**: Results are organized by file with similarity scores
- **Visual Integration**: Clean UI that fits seamlessly with Obsidian's design
- **Configurable**: Adjust connection settings and result limits to your needs

## Prerequisites

⚠️ **Important**: This plugin requires the [Obsidian-Chroma-Sidecar](https://github.com/toontimbermont/obsidian-chroma-sidecar) service to be running separately.

### 1. Set Up ChromaDB and Sidecar Service

Before installing this plugin, you must:

1. **Install and set up the Obsidian-Chroma-Sidecar service** from its separate repository
2. **Ensure ChromaDB is running** and accessible to the sidecar service
3. **Verify the HTTP wrapper service** is running (default: `http://localhost:8087`)

The sidecar service acts as an HTTP wrapper around ChromaDB and handles:
- Note content processing and chunking
- Vector embeddings generation
- Similarity search queries
- Connection management with ChromaDB

### 2. Verify Sidecar Connection

Test that your sidecar service is running:
```bash
curl http://localhost:8087/health
```

You should receive a successful response indicating the service is ready.

## Installation

### Manual Installation (Recommended for Development)

1. **Clone this repository** into your Obsidian plugins folder:
   ```bash
   cd /path/to/your/vault/.obsidian/plugins/
   git clone https://github.com/toontimbermont/chroma-context-plugin.git
   ```

2. **Navigate to the plugin directory**:
   ```bash
   cd chroma-context-plugin
   ```

3. **Install dependencies**:
   ```bash
   npm install
   ```

4. **Build the plugin**:
   ```bash
   npm run build
   ```

5. **Enable the plugin** in Obsidian:
   - Open Obsidian Settings
   - Go to Community Plugins
   - Find "Chroma Context" and enable it

### BRAT Installation (Beta)

If you have the BRAT plugin installed:

1. Open BRAT settings in Obsidian
2. Add this repository URL: `https://github.com/toontimbermont/chroma-context-plugin`
3. Enable the plugin once installed

## Configuration

After installation, configure the plugin in Obsidian Settings:

### Connection Settings
- **HTTP Wrapper Host**: Usually `localhost` (default)
- **HTTP Wrapper Port**: Usually `8087` (default)
- **Use SSL**: Enable if your sidecar uses HTTPS
- **Collection Name**: ChromaDB collection name (default: `notes`)

### Display Settings
- **Max Results**: Number of related notes to show (3-20, default: 8)

### Test Your Connection
Use the "Test Connection" button in settings to verify the plugin can reach your sidecar service.

## Usage

### Finding Related Notes

1. **Open any note** in your vault
2. **Click the brain icon** 🧠 in the ribbon, or
3. **Use the command palette**: "Find Related Notes"
4. **View results** in the Chroma Context panel

### Understanding Results

- **Similarity Score**: Percentage showing how related each note is
- **File Grouping**: Results are grouped by source file
- **Content Preview**: See the most relevant sections from each related note
- **Quick Navigation**: Click any result to open that note

### Keyboard Shortcuts

You can assign custom hotkeys in Obsidian Settings → Hotkeys:
- `Find Related Notes`
- `Open Chroma Context View`

## Development

### Prerequisites for Development

- Node.js (v16+)
- npm
- Running Obsidian-Chroma-Sidecar service

### Build Commands

```bash
# Development mode with file watching
npm run dev

# Production build with type checking
npm run build

# Type check only
tsc -noEmit -skipLibCheck
```

### Project Structure

```
├── main.ts              # Main plugin class and settings
├── ChromaService.ts     # HTTP wrapper communication
├── ChromaContextView.ts # UI components and rendering
├── styles.css          # Plugin styling
├── manifest.json       # Plugin metadata
├── package.json        # Dependencies and scripts
└── esbuild.config.mjs  # Build configuration
```

## Troubleshooting

### Plugin Not Working

1. **Check sidecar service**: Ensure Obsidian-Chroma-Sidecar is running
2. **Test connection**: Use the "Test Connection" button in plugin settings
3. **Check console**: Open Developer Tools (Ctrl+Shift+I) for error messages
4. **Verify collection**: Ensure your ChromaDB collection contains indexed notes

### No Results Found

1. **Check collection name**: Verify it matches your ChromaDB collection
2. **Index your notes**: Ensure your notes are indexed in ChromaDB via the sidecar
3. **Content requirements**: Very short notes may not return meaningful results
4. **Similarity threshold**: Very unique notes may not have similar matches

### Connection Issues

1. **Port conflicts**: Ensure port 8087 is available and not blocked
2. **Firewall**: Check that localhost connections are allowed
3. **Service status**: Verify the sidecar service is running and healthy

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes
4. Check your code: `npm run build`
5. Submit a pull request

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Related Projects

- **[Obsidian-Chroma-Sidecar](https://github.com/your-username/obsidian-chroma-sidecar)**: Required HTTP wrapper service
- **[ChromaDB](https://github.com/chroma-core/chroma)**: Vector database for embeddings

## Support

- **Issues**: Report bugs or request features on GitHub Issues
- **Discussions**: Join the conversation in GitHub Discussions

---

**Note**: This plugin is in beta. Please report any issues you encounter!
