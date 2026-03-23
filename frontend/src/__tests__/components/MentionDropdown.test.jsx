import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import MentionDropdown from '../../components/MentionDropdown.jsx';

vi.mock('lucide-react', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    User: actual.User || (() => null),
  };
});

const mockUsers = [
  {
    accountId: 'acc1',
    displayName: 'John Doe',
    emailAddress: 'john@example.com',
    avatarUrls: { '48x48': 'http://example.com/john.png' }
  },
  {
    accountId: 'acc2',
    displayName: 'Jane Smith',
    emailAddress: 'jane@example.com',
    avatarUrls: {}
  },
  {
    accountId: 'acc3',
    displayName: 'Bob Wilson',
    emailAddress: 'bob@example.com',
    avatarUrls: { '48x48': 'http://example.com/bob.png' }
  }
];

describe('MentionDropdown', () => {
  const defaultProps = {
    users: mockUsers,
    position: { top: 100, left: 50 },
    onSelect: vi.fn(),
    onClose: vi.fn(),
    selectedIndex: 0,
    isLoading: false
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders dropdown with users', () => {
      render(<MentionDropdown {...defaultProps} />);
      
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Jane Smith')).toBeInTheDocument();
      expect(screen.getByText('Bob Wilson')).toBeInTheDocument();
    });

    it('renders user emails', () => {
      render(<MentionDropdown {...defaultProps} />);
      
      expect(screen.getByText('john@example.com')).toBeInTheDocument();
      expect(screen.getByText('jane@example.com')).toBeInTheDocument();
    });

    it('renders user avatars', () => {
      render(<MentionDropdown {...defaultProps} />);
      
      const avatars = document.querySelectorAll('.mention-dropdown__avatar img');
      expect(avatars.length).toBe(2);
    });

    it('renders placeholder for users without avatar', () => {
      render(<MentionDropdown {...defaultProps} />);
      
      const placeholders = document.querySelectorAll('.mention-dropdown__avatar-placeholder');
      expect(placeholders.length).toBe(1);
    });

    it('renders with correct position', () => {
      render(<MentionDropdown {...defaultProps} />);
      
      const dropdown = document.querySelector('.mention-dropdown');
      expect(dropdown).toHaveStyle({ top: '100px', left: '50px' });
    });

    it('has correct role and aria-label', () => {
      render(<MentionDropdown {...defaultProps} />);
      
      expect(screen.getByRole('listbox', { name: 'Select a user to mention' })).toBeInTheDocument();
    });
  });

  describe('User Selection', () => {
    it('calls onSelect when user is clicked', async () => {
      render(<MentionDropdown {...defaultProps} />);
      
      await userEvent.click(screen.getByText('John Doe'));
      
      expect(defaultProps.onSelect).toHaveBeenCalledWith('John Doe');
    });

    it('calls onSelect with correct username', async () => {
      render(<MentionDropdown {...defaultProps} />);
      
      await userEvent.click(screen.getByText('Jane Smith'));
      
      expect(defaultProps.onSelect).toHaveBeenCalledWith('Jane Smith');
    });

    it('highlights selected user', () => {
      render(<MentionDropdown {...defaultProps} selectedIndex={1} />);
      
      const selectedItem = document.querySelector('.mention-dropdown__item--selected');
      expect(selectedItem).toBeInTheDocument();
      expect(selectedItem.textContent).toContain('Jane Smith');
    });

    it('marks selected option with aria-selected', () => {
      render(<MentionDropdown {...defaultProps} selectedIndex={2} />);
      
      const items = document.querySelectorAll('[role="option"]');
      expect(items[2]).toHaveAttribute('aria-selected', 'true');
    });
  });

  describe('Loading State', () => {
    it('renders loading state when isLoading is true', () => {
      render(<MentionDropdown {...defaultProps} isLoading={true} />);
      
      expect(screen.getByText('Searching...')).toBeInTheDocument();
    });

    it('does not render user list when loading', () => {
      render(<MentionDropdown {...defaultProps} isLoading={true} />);
      
      expect(screen.queryByText('John Doe')).not.toBeInTheDocument();
    });

    it('renders loading message with spinner', () => {
      render(<MentionDropdown {...defaultProps} isLoading={true} />);
      
      const loadingMsg = document.querySelector('.mention-dropdown__loading');
      expect(loadingMsg).toBeInTheDocument();
      expect(loadingMsg.querySelector('.spinner')).toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('renders empty state when no users', () => {
      render(<MentionDropdown {...defaultProps} users={[]} />);
      
      expect(screen.getByText('No users found')).toBeInTheDocument();
    });

    it('renders empty state with correct class', () => {
      render(<MentionDropdown {...defaultProps} users={[]} />);
      
      const emptyMsg = document.querySelector('.mention-dropdown__empty');
      expect(emptyMsg).toBeInTheDocument();
    });

    it('does not render options in empty state', () => {
      render(<MentionDropdown {...defaultProps} users={[]} />);
      
      expect(screen.queryByRole('option')).not.toBeInTheDocument();
    });
  });

  describe('Click Outside', () => {
    it('calls onClose when clicking outside dropdown', async () => {
      render(<MentionDropdown {...defaultProps} />);
      
      fireEvent.mouseDown(document);
      
      expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
    });

    it('does not call onClose when clicking inside dropdown', async () => {
      render(<MentionDropdown {...defaultProps} />);
      
      await userEvent.click(screen.getByText('John Doe'));
      
      expect(defaultProps.onClose).not.toHaveBeenCalled();
    });
  });

  describe('User Display', () => {
    it('renders user with avatar image', () => {
      render(<MentionDropdown {...defaultProps} />);
      
      const johnAvatar = document.querySelector('.mention-dropdown__avatar img[src*="john.png"]');
      expect(johnAvatar).toBeInTheDocument();
    });

    it('renders user name with correct styling class', () => {
      render(<MentionDropdown {...defaultProps} />);
      
      const nameElement = document.querySelector('.mention-dropdown__name');
      expect(nameElement).toBeInTheDocument();
      expect(nameElement.textContent).toBe('John Doe');
    });

    it('renders user email with correct styling class', () => {
      render(<MentionDropdown {...defaultProps} />);
      
      const emailElement = document.querySelector('.mention-dropdown__email');
      expect(emailElement).toBeInTheDocument();
      expect(emailElement.textContent).toBe('john@example.com');
    });

    it('handles user without email', () => {
      const usersWithoutEmail = [
        { accountId: 'acc1', displayName: 'No Email User', emailAddress: '', avatarUrls: {} }
      ];
      render(<MentionDropdown {...defaultProps} users={usersWithoutEmail} />);
      
      const emailElement = document.querySelector('.mention-dropdown__email');
      expect(emailElement).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('renders all users as options', () => {
      render(<MentionDropdown {...defaultProps} />);
      
      const options = screen.getAllByRole('option');
      expect(options.length).toBe(3);
    });

    it('each option has correct aria-selected based on index', () => {
      render(<MentionDropdown {...defaultProps} selectedIndex={0} />);
      
      const options = screen.getAllByRole('option');
      expect(options[0]).toHaveAttribute('aria-selected', 'true');
      expect(options[1]).toHaveAttribute('aria-selected', 'false');
      expect(options[2]).toHaveAttribute('aria-selected', 'false');
    });

    it('each option is not focusable via keyboard in this component', () => {
      render(<MentionDropdown {...defaultProps} />);
      
      const options = screen.getAllByRole('option');
      options.forEach(option => {
        expect(option).toHaveAttribute('tabIndex', '-1');
      });
    });
  });
});
