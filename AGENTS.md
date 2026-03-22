# AGENTS.md - Jira Dashboard

## Project Overview

A Jira Dashboard CLI tool with Express backend (port 5000) and React frontend (port 5173).

## Project Structure

```
jira-dashboard/
├── package.json              # Root - runs both servers with concurrently
├── bin/
│   └── jira.js               # CLI entry point for `jira` command
├── backend/                   # Express API (CommonJS), port 5000
│   ├── index.js             # Entry point
│   ├── routes/              # API route handlers (issues.js, projects.js)
│   ├── service/             # Jira API integration (jiraService.js)
│   └── __tests__/           # Jest tests
└── frontend/                 # React app (ES modules + Vite)
    └── src/
        ├── App.jsx          # Main component
        ├── index.css        # All styles (~2500 lines)
        ├── services/        # API client (api.js)
        ├── components/      # React components
        ├── hooks/           # Custom React hooks
        └── utils/           # Helper functions
```

## Commands

### Development
```bash
npm start                  # Run both backend and frontend concurrently
npm run build              # Build frontend for production
cd frontend && npm run dev # Frontend dev server only (port 5173)
cd backend && npm start    # Backend server only (port 5000)
```

### Testing

**Root (runs both):**
```bash
npm test                   # Run all tests
```

**Backend (Jest):**
```bash
cd backend && npm test                              # Watch mode
cd backend && npm test -- --coverage                # With coverage
cd backend && npm test -- --testPathPattern=routes/issues.test.js  # Single file
cd backend && npm test -- --testNamePattern=create # Tests matching name
cd backend && npm test -- --watchAll=false          # Single run, no watch
```

**Frontend (Vitest):**
```bash
cd frontend && npm test                              # Watch mode
cd frontend && npm run test:run                    # Single run (CI mode)
cd frontend && npm test -- src/services/api.test.js # Single file
cd frontend && npm test -- --grep "should render"   # Pattern match
cd frontend && npm test -- --coverage               # With coverage
```

---

## Code Style Guidelines

### General Principles
- No comments unless explaining non-obvious logic
- Small, focused functions (single responsibility)
- Prefer early returns to reduce nesting
- Prefer composition over prop drilling
- Memoize expensive computations with `useMemo`/`React.memo`

### Import Order (Frontend)
```jsx
import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { getIssues } from './services/api';
import { formatDate } from './utils/helpers';
import './index.css';
```

### React Components
- Use `.jsx` extension for components, `.js` for utilities
- Default export for components, named exports for utilities
- Functional components with hooks only (no class components)
- Destructure props in function signature

```jsx
// Good
export default function IssueTable({ issues, onRowClick, loading }) {
  return <table>...</table>;
}

// Good - hook pattern
const [data, setData] = useState(null);
const isLoading = useMemo(() => expensiveCalculation(data), [data]);
```

### Backend (Node.js)
- CommonJS: `require()` and `module.exports`
- Keep routes thin, services thick
- Always validate input before processing
- Return appropriate HTTP status codes

```javascript
const express = require('express');
const router = express.Router();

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

module.exports = router;
```

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Components | PascalCase | `IssueDrawer` |
| Hooks | camelCase `useXxx` | `useIssueDrawer` |
| State setters | `setXxx` | `setIssues` |
| Functions | camelCase | `fetchIssues` |
| Constants | UPPER_SNAKE | `STATUS_CHIPS` |
| CSS classes | kebab-case | `.issue-table` |
| Files | kebab-case | `api-client.js` |
| Files (components) | PascalCase | `IssueDrawer.jsx` |

---

## Common Patterns

### Debounce (search inputs)
```jsx
useEffect(() => {
  const timer = setTimeout(() => fetchData(searchQuery), 500);
  return () => clearTimeout(timer);
}, [searchQuery]);
```

### Async with Loading/Error State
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
    if (e.key === 'Escape' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
      onClose();
    }
  };
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, []);
```

---

## Accessibility (A11y)

- Always add `aria-label` to icon-only buttons
- Use semantic HTML: `<button>`, `<nav>`, `<main>`, `<article>`
- Add `role="alert"` for error messages
- Support keyboard navigation (Tab, Enter, Escape, Arrow keys)
- Add `aria-sort="none/ascending/descending"` to sortable table headers
- Add `scope="col"` to table headers
- Wrap pagination in `<nav aria-label="Pagination">`

```jsx
<button onClick={handleDelete} aria-label="Delete item">
  <TrashIcon size={16} />
</button>

<nav aria-label="Pagination">
  <button aria-label="Previous page">Prev</button>
</nav>
```

---

## CSS Guidelines

- Use CSS custom properties (variables) for all colors, spacing, shadows
- BEM-inspired naming for component styles
- Avoid inline styles except for dynamic values
- Group related styles together
- Use `rem` for sizing, `px` for borders

```css
:root {
  --primary: #0052cc;
  --primary-light: rgba(0, 82, 204, 0.1);
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --radius-md: 4px;
  --transition-fast: 150ms ease;
}

.issue-table { /* Block */ }
.issue-table__row { /* Element */ }
.issue-table__row--active { /* Modifier */ }
```

---

## API Design (Backend)

### Response Format
- Success: `res.json(data)` or `res.status(201).json(data)`
- Error: `res.status(code).json({ error: 'message', details: error.message })`

### Validation
- Always validate input with regex or type checking
- Sanitize JQL queries to prevent injection
- Limit mutation operations with rate limiting

---

## Testing Guidelines

### Backend (Jest + Supertest)
- Test file location: `__tests__/filename.test.js`
- Mock external services (axios calls)
- Use descriptive test names: `it('should return 404 when issue not found')`

### Frontend (Vitest + Testing Library)
- Test file location: `src/__tests__/path/to/file.test.jsx`
- Test behavior, not implementation
- Use `screen.getByRole`, `screen.getByText` for queries
- Mock API calls with `vi.fn()` and `mockResolvedValue`

```jsx
it('should call onRowClick when row is clicked', async () => {
  render(<IssueTable issues={mockIssues} onRowClick={mockFn} />);
  fireEvent.click(screen.getByText('TEST-1'));
  expect(mockFn).toHaveBeenCalledWith('TEST-1');
});
```

---

## Environment Variables

### Backend (`backend/.env`)
```
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_EMAIL=your-email@example.com
JIRA_PAT=your-api-token
PORT=5000
BACKEND_BASE_URL=http://localhost:5000
```

### Frontend (`frontend/.env`)
```
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## Jira API Integration

- Uses axios with 10-second timeout
- 60-second in-memory cache (node-cache)
- Basic Auth with Jira PAT for authentication
- Jira Cloud API v3 endpoints
- ADF (Atlassian Document Format) for rich text

## Security

- Never commit `.env` files (in `.gitignore`)
- API credentials use Basic Auth with Jira PAT
- File uploads limited to 10MB (multer configuration)
- Rate limiting on mutation endpoints
- Input validation and sanitization on all API endpoints
