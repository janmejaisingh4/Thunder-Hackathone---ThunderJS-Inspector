# ThunderJS Inspector

A modern Node.js workspace inspector with a polished web dashboard and CLI support.

## Project Overview

ThunderJS Inspector now includes a minimal frontend experience for designers and developers. It provides a clean, expressive interface for system diagnostics, environment inspection, file operations, workspace scanning, dependency analysis, and report generation.

## Features

- Responsive web dashboard with minimal visual design
- Live workspace insights in a modern frontend
- System information collection with JSON output
- Environment variable inspection with graceful fallbacks
- CRUD operations for source files (.js, .ts, .jsx, .tsx, .py, .java, .cpp)
- Recursive project scanning with language-specific statistics
- SHA256 file integrity hashing
- Dependency analysis from package.json
- Workspace health score evaluation
- JSON report generation under `src/reports/`
- Built-in web server using Node core modules
- Professional UX with polished typography, panels, and interactive results

## Architecture Diagram

```
Browser UI
↓
Static assets
↓
HTTP API Server
↓
Command Router
↓
System Module
Environment Module
CRUD Module
Scanner Module
Hash Module
Score Module
↓
JSON Report Generator
```

## Workflow Explanation

The frontend loads a visual dashboard from `src/public/index.html` and communicates with the Node server via REST endpoints. The server routes requests to the existing backend command modules, enabling the same core functionality from a browser.

- `system` and `env` endpoints return environment insights
- `scan` analyzes the workspace tree
- `deps` returns dependency counts
- `score` computes the workspace health
- `report` generates a JSON artifact
- `crud` executes file create/read/update/delete operations

## Code Flow

1. Start the server with `npm start`
2. Open `http://localhost:4100`
3. Click actions in the dashboard to call API endpoints
4. Backend modules execute shared business logic
5. Responses are rendered in the interface
6. Reports are generated under `src/reports`

## Installation

1. Clone the repository
2. Run `npm install`
3. Start the dashboard with `npm start`

## Usage

### Web dashboard

1. Run `npm start`
2. Open `http://localhost:4100`
3. Use the quick action buttons and file manager

### CLI mode

```bash
npm run cli -- system
npm run cli -- env
npm run cli -- scan .
npm run cli -- score
npm run cli -- report src/reports/system-report.json
```

### File operations via CLI

```bash
npm run cli -- create demo.js --content "console.log('Hello Thunder');"
npm run cli -- read demo.js
npm run cli -- update demo.js "console.log('Updated content');"
npm run cli -- delete demo.js
```

## Example Outputs

- Web dashboard view with a minimal designer-friendly palette
- System and environment panels with structured JSON results
- Source file CRUD feedback in a dedicated file manager
- Scan results broken down by language category
- Health score summary and dependency analysis
- Automated report generation endpoint

## Error Handling Strategy

ThunderJS Inspector uses centralized server-side error handling and frontend feedback. The browser shows meaningful errors when API calls fail, and the backend catches invalid paths, missing files, unsupported extensions, permission issues, and malformed payloads.

## Future Improvements

- add dark mode and keyboard shortcuts
- include real-time file watchers and notifications
- support multi-workspace scanning
- add plugin-based validation rules
- integrate dependency risk scoring and security recommendations

## License

MIT