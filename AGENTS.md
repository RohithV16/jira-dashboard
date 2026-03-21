# AGENTS.md - Jira Dashboard Development Guide

## Project Overview

This is a monorepo with a React/Vite frontend and Node.js/Express backend. The app connects to Jira Cloud API to display and manage issues.

```
jira-dashboard/
├── package.json          # Root - runs both servers with concurrently
├── backend/              # Express API (CommonJS)
│   ├── index.js          # Entry point
│   ├── routes/            # API route handlers
│   └── service/           # Jira API integration
└── frontend/             # React app (ES modules)
    ├── src/
    │   ├── App.jsx       # Main component
    │   ├── index.css     # All styles
    │   └── services/     # API client
    └── vite.config.js
```

---

## Build / Run / Test Commands

### Root Commands
```bash
npm start          # Run both frontend and backend concurrently
```

### Frontend Commands
```bash
cd frontend
npm run dev        # Start Vite dev server (port 5173)
npm run build      # Production build to dist/
npm run preview    # Preview production build
```

### Backend Commands
```bash
cd backend
npm start          # Start Express server (port 5000)
npm test           # No tests configured
```

### Environment Setup
Create `/backend/.env` with:
```
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_EMAIL=your-email@example.com
JIRA_PAT=your-api-token
PORT=5000
```

---

## Code Style Guidelines

### General Principles
- Keep functions small and focused (single responsibility)
- Use meaningful, descriptive names for variables and functions
- No comments unless explaining non-obvious business logic
- Prefer early returns to reduce nesting

### JavaScript Conventions

#### Frontend (React + Vite - ES Modules)
- File extensions: `.jsx` for React components, `.js` for utilities
- Use named exports for utilities, default export for components
- Functional components with hooks (no class components)
- Import order: React → external libraries → internal modules → CSS

```jsx
// Good
import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { getIssues } from './services/api';
import './index.css';

// Bad - don't use default exports for components
export default function App() { ... }
```

#### Backend (Node.js - CommonJS)
- File extension: `.js`
- Use `require()` and `module.exports`
- 4-space indentation

```javascript
// Good
const express = require('express');
const router = express.Router();

module.exports = router;

// Bad - mixing patterns
import express from 'express';
```

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Components | PascalCase | `IssueDrawer`, `SearchInput` |
| Functions | camelCase | `fetchIssues`, `handleSubmit` |
| Constants | UPPER_SNAKE | `STATUS_CHIPS`, `API_BASE_URL` |
| CSS Classes | kebab-case | `.issue-table`, `.status-badge` |
| Files | kebab-case | `api-client.js`, `use-debounce.js` |
| API routes | kebab-case | `/api/issues`, `/api/projects` |
| React state | camelCase with `set` prefix | `issues`, `setIssues` |

### React Patterns

#### State Management
```jsx
// Prefer single state object for related data
const [formData, setFormData] = useState({ name: '', email: '' });

// Callback for partial updates
onChange={(e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))}
```

#### Async Operations
```jsx
// Use try/catch with loading and error states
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

#### Effects and Cleanup
```jsx
// Always clean up timers, listeners, and subscriptions
useEffect(() => {
  const timer = setTimeout(() => fetchData(), 500);
  return () => clearTimeout(timer);
}, [dependency]);

useEffect(() => {
  const handler = () => { ... };
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}, []);
```

### CSS Guidelines

- Use CSS custom properties (variables) for colors, spacing, radii
- BEM-inspired naming for component styles
- Group related styles together
- Avoid inline styles except for dynamic values

```css
/* Good - uses variables, clear naming */
.button {
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--primary);
}

.button:hover {
  background: var(--primary-hover);
}

.button--loading {
  opacity: 0.7;
  cursor: not-allowed;
}

/* Bad - magic numbers, unclear naming */
.btn { padding: 8px 16px; background: #0052cc; }
.btn:hover { background: #0047b3; }
.btn.l { opacity: 0.7; }
```

### Error Handling

#### API Routes
```javascript
// Always return proper status codes and error messages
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

#### Frontend
```jsx
// Show user-friendly error messages
{error && (
  <div className="error" role="alert">
    <AlertCircle size={16} />
    {error}
  </div>
)}
```

### Accessibility

- Always include `aria-label` on icon-only buttons
- Use semantic HTML (`<button>`, `<nav>`, `<main>`)
- Include `role` attributes for custom widgets
- Support keyboard navigation (Tab, Enter, Escape, Arrow keys)

```jsx
// Good
<button onClick={handleDelete} aria-label="Delete item">
  <TrashIcon size={16} />
</button>

// Bad
<span onClick={handleDelete}>
  <TrashIcon size={16} />
</span>
```

---

## Backend Architecture

### Routes Pattern
Each route file exports an Express Router:

```javascript
// routes/issues.js
const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  // Handle request
});

module.exports = router;
```

### Service Layer
Business logic lives in `/backend/service/`. Keep routes thin, services thick.

### Jira API Integration
- Uses axios for HTTP requests
- 10-second timeout on all requests
- 60-second in-memory cache (node-cache)
- JQL queries for searching

---

## Frontend Architecture

### Component Structure
All components live in `App.jsx` (single-file architecture for simplicity). Extract to separate files if component exceeds 500 lines.

### API Client
Located in `/frontend/src/services/api.js`. Uses axios with base URL `http://localhost:5000/api`.

### State Flow
- Local React state for UI state (modals, dropdowns)
- API calls on mount and user actions
- No external state management (Context, Redux, etc.)

---

## Testing

No test framework is currently configured. If adding tests:

```bash
# Frontend - use Vitest (matches Vite)
npm install -D vitest @testing-library/react

# Backend - use Jest
npm install -D jest
```

Run single test:
```bash
npm test -- --testPathPattern=filename.test.js
```

---

## Common Patterns Used in This Codebase

### Debounce Pattern
Used for search inputs to avoid excessive API calls:

```jsx
useEffect(() => {
  const timer = setTimeout(() => {
    fetchData();
  }, 500);
  return () => clearTimeout(timer);
}, [searchQuery]);
```

### Toast Notifications
Simple toast system with auto-dismiss:

```jsx
const [toasts, setToasts] = useState([]);

const addToast = (message, type = 'info') => {
  const id = Date.now();
  setToasts(prev => [...prev, { id, message, type }]);
  setTimeout(() => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, 4000);
};
```

### Keyboard Shortcuts
Global keyboard handler for common actions:

```jsx
useEffect(() => {
  const handleKeyDown = (e) => {
    if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
      e.preventDefault();
      // Focus search
    }
  };
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, []);
```

---

## Security Notes

- Never commit `.env` files (they're in `.gitignore`)
- API credentials use Basic Auth with Jira PAT
- File uploads limited to 10MB
- Input validation on all API endpoints
