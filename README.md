# Jira Dashboard

A fast, lightweight, and modern Jira Dashboard built with React, Vite, and Node.js. It avoids CORS and proxy issues by connecting directly to the Jira Cloud API using Basic Authentication within a dedicated Express backend.

## Features Currently Supported

1. **Direct Jira Cloud Integration**: Uses your Atlassian Email and API Token securely to fetch real-time Jira data.
2. **"My Assigned Issues" View**: By default, the API automatically fetches tickets currently assigned to you (`currentUser()`).
3. **Dynamic Filtering**:
   - Filter by **Project Key** (e.g. `ABC`)
   - Search by **Summary / Text** content
   - Filter by **Ticket Status** (To Do, In Progress, Done, Closed)
4. **Interactive Side Drawer**: Click an issue row to load real-time deep-dive details.
   - **Rich Media & Comments**: Renders descriptions and comments with inline images seamlessly proxied securely from Jira.
   - **Subtasks & Linked Issues**: Visual hierarchy mapping of attached Jira issues, enabling clickable exploration.
   - **Issue Transitions**: Update ticket stages (e.g., "To Do" -> "In Progress") directly within the app.
   - **Ticket Assignment**: Searchable user dropdown directly mapped to your active Jira user directory.
   - **File Attachments**: One-click upload functionality for files mapped directly onto tickets.
5. **Create New Issues**: Global "+" action triggering dynamic Issue schemas directly synced from Jira projects.
6. **Fast, Modern UI**: Refactored with `lucide-react` icons, toast notifications, and animated skeleton loaders.
7. **Keyboard Navigation**: Press `/` to focus search, `Enter` to open an issue, and `Esc` to close modals.
8. **Backend Caching & Proxying**: 60-second in-memory caching via `node-cache` bypassing CORS/Auth blocks.
9. **Single Command Start**: Run both the React frontend and Node backend simultaneously using `npm start`.

---

## Project Structure

```
jira-dashboard/
├── package.json          # Root configuration for concurrently running both servers
├── README.md             # This file
│
├── backend/              # Node.js + Express API Layer
│   ├── .env              # Secrets (JIRA_BASE_URL, JIRA_EMAIL, JIRA_PAT)
│   ├── index.js          # Main Express server and configuration
│   ├── package.json      # Backend dependencies (express, axios, cors)
│   ├── routes/
│   │   └── issues.js     # Route logic for /api/issues
│   └── service/
│       └── jiraService.js# Jira REST API communication & JQL construction
│
└── frontend/             # React + Vite UI
    ├── package.json      # Frontend dependencies (react, lucide-react)
    ├── vite.config.js    # Vite configuration
    ├── index.html        # App entry HTML
    └── src/
        ├── main.jsx      # React DOM entry point
        ├── App.jsx       # Main Dashboard View and Filters
        ├── index.css     # Clean, modern UI Styling
        └── services/
            └── api.js    # Axios client connecting to backend /api/issues
```

---

## How To Run

1. Open `/backend/.env` and ensure your `JIRA_BASE_URL`, `JIRA_EMAIL`, and `JIRA_PAT` (Atlassian API Token) are filled in.
2. Run the application from the root directory:
```bash
npm start
```
3. Open your browser to `http://localhost:5173`.
