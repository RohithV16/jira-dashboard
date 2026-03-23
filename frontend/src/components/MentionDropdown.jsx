import React, { useEffect, useRef } from 'react';
import { User } from 'lucide-react';

export default function MentionDropdown({
  users,
  position,
  onSelect,
  onClose,
  selectedIndex,
  isLoading
}) {
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  if (isLoading) {
    return (
      <div 
        ref={dropdownRef}
        className="mention-dropdown"
        style={{ top: position.top, left: position.left }}
      >
        <div className="mention-dropdown__loading">
          <span className="spinner" />
          Searching...
        </div>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div 
        ref={dropdownRef}
        className="mention-dropdown"
        style={{ top: position.top, left: position.left }}
      >
        <div className="mention-dropdown__empty">
          No users found
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={dropdownRef}
      className="mention-dropdown"
      style={{ top: position.top, left: position.left }}
      role="listbox"
      aria-label="Select a user to mention"
    >
      {users.map((user, index) => (
        <div
          key={user.accountId}
          className={`mention-dropdown__item ${index === selectedIndex ? 'mention-dropdown__item--selected' : ''}`}
          onClick={() => onSelect(user.displayName)}
          role="option"
          aria-selected={index === selectedIndex}
          tabIndex={-1}
        >
          <div className="mention-dropdown__avatar">
            {user.avatarUrls?.['48x48'] ? (
              <img 
                src={user.avatarUrls['48x48']} 
                alt=""
                width={32}
                height={32}
              />
            ) : (
              <div className="mention-dropdown__avatar-placeholder">
                <User size={16} />
              </div>
            )}
          </div>
          <div className="mention-dropdown__info">
            <span className="mention-dropdown__name">{user.displayName}</span>
            {user.emailAddress && (
              <span className="mention-dropdown__email">{user.emailAddress}</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
