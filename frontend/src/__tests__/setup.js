import '@testing-library/jest-dom';
import { vi } from 'vitest';
import React from 'react';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

vi.mock('lucide-react', () => {
  const createIconMock = (testId) => {
    return (props) => React.createElement('div', { 
      'data-testid': testId,
      className: props?.className,
      ...props 
    });
  };
  
  const icons = {
    Inbox: createIconMock('inbox-icon'),
    Bug: createIconMock('bug-icon'),
    FileText: createIconMock('filetext-icon'),
    Layers: createIconMock('layers-icon'),
    ClipboardList: createIconMock('clipboard-icon'),
    ChevronUp: createIconMock('chevron-up-icon'),
    ChevronDown: createIconMock('chevron-down-icon'),
    Minus: createIconMock('minus-icon'),
    AlertCircle: createIconMock('alert-icon'),
    Info: createIconMock('info-icon'),
    X: () => React.createElement('button', { 'aria-label': 'Close' }),
    Link2: createIconMock('link-icon'),
    ExternalLink: createIconMock('external-link-icon'),
    CheckCircle: createIconMock('check-icon'),
    Loader2: createIconMock('loader-icon'),
    Paperclip: createIconMock('paperclip-icon'),
    Calendar: createIconMock('calendar-icon'),
    Package: createIconMock('package-icon'),
    PlusCircle: createIconMock('plus-icon'),
    Plus: createIconMock('plus-icon'),
    Search: createIconMock('search-icon'),
    Activity: createIconMock('activity-icon'),
    CheckCircle2: createIconMock('check-icon'),
    XCircle: createIconMock('x-circle-icon'),
    Archive: createIconMock('archive-icon'),
    Sun: createIconMock('sun-icon'),
    Moon: createIconMock('moon-icon'),
    Keyboard: createIconMock('keyboard-icon'),
    Download: createIconMock('download-icon'),
    Pencil: createIconMock('pencil-icon'),
    Save: createIconMock('save-icon'),
    User: createIconMock('user-icon'),
  };

  
  return {
    ...icons,
    default: ({ children, ...props }) => React.createElement('div', props, children),
  };
});
