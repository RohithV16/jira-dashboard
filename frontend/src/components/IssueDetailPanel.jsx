import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Loader2, AlertCircle, Link2, Paperclip, Calendar, Package,
  PlusCircle, Pencil, Save, XCircle
} from 'lucide-react';
import { sanitizeHtml } from '../utils/sanitize.js';
import {
  SEVERITY_FIELD,
  getIssueTypeIcon,
  getStatusClass,
  getSeverityIcon,
  formatSeverity,
  getInitials
} from '../utils/issueHelpers.jsx';
import { 
  SkeletonTitle, 
  SkeletonText, 
  SkeletonChip,
  SkeletonSidebarItem 
} from './SkeletonComponents.jsx';
import MentionDropdown from './MentionDropdown.jsx';
import DescriptionEditor from './DescriptionEditor.jsx';
import { useMentions } from '../hooks/useMentions.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const getAttachmentUrl = (content, mode) => {
  const baseUrl = mode === 'standalone' ? API_BASE_URL : 'http://localhost:5000';
  return `${baseUrl}/api/issues/image/proxy?url=${encodeURIComponent(content)}`;
};

const handleNavigation = (key, mode, onSubtaskClick) => {
  if (mode === 'standalone') {
    window.location.hash = `#/view/${key}`;
  } else if (onSubtaskClick) {
    onSubtaskClick(key);
  }
};

function AssigneeDropdown({ assigneeSearch, setAssigneeSearch, assignableUsers, setTargetAccountId, targetAccountId }) {
  const inputRef = useRef(null);
  const [dropdownPos, setDropdownPos] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (showSuggestions && assigneeSearch.trim() && inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
      });
    } else {
      setDropdownPos(null);
    }
  }, [assigneeSearch, assignableUsers, showSuggestions]);

  useEffect(() => {
    if (!dropdownPos) return;
    const updatePosition = () => {
      if (inputRef.current) {
        const rect = inputRef.current.getBoundingClientRect();
        setDropdownPos({
          top: rect.bottom + 4,
          left: rect.left,
          width: rect.width,
        });
      }
    };
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [dropdownPos]);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!showSuggestions) return;
    const handleClickOutside = (e) => {
      if (inputRef.current && !inputRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSuggestions]);

  return (
    <div className="assignee-input-container">
      <input
        ref={inputRef}
        type="text"
        className="text-input"
        placeholder="Change assignee..."
        value={assigneeSearch}
        onChange={(e) => {
          setAssigneeSearch(e.target.value);
          setShowSuggestions(true);
          if (targetAccountId) setTargetAccountId(''); // Clear previous selection if typing
        }}
        onFocus={() => setShowSuggestions(true)}
        aria-label="Search for assignee"
      />
      {dropdownPos && showSuggestions && assigneeSearch.trim() && createPortal(
        <div
          className="assignee-suggestions-dropdown"
          style={{
            position: 'fixed',
            top: dropdownPos.top,
            left: dropdownPos.left,
            width: dropdownPos.width,
          }}
        >
          {(() => {
            const filtered = assignableUsers
              .filter(u => (u.displayName || '').toLowerCase().includes(assigneeSearch.toLowerCase()))
              .slice(0, 10);
            
            if (filtered.length > 0) {
              return filtered.map(u => (
                <div
                  key={u.accountId}
                  className="assignee-suggestion-item"
                  onMouseDown={(e) => {
                    e.preventDefault(); // Prevent input blur
                    setTargetAccountId(u.accountId);
                    setAssigneeSearch(u.displayName);
                    setShowSuggestions(false);
                  }}
                >
                  <span className="avatar small">
                    {getInitials(u.displayName)}
                  </span>
                  <span className="user-name">{u.displayName}</span>
                </div>
              ));
            }
            
            return <div className="assignee-suggestion-item empty">No users found</div>;
          })()}
        </div>,
        document.body
      )}
    </div>
  );
}

function CommentInputWithMentions({ value, onChange, onSubmit, projectKey, isSubmitting }) {
  const textareaRef = useRef(null);
  const {
    showMentionDropdown,
    mentionResults,
    mentionPosition,
    selectedIndex,
    isLoadingMentions,
    handleTextChange,
    insertMention,
    handleKeyDown,
    closeMentionDropdown
  } = useMentions(projectKey);

  const handleChange = (e) => {
    const text = e.target.value;
    const cursorPos = e.target.selectionStart;
    handleTextChange(text, cursorPos, e.target);
    onChange(text);
  };

  const handleKeyDownWrapper = (e) => {
    const result = handleKeyDown(e, value);
    if (result && typeof result === 'object' && result.displayName) {
      const mentionResult = insertMention(result.displayName);
      if (mentionResult) {
        onChange(mentionResult.text);
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.focus();
            textareaRef.current.setSelectionRange(mentionResult.cursorPos, mentionResult.cursorPos);
          }
        }, 0);
      }
    }
  };

  const handleSelectMention = (username) => {
    const mentionResult = insertMention(username);
    if (mentionResult) {
      onChange(mentionResult.text);
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(mentionResult.cursorPos, mentionResult.cursorPos);
        }
      }, 0);
    }
  };

  const handleSubmit = () => {
    closeMentionDropdown();
    onSubmit();
  };

  return (
    <div className="comment-composer">
      <div style={{ position: 'relative' }}>
        <textarea
          ref={textareaRef}
          className="comment-box"
          placeholder="Add a comment... (use @ to mention)"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDownWrapper}
          disabled={isSubmitting}
          aria-label="Add comment"
        />
        {showMentionDropdown && (
          <MentionDropdown
            users={mentionResults}
            position={mentionPosition}
            onSelect={handleSelectMention}
            onClose={closeMentionDropdown}
            selectedIndex={selectedIndex}
            isLoading={isLoadingMentions}
          />
        )}
      </div>
      <button
        className="btn-primary"
        onClick={handleSubmit}
        disabled={!value.trim() || isSubmitting}
        aria-label="Post comment"
      >
        {isSubmitting ? (
          <>
            <Loader2 size={16} className="spinner" />
            Posting...
          </>
        ) : 'Post Comment'}
      </button>
    </div>
  );
}

export default function IssueDetailPanel({
  mode,
  issueDetail,
  comments,
  transitions,
  assignableUsers,
  projectVersions,
  drawerLoading,
  drawerError,
  newCommentText,
  setNewCommentText,
  isPostingComment,
  targetTransitionId,
  setTargetTransitionId,
  isTransitioning,
  isTransitioningOptimistic,
  optimisticStatus,
  assigneeSearch,
  setAssigneeSearch,
  targetAccountId,
  setTargetAccountId,
  isAssigning,
  isAssigningOptimistic,
  optimisticAssignee,
  isUpdatingVersions,
  newLabelText,
  setNewLabelText,
  labelSuggestions,
  showLabelSuggestions,
  setShowLabelSuggestions,
  isUpdatingLabels,
  isUploading,
  uploadMessage,
  handlePostComment,
  handleAssignUser,
  handleFileUpload,
  handleUpdateVersion,
  handleAddLabel,
  handleRemoveLabel,
  handleUpdateStatus,
  onSubtaskClick,
  currentUser,
  editingCommentId,
  editingCommentText,
  setEditingCommentText,
  isEditingComment,
  startEditComment,
  cancelEditComment,
  saveEditComment,
  isEditingSummary,
  editingSummaryText,
  setEditingSummaryText,
  isUpdatingSummary,
  startEditSummary,
  cancelEditSummary,
  saveEditSummary,
  isEditingDescription,
  editingDescriptionText,
  setEditingDescriptionText,
  isUpdatingDescription,
  startEditDescription,
  cancelEditDescription,
  saveEditDescription
}) {
  return (
    <>
      {drawerLoading && (
        <>
          <div className="drawer-main">
            <div className="drawer-skeleton">
              <div className="drawer-skeleton-header">
                <SkeletonTitle width="40%" />
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <SkeletonChip />
                  <SkeletonChip width={60} />
                </div>
              </div>
              <div className="drawer-skeleton-description">
                <SkeletonText lines={4} />
              </div>
            </div>
          </div>
          <div className="drawer-sidebar">
            <div className="drawer-skeleton-sidebar">
              <SkeletonSidebarItem />
              <SkeletonSidebarItem />
              <SkeletonSidebarItem />
              <SkeletonSidebarItem />
            </div>
          </div>
        </>
      )}
      {drawerError && (
        <div className="error" role="alert" style={{ gridColumn: '1 / -1' }}>
          <AlertCircle size={16} style={{ marginRight: '0.5rem' }} />
          {drawerError}
        </div>
      )}

      {!drawerLoading && !drawerError && issueDetail && (
        <>
          <div className="drawer-main">
            <div className="main-content-section">
              <div className="section-header">
                <h3>Description</h3>
                {startEditDescription && (
                  <button
                    className="edit-btn"
                    onClick={startEditDescription}
                    aria-label="Edit description"
                  >
                    <Pencil size={14} />
                  </button>
                )}
              </div>
              {isEditingDescription ? (
                <DescriptionEditor
                  content={editingDescriptionText}
                  onSave={saveEditDescription}
                  onCancel={cancelEditDescription}
                  isSaving={isUpdatingDescription}
                />
              ) : (
                <div className="description-content">
                  {issueDetail.fields.descriptionHtml ? (
                    <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(issueDetail.fields.descriptionHtml) }} />
                  ) : (
                    issueDetail.fields.descriptionText || <i style={{ color: 'var(--text-muted)' }}>No description provided.</i>
                  )}
                </div>
              )}
            </div>

            {issueDetail.fields.subtasksMapped?.length > 0 && (
              <div className="main-content-section">
                <h3>Subtasks ({issueDetail.fields.subtasksMapped.length})</h3>
                <div className="subtask-list">
                  {issueDetail.fields.subtasksMapped.map(st => (
                    <div
                      key={st.key}
                      className="subtask-item"
                      onClick={() => handleNavigation(st.key, mode, onSubtaskClick)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && handleNavigation(st.key, mode, onSubtaskClick)}
                    >
                      <span className="issue-key">
                        {getIssueTypeIcon('subtask')}
                        {st.key}
                      </span>
                      <span className={`status-badge ${getStatusClass(st.status)}`}>
                        {st.status}
                      </span>
                      <span className="summary">{st.summary}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {issueDetail.fields.issuelinksMapped?.length > 0 && (
              <div className="main-content-section">
                <h3>Linked Issues ({issueDetail.fields.issuelinksMapped.length})</h3>
                <div className="linked-list">
                  {issueDetail.fields.issuelinksMapped.map(link => (
                    <div
                      key={link.key}
                      className="linked-item"
                      onClick={() => handleNavigation(link.key, mode, onSubtaskClick)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && handleNavigation(link.key, mode, onSubtaskClick)}
                    >
                      <Link2 size={14} className="link-type-icon" style={{ color: 'var(--text-muted)' }} />
                      <span className="link-type">{link.label}</span>
                      <span className="issue-key">{link.key}</span>
                      <span className={`status-badge ${getStatusClass(link.status)}`}>
                        {link.status}
                      </span>
                      <span className="summary">{link.summary}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="main-content-section">
              <h3>Attachments ({issueDetail.fields.attachment?.length || 0})</h3>
              <div className="attachments-list">
                {issueDetail.fields.attachment && issueDetail.fields.attachment.length > 0 ? (
                  issueDetail.fields.attachment.map(att => (
                    <div key={att.id} className="attachment-item">
                      <Paperclip size={14} style={{ color: 'var(--text-muted)' }} />
                      <a
                        href={getAttachmentUrl(att.content, mode)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {att.filename}
                      </a>
                      <span className="size">({Math.round(att.size / 1024)} KB)</span>
                    </div>
                  ))
                ) : (
                  <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                    No attachments yet.
                  </div>
                )}
              </div>
              <div className="upload-zone">
                <input
                  type="file"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                  aria-label="Upload attachment"
                />
                {isUploading && (
                  <div className="upload-message">
                    <Loader2 size={14} style={{ animation: 'spin 1s linear infinite', marginRight: '4px' }} />
                    Uploading...
                  </div>
                )}
                {uploadMessage && (
                  <div className={`upload-message ${uploadMessage.startsWith('Error') ? 'error' : 'success'}`}>
                    {uploadMessage}
                  </div>
                )}
              </div>
            </div>

            <div className="main-content-section">
              <h3>Comments ({comments.length})</h3>
              <CommentInputWithMentions
                value={newCommentText}
                onChange={setNewCommentText}
                onSubmit={handlePostComment}
                projectKey={issueDetail?.fields?.project?.key || issueDetail?.key?.split('-')[0]}
                isSubmitting={isPostingComment}
              />
              {comments.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '13px', padding: '16px', textAlign: 'center', background: 'var(--sidebar-bg)', borderRadius: 'var(--radius-md)', marginTop: '16px' }}>
                  No comments yet. Be the first to comment!
                </div>
              ) : (
                <div className="comments-list">
                  {[...comments].reverse().map(comment => {
                    const isOwnComment = currentUser && (
                      (comment.author?.accountId && comment.author?.accountId === currentUser.accountId) ||
                      (comment.author?.displayName && currentUser.displayName && comment.author?.displayName === currentUser.displayName)
                    );
                    const isEditing = editingCommentId === comment.id;
                    
                    return (
                      <div key={comment.id} className={`comment-item ${isOwnComment ? 'own' : ''}`}>
                        <div className="comment-header">
                          <span className="avatar">
                            {getInitials(comment.author?.displayName || 'Unknown')}
                          </span>
                          <span className="comment-author">{comment.author?.displayName || 'Unknown'}</span>
                          <span className="comment-date">{new Date(comment.created).toLocaleString()}</span>
                          {isOwnComment && !isEditing && (
                            <button
                              className="comment-action-btn"
                              onClick={() => startEditComment(comment.id, comment.bodyText || '')}
                              aria-label="Edit comment"
                              title="Edit comment"
                            >
                              <Pencil size={16} />
                            </button>
                          )}
                        </div>
                        {isEditing ? (
                          <div className="comment-edit-form">
                            <textarea
                              className="comment-box"
                              value={editingCommentText}
                              onChange={(e) => setEditingCommentText(e.target.value)}
                              autoFocus
                              aria-label="Edit comment"
                            />
                            <div className="comment-edit-actions">
                              <button
                                className="btn-primary btn-sm"
                                onClick={saveEditComment}
                                disabled={!editingCommentText.trim() || isEditingComment}
                              >
                                {isEditingComment ? (
                                  <>
                                    <Loader2 size={14} className="spinner" />
                                    Saving...
                                  </>
                                ) : (
                                  <>
                                    <Save size={14} />
                                    Save
                                  </>
                                )}
                              </button>
                              <button
                                className="btn-secondary btn-sm"
                                onClick={cancelEditComment}
                                disabled={isEditingComment}
                              >
                                <XCircle size={14} />
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="comment-body">
                            {comment.renderedHtml ? (
                              <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(comment.renderedHtml) }} />
                            ) : (
                              comment.bodyText || <i>Empty comment</i>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="drawer-sidebar">
            <div className="sidebar-section">
              <div className="sidebar-label">Status</div>
              <div className="status-sidebar">
                <span className={`status-badge ${getStatusClass(optimisticStatus ?? issueDetail.fields.status?.name)}`}>
                  {optimisticStatus ?? issueDetail.fields.status?.name ?? 'Unknown'}
                  {isTransitioningOptimistic && <span className="inline-spinner" aria-label="Saving..." />}
                </span>
                <div className="transition-control">
                  <select
                    className="select-input"
                    value={targetTransitionId}
                    onChange={(e) => setTargetTransitionId(e.target.value)}
                    aria-label="Select transition"
                  >
                    <option value="">Transition...</option>
                    {[...transitions]
                      .sort((a, b) => {
                        const aName = (a.to?.name || a.name).toLowerCase();
                        const bName = (b.to?.name || b.name).toLowerCase();
                        if (aName === 'backlog') return 1;
                        if (bName === 'backlog') return -1;
                        return 0;
                      })
                      .map(t => (
                        <option key={t.id} value={t.id}>{t.to?.name || t.name}</option>
                      ))}
                  </select>
                  <button
                    className="btn-primary btn-sm"
                    disabled={!targetTransitionId || isTransitioning}
                    onClick={() => {
                      const selectedTransition = transitions.find(t => t.id === targetTransitionId);
                      handleUpdateStatus(targetTransitionId, selectedTransition?.to?.name || selectedTransition?.name);
                    }}
                    aria-label="Update status"
                  >
                    {isTransitioning ? '...' : 'Go'}
                  </button>
                </div>
              </div>
            </div>

            <div className="sidebar-section">
              <div className="sidebar-label">Assignee</div>
              <div className="assignee-sidebar">
                {(() => {
                  const displayAssignee = isAssigningOptimistic ? optimisticAssignee : issueDetail.fields.assignee;
                  return displayAssignee ? (
                    <div className="user-info">
                      <span className="avatar small">
                        {getInitials(displayAssignee.displayName)}
                      </span>
                      <span style={{ fontSize: '13px' }}>{displayAssignee.displayName}</span>
                      {isAssigningOptimistic && <span className="inline-spinner" aria-label="Saving..." />}
                    </div>
                  ) : (
                    <span className="unassigned-text">Unassigned</span>
                  );
                })()}
                <AssigneeDropdown
                  assigneeSearch={assigneeSearch}
                  setAssigneeSearch={setAssigneeSearch}
                  assignableUsers={assignableUsers}
                  setTargetAccountId={setTargetAccountId}
                  targetAccountId={targetAccountId}
                />
                {targetAccountId && (
                  <div className="assignee-actions">
                    <button
                      className="btn-primary btn-sm"
                      disabled={isAssigning}
                      onClick={() => {
                        const selectedUser = assignableUsers.find(u => u.accountId === targetAccountId);
                        handleAssignUser(targetAccountId, selectedUser?.displayName || assigneeSearch);
                      }}
                      aria-label={`Assign to ${assigneeSearch}`}
                      title={`Assign to ${assigneeSearch}`}
                    >
                      {isAssigning ? '...' : (
                        <>
                          <Save size={14} />
                          Assign to {assigneeSearch.split(' ')[0]}
                        </>
                      )}
                    </button>
                    <button
                      className="btn-icon"
                      onClick={() => {
                        setTargetAccountId('');
                        setAssigneeSearch('');
                      }}
                      aria-label="Clear"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="sidebar-section">
              <div className="sidebar-label">Severity</div>
              <div className="sidebar-value">
                {issueDetail.fields[SEVERITY_FIELD] ? (
                  <span className={`severity-badge ${(issueDetail.fields[SEVERITY_FIELD].value || issueDetail.fields[SEVERITY_FIELD].name || '').toLowerCase().replace(/\s+/g, '-')}`}>
                    {getSeverityIcon(issueDetail.fields[SEVERITY_FIELD].value || issueDetail.fields[SEVERITY_FIELD].name)}
                    {formatSeverity(issueDetail.fields[SEVERITY_FIELD].value || issueDetail.fields[SEVERITY_FIELD].name)}
                  </span>
                ) : (
                  <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>—</span>
                )}
              </div>
            </div>

            <div className="sidebar-section">
              <div className="sidebar-label">Labels</div>
              <div className="sidebar-labels">
                {(issueDetail.fields.labels || []).map(label => (
                  <span key={label} className="label-tag">
                    {label}
                    <button
                      className="label-remove"
                      onClick={() => handleRemoveLabel(label)}
                      disabled={isUpdatingLabels}
                      title="Remove Label"
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
                <div className="add-label-wrapper" style={{ position: 'relative' }}>
                  {isUpdatingLabels ? (
                    <Loader2 size={12} className="spinner" />
                  ) : (
                    <PlusCircle size={12} style={{ color: 'var(--primary)' }} />
                  )}
                  <input
                    type="text"
                    className="add-label-input"
                    placeholder="Add..."
                    value={newLabelText}
                    onChange={(e) => setNewLabelText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleAddLabel();
                      }
                    }}
                    onFocus={() => setShowLabelSuggestions(labelSuggestions.length > 0)}
                    onBlur={() => setTimeout(() => setShowLabelSuggestions(false), 200)}
                    disabled={isUpdatingLabels}
                  />
                  {showLabelSuggestions && (
                    <div className="label-suggestions-dropdown">
                      {labelSuggestions.map(label => (
                        <div
                          key={label}
                          className="label-suggestion-item"
                          onClick={() => handleAddLabel(label)}
                        >
                          {label}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="sidebar-section">
              <div className="sidebar-label">Fix Version</div>
              <div className="sidebar-value">
                <Package size={14} />
                <select
                  className="version-select"
                  value={issueDetail.fields.fixVersions?.[0]?.id || ''}
                  onChange={(e) => handleUpdateVersion(e.target.value)}
                  disabled={isUpdatingVersions}
                >
                  <option value="">None</option>
                  {projectVersions.map(v => (
                    <option key={v.id} value={v.id}>
                      {v.name} {v.released ? '(Released)' : ''}
                    </option>
                  ))}
                </select>
                {isUpdatingVersions && (
                  <Loader2 size={12} className="spinner" />
                )}
              </div>
            </div>

            <div className="sidebar-section">
              <div className="sidebar-label">Reporter</div>
              <div className="sidebar-value">
                <span className="avatar small">
                  {getInitials(issueDetail.fields.reporter?.displayName || 'Unknown')}
                </span>
                <span>{issueDetail.fields.reporter?.displayName || 'Unknown'}</span>
              </div>
            </div>

            <div className="sidebar-section">
              <div className="sidebar-label">Created</div>
              <div className="sidebar-date">
                <Calendar size={14} />
                <span>{new Date(issueDetail.fields.created).toLocaleDateString()}</span>
              </div>
            </div>

            <div className="sidebar-section">
              <div className="sidebar-label">Updated</div>
              <div className="sidebar-date">
                <Calendar size={14} />
                <span>{new Date(issueDetail.fields.updated).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}