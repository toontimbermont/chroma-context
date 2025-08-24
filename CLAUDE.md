# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **ChromaDB Context Plugin for Obsidian** that enables semantic search for related notes using ChromaDB vector embeddings. The plugin connects to a separate HTTP wrapper service that interfaces with ChromaDB.

### Architecture

- **main.ts**: Core plugin class (`ChromaContextPlugin`) that handles:
  - Plugin lifecycle (load/unload)
  - Settings management 
  - Command registration (find related notes, open view)
  - Integration with Obsidian API

- **ChromaService.ts**: Service layer that handles:
  - HTTP communication with ChromaDB wrapper service
  - Connection testing via `/health` endpoint
  - Similarity queries via `/similarity` endpoint
  - Text extraction from note content

- **ChromaContextView.ts**: UI component that provides:
  - Custom Obsidian view for displaying results
  - File grouping and similarity scoring
  - Interactive controls (search, connection test)
  - Note linking and navigation

- **styles.css**: Complete styling for the plugin UI with Obsidian theme integration

## Development Commands

```bash
# Development mode with watch
npm run dev

# Production build with type checking
npm run build

# Type check only
tsc -noEmit -skipLibCheck
```

## Plugin Configuration

The plugin connects to an external HTTP wrapper service (not ChromaDB directly):
- **Default endpoint**: `http://localhost:8087`
- **Health check**: `GET /health`
- **Similarity search**: `POST /similarity`

Settings are configurable via Obsidian settings:
- HTTP wrapper host/port
- SSL/HTTPS toggle
- ChromaDB collection name
- Maximum results limit (3-20)

## Key Integration Points

1. **Obsidian Plugin API**: Uses standard plugin lifecycle, views, commands, and settings
2. **HTTP Wrapper Service**: Communicates with external service that handles ChromaDB operations
3. **Note Content Processing**: Sends full note content to backend for semantic chunking and embedding
4. **UI Integration**: Custom view that integrates with Obsidian's workspace and theming

## Build System

- **esbuild**: Configured for both development and production
- **TypeScript**: Strict mode with ES2020 target
- **Bundle output**: Single `main.js` file for Obsidian plugin loading
- **External dependencies**: Obsidian API and CodeMirror modules marked as external

## Development Notes

- Plugin auto-opens the context view on startup
- Results are grouped by source file with similarity scores
- Current active note is excluded from results
- Maximum 2 chunks shown per related file
- Supports both keyboard shortcuts and ribbon icon access