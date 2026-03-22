# Jira Dashboard

A fast, lightweight, and modern Jira Dashboard built with React, Vite, and Node.js. It avoids CORS and proxy issues by connecting directly to the Jira Cloud API using Basic Authentication within a dedicated Express backend.

## Features

1.  **Direct Jira Cloud Integration**: Connects to the Jira REST API securely via an Express backend.
2.  **CLI Configuration**: Easy setup with the built-in `jira` CLI tool.
3.  **Dynamic Filtering**: Filter by project, status, or keyword.
4.  **Interactive Issue View**: 
    - Full issue details in a side drawer or standalone page.
    - Rich text rendering (Markdown/ADF to HTML).
    - Proxying of Jira-hosted images and attachments.
    - Status transitions and user assignment.
    - File uploads directly to Jira tickets.
5.  **Subtasks & Linked Issues**: Visualize and navigate between related tickets.
6.  **Backend Caching**: 60-second in-memory caching for performance and API rate-limiting compliance.
7.  **Fully Tested**: Comprehensive unit and integration tests for both frontend and backend.
8.  **Error Handling**: Robust error boundaries and toast notifications for a smooth experience.

---

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- An Atlassian account with a Jira Cloud instance
- A Jira API Token ([Get one here](https://id.atlassian.com/manage-profile/security/api-tokens))

### Installation & Setup

1.  **Download & Install**:
    ```bash
    git clone https://github.com/yourusername/jira-dashboard.git
    cd jira-dashboard
    npm install
    ```

2.  **Configure your Account**:
    Run the setup tool to connect your Jira account:
    ```bash
    npm link # Optional: allows you to just type 'jira'
    jira config
    ```
    Follow the prompts to enter your **Jira URL**, **Email**, and **API Token**.

3.  **Launch the App**:
    ```bash
    npm start
    ```
    Your browser should automatically open to `http://localhost:5000`.

---

## Using the Dashboard (User Guide)

Once the dashboard is open, here is how you can manage your work:

### 1. Finding Your Work
*   **Default View**: When you log in, you will see all issues currently assigned to you.
*   **Search**: Use the search bar at the top to find specific tickets by typing their title or description. (Tip: Press `/` to jump to search).
*   **Filters**: Use the **Project** and **Status** dropdowns to narrow down your list (e.g., only show "In Progress" tasks for project "ABC").

### 2. Viewing and Updating Issues
*   **Open Details**: Click on any row in the table. A side panel will slide out with the full description and comments.
*   **Change Status**: Inside the panel, click the status button (like "To Do") to move the ticket to a new stage (like "Done").
*   **Reassign**: Click the user's name or avatar to search for and assign the ticket to someone else.
*   **Add Attachments**: Drag and drop files directly onto the "Upload" area in the side panel to add them to the Jira ticket.

### 3. Creating New Issues
*   Click the blue **+** button in the top right corner.
*   Select the **Project** and **Issue Type** (e.g., Task, Bug).
*   Enter a **Summary** and click **Create**. The ticket is instantly added to your Jira instance.

---

## Development (Technical)

### Running the Backend (API)
```bash
cd backend
npm start
```
The API runs on `http://localhost:5000`.

### Running the Frontend (Vite)
```bash
cd frontend
npm run dev
```
The frontend runs on `http://localhost:5173` (proxies `/api` to port 5000).

---

## Testing

### Run All Tests
```bash
npm test
```

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Tests
```bash
cd frontend
npm test
```

---

## Project Structure

```
jira-dashboard/
├── bin/                  # CLI setup and start scripts
├── backend/              # Node.js + Express API Layer
│   ├── routes/           # API Endpoints (Issues, Projects)
│   ├── service/          # Jira API integration logic
│   └── __tests__/        # Backend test suite
│
└── frontend/             # React + Vite UI
    ├── src/
    │   ├── components/   # React components (Table, Drawer, Modals)
    │   ├── hooks/        # Custom React hooks (Data fetching, UI state)
    │   └── __tests__/    # Frontend test suite
```

---

## License

ISC