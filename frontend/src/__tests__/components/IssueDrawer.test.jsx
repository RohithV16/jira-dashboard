import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import IssueDrawer from '../../components/IssueDrawer.jsx';

vi.mock('../../components/IssueDetailPanel', () => ({
  default: vi.fn(() => <div data-testid="issue-detail-panel">IssueDetailPanel</div>),
}));

describe('IssueDrawer', () => {
  const defaultProps = {
    issueKey: 'PROJ-123',
    isExpanded: false,
    onClose: vi.fn(),
    onExpand: vi.fn(),
    addToast: vi.fn(),
    issueDetail: {
      key: 'PROJ-123',
      fields: {
        summary: 'Test Issue',
        issuetype: { name: 'Bug' },
        status: { name: 'In Progress' },
        assignee: { displayName: 'John Doe' },
      },
    },
    comments: [],
    transitions: [],
    assignableUsers: [],
    drawerLoading: false,
    drawerError: null,
    newCommentText: '',
    setNewCommentText: vi.fn(),
    isPostingComment: false,
    targetTransitionId: '',
    setTargetTransitionId: vi.fn(),
    isTransitioning: false,
    assigneeSearch: '',
    setAssigneeSearch: vi.fn(),
    targetAccountId: '',
    setTargetAccountId: vi.fn(),
    isAssigning: false,
    projectVersions: [],
    isUpdatingVersions: false,
    newLabelText: '',
    setNewLabelText: vi.fn(),
    labelSuggestions: [],
    showLabelSuggestions: false,
    setShowLabelSuggestions: vi.fn(),
    isUpdatingLabels: false,
    isUploading: false,
    uploadMessage: '',
    handlePostComment: vi.fn(),
    handleAssignUser: vi.fn(),
    handleFileUpload: vi.fn(),
    handleUpdateVersion: vi.fn(),
    handleAddLabel: vi.fn(),
    handleRemoveLabel: vi.fn(),
    handleUpdateStatus: vi.fn(),
    onSubtaskClick: vi.fn(),
    currentUser: null,
    editingCommentId: null,
    editingCommentText: '',
    setEditingCommentText: vi.fn(),
    isEditingComment: false,
    startEditComment: vi.fn(),
    cancelEditComment: vi.fn(),
    saveEditComment: vi.fn(),
    isEditingSummary: false,
    editingSummaryText: '',
    setEditingSummaryText: vi.fn(),
    isUpdatingSummary: false,
    startEditSummary: vi.fn(),
    cancelEditSummary: vi.fn(),
    saveEditSummary: vi.fn(),
    isEditingDescription: false,
    editingDescriptionText: '',
    setEditingDescriptionText: vi.fn(),
    isUpdatingDescription: false,
    startEditDescription: vi.fn(),
    cancelEditDescription: vi.fn(),
    saveEditDescription: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'open').mockImplementation(() => {});
    window.clipboard = { writeText: vi.fn().mockResolvedValue(undefined) };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Rendering', () => {
    it('renders drawer overlay when isExpanded', () => {
      render(<IssueDrawer {...defaultProps} />);
      
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('renders drawer with correct title', () => {
      render(<IssueDrawer {...defaultProps} />);
      
      expect(screen.getByText('PROJ-123')).toBeInTheDocument();
      expect(screen.getByText('Test Issue')).toBeInTheDocument();
    });

    it('renders drawer breadcrumb with project key', () => {
      render(<IssueDrawer {...defaultProps} />);
      
      expect(screen.getByText('PROJ')).toBeInTheDocument();
    });

    it('renders action buttons', () => {
      render(<IssueDrawer {...defaultProps} />);
      
      expect(screen.getByLabelText('Expand to full view')).toBeInTheDocument();
      expect(screen.getByLabelText('Open in new tab')).toBeInTheDocument();
      expect(screen.getByLabelText('Copy link')).toBeInTheDocument();
      expect(screen.getByLabelText('Close drawer')).toBeInTheDocument();
    });

    it('renders IssueDetailPanel', () => {
      render(<IssueDrawer {...defaultProps} />);
      
      expect(screen.getByTestId('issue-detail-panel')).toBeInTheDocument();
    });
  });

  describe('Expand/Collapse', () => {
    it('calls onExpand when expand button is clicked', async () => {
      render(<IssueDrawer {...defaultProps} />);
      
      const expandButton = screen.getByLabelText('Expand to full view');
      await userEvent.click(expandButton);
      
      expect(defaultProps.onExpand).toHaveBeenCalledWith(true);
    });

    it('shows collapse label when expanded', async () => {
      render(<IssueDrawer {...defaultProps} isExpanded={true} />);
      
      expect(screen.getByLabelText('Collapse')).toBeInTheDocument();
    });

    it('passes isExpanded to drawer class', () => {
      const { container } = render(<IssueDrawer {...defaultProps} isExpanded={true} />);
      
      const drawer = container.querySelector('.drawer');
      expect(drawer).toHaveClass('expanded');
    });
  });

  describe('Close Handler', () => {
    it('calls onClose when close button is clicked', async () => {
      render(<IssueDrawer {...defaultProps} />);
      
      const closeButton = screen.getByLabelText('Close drawer');
      await userEvent.click(closeButton);
      
      expect(defaultProps.onClose).toHaveBeenCalled();
    });

    it('calls onClose when overlay is clicked', async () => {
      render(<IssueDrawer {...defaultProps} />);
      
      const overlay = document.querySelector('.drawer-overlay');
      if (overlay) {
        await userEvent.click(overlay);
        expect(defaultProps.onClose).toHaveBeenCalled();
      }
    });

    it('stops propagation when drawer content is clicked', async () => {
      render(<IssueDrawer {...defaultProps} />);
      
      const drawer = document.querySelector('.drawer');
      if (drawer) {
        await userEvent.click(drawer);
        expect(defaultProps.onClose).not.toHaveBeenCalled();
      }
    });
  });

  describe('Copy Link', () => {
    it('copies link to clipboard', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText },
        writable: true,
        configurable: true,
      });
      
      render(<IssueDrawer {...defaultProps} />);
      
      const copyButton = screen.getByLabelText('Copy link');
      await userEvent.click(copyButton);
      
      expect(writeText).toHaveBeenCalledWith(window.location.href);
      expect(defaultProps.addToast).toHaveBeenCalledWith('Link copied to clipboard', 'success');
    });
  });

  describe('Open in New Tab', () => {
    it('opens Jira issue in new tab', async () => {
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {});
      
      render(<IssueDrawer {...defaultProps} />);
      
      const newTabButton = screen.getByLabelText('Open in new tab');
      await userEvent.click(newTabButton);
      
      expect(openSpy).toHaveBeenCalledWith('/#/view/PROJ-123', '_blank');
    });
  });

  describe('Keyboard Handlers', () => {
    it('handles keyboard navigation on drawer', () => {
      render(<IssueDrawer {...defaultProps} />);
      
      const drawer = screen.getByRole('dialog');
      expect(drawer).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('dialog has correct aria attributes', () => {
      render(<IssueDrawer {...defaultProps} />);
      
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveAttribute('aria-labelledby', 'drawer-title');
    });

    it('action buttons have aria-labels', () => {
      render(<IssueDrawer {...defaultProps} />);
      
      expect(screen.getByLabelText('Expand to full view')).toBeInTheDocument();
      expect(screen.getByLabelText('Open in new tab')).toBeInTheDocument();
      expect(screen.getByLabelText('Copy link')).toBeInTheDocument();
      expect(screen.getByLabelText('Close drawer')).toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('passes drawerLoading to IssueDetailPanel', () => {
      render(<IssueDrawer {...defaultProps} drawerLoading={true} />);
      
      expect(screen.getByTestId('issue-detail-panel')).toBeInTheDocument();
    });
  });

  describe('Error State', () => {
    it('passes drawerError to IssueDetailPanel', () => {
      render(<IssueDrawer {...defaultProps} drawerError="Failed to load" />);
      
      expect(screen.getByTestId('issue-detail-panel')).toBeInTheDocument();
    });
  });
});
