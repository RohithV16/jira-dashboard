# Jira Dashboard

A simple dashboard to view and manage your Jira tickets without opening Jira itself.

---

## What You Need Before Starting

### 1. Node.js
This app runs on your computer using Node.js. 

**How to check if you have it:**
- Open Terminal (Mac) or Command Prompt (Windows)
- Type: `node --version`
- If it shows a number like `v18.x.x` or higher, you're good

**If you don't have it:**
- Download from [nodejs.org](https://nodejs.org) (choose the LTS version)
- Install it like any other program
- Restart your Terminal after installing

### 2. A Jira API Token
This is a password that lets the dashboard connect to your Jira account safely.

**To get one:**
1. Go to [https://id.atlassian.com/manage-profile/security/api-tokens](https://id.atlassian.com/manage-profile/security/api-tokens)
2. Click **"Create API token"**
3. Give it a name like "Jira Dashboard"
4. Click **"Create"**
5. **Copy the token** and save it somewhere safe (you'll need it soon)

### 3. Your Jira Website URL
The full web address you use to access Jira, for example:
- `https://mycompany.atlassian.net`
- `https://jira.mycompany.com`

---

## Step-by-Step Installation

### Step 1: Download the App
Open Terminal and run these commands:

```bash
git clone https://github.com/yourusername/jira-dashboard.git
cd jira-dashboard
```

### Step 2: Install the App
```bash
npm install
```
*This will take a minute or two. It's normal to see some warnings.*

### Step 3: Connect Your Jira Account
Run this command:
```bash
npm link
```

Then start the setup:
```bash
jira config
```

**Enter the following when prompted:**
- **Jira URL**: Your Jira website (e.g., `https://mycompany.atlassian.net`)
- **Email**: The email address you use to log into Jira
- **API Token**: The token you created earlier

*Your credentials are saved locally and never shared.*

### Step 4: Start the Dashboard
```bash
npm start
```

After a few seconds, your browser should open automatically to the dashboard. If it doesn't, open your browser and go to:
```
http://localhost:5173
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Command not found" | Make sure you ran `npm install` first |
| "Cannot connect to Jira" | Double-check your Jira URL, email, and API token |
| "Port already in use" | Close other apps using ports 5000 or 5173 |
| App won't open | Try manually going to `http://localhost:5173` in your browser |

---

## Using the Dashboard (User Guide)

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