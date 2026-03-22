# AGENTS.md - Jira Dashboard

## Project Structure

```
jira-dashboard/
├── package.json          # Root - runs both servers with concurrently
├── backend/              # Express API (CommonJS), port 5000
│   ├── index.js          # Entry point
│   ├── routes/           # API route handlers
│   ├── service/          # Jira API integration (axios + node-cache)
│   └── jest.config.js    # Jest configuration
└── frontend/             # React app (ES modules + Vite), port 5173
    ├── src/
    │   ├── App.jsx           # Main component (~400 lines)
    │   ├── index.css         # All styles (~1700 lines)
    │   ├── services/         # API client (axios)
    │   ├── components/       # React components
    │   │   ├── IssueDrawer.jsx
    │   │   ├── CreateIssueModal.jsx
    │   │   ├── IssueTable.jsx
    │   │   ├── StandaloneIssuePage.jsx
    │   │   └── ToastContainer.jsx
    │   └── hooks/            # Custom React hooks
    │       ├── useIssueDrawer.js
    │       ├── useToasts.js
    │       └── useIssuesList.js
    └── vite.config.js
```

## Commands

### Development
```bash
npm start                  # Run both backend (port 5000) and frontend (port 5173)
cd frontend && npm run dev # Frontend dev server only
cd backend && npm start    # Backend server only
```

### Build & Production
```bash
npm run build              # Build frontend for production
cd frontend && npm run build
cd frontend && npm run preview  # Preview production build
```

### Testing

**Root (runs both workspaces):**
```bash
npm test                   # Run all tests (backend + frontend)
```

**Backend (Jest):**
```bash
cd backend && npm test                           # Run all tests with watch mode
cd backend && npm test -- --coverage             # With coverage report
cd backend && npm test -- --testPathPattern=auth # Run specific test file
cd backend && npm test -- --testNamePattern=user # Run tests matching name
cd backend && npm test -- --testPathPattern=routes/auth.test.js --watchAll=false # Single file, no watch
```

**Frontend (Vitest):**
```bash
cd frontend && npm test                          # Run all tests with watch mode
cd frontend && npm run test:run                  # Run all tests once (CI mode)
cd frontend && npm test -- src/services/api.test.js # Run specific file
cd frontend && npm test -- --grep "should render"   # Run tests matching pattern
cd frontend && npm test -- --coverage            # With coverage
```

## Environment Setup

Create `/backend/.env`:
```
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_EMAIL=your-email@example.com
JIRA_PAT=your-api-token
PORT=5000
BACKEND_BASE_URL=http://localhost:5000
```

Create `/frontend/.env` (optional):
```
VITE_API_BASE_URL=http://localhost:5000/api
```

## Code Style

### General
- No comments unless explaining non-obvious logic
- Small, focused functions (single responsibility)
- Prefer early returns to reduce nesting
- 4-space indentation (backend), standard formatting (frontend)

### Frontend (React + Vite - ES Modules)
- `.jsx` for React components, `.js` for utilities
- Named exports for utilities, default export for components
- Functional components with hooks only (no class components)
- Import order: React → external libs → internal modules → CSS

```jsx
import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { getIssues } from './services/api';
import './index.css';
```

### Backend (Node.js - CommonJS)
- Use `require()` and `module.exports`
- Keep routes thin, services thick

```javascript
const express = require('express');
const router = express.Router();
module.exports = router;
```

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Components | PascalCase | `IssueDrawer` |
| Functions | camelCase | `fetchIssues` |
| Constants | UPPER_SNAKE | `STATUS_CHIPS` |
| CSS Classes | kebab-case | `.issue-table` |
| Files | kebab-case | `api-client.js` |
| React state | `useXxx`, `setXxx` | `issues`, `setIssues` |

## Common Patterns

### Debounce (search inputs)
```jsx
useEffect(() => {
  const timer = setTimeout(() => fetchData(), 500);
  return () => clearTimeout(timer);
}, [searchQuery]);
```

### Async with Loading/Error
```jsx
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);

const fetchData = async () => {
  setLoading(true);
  setError(null);
  try {
    const data = await apiCall();
    setData(data);
  } catch (err) {
    setError(err.message || 'Something went wrong');
  } finally {
    setLoading(false);
  }
};
```

### Toast Notifications
```jsx
const [toasts, setToasts] = useState([]);
const addToast = (message, type = 'info') => {
  const id = Date.now();
  setToasts(prev => [...prev, { id, message, type }]);
  setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
};
```

### Keyboard Shortcuts
```jsx
useEffect(() => {
  const handleKeyDown = (e) => {
    if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
      e.preventDefault();
    }
  };
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, []);
```

## Error Handling

### Backend API Routes
```javascript
router.get('/:id', async (req, res) => {
  try {
    const data = await service.getData(req.params.id);
    if (!data) return res.status(404).json({ error: 'Not found' });
    res.json(data);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});
```

### Frontend
```jsx
{error && (
  <div className="error" role="alert">
    <AlertCircle size={16} />
    {error}
  </div>
)}
```

## Accessibility
- Always use `aria-label` on icon-only buttons
- Use semantic HTML (`<button>`, `<nav>`, `<main>`)
- Support keyboard navigation (Tab, Enter, Escape, Arrow keys)

```jsx
<button onClick={handleDelete} aria-label="Delete item">
  <TrashIcon size={16} />
</button>
```

## CSS Guidelines
- Use CSS custom properties (variables) for colors, spacing
- BEM-inspired naming for component styles
- Avoid inline styles except for dynamic values

```css
:root {
  --primary: #0052cc;
  --spacing-sm: 8px;
  --spacing-md: 16px;
}

.button { padding: var(--spacing-sm) var(--spacing-md); }
.button--loading { opacity: 0.7; }
```

## Jira API Integration
- Uses axios with 10-second timeout
- 60-second in-memory cache (node-cache)
- Basic Auth with Jira PAT for authentication
- Uses JQL for searching issues

## Security
- Never commit `.env` files (in `.gitignore`)
- API credentials use Basic Auth with Jira PAT
- File uploads limited to 10MB
- Input validation on all API endpoints
