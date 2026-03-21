import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getIssues, fetchIssueDetail, fetchComments, postComment, fetchTransitions, transitionIssue, fetchAssignableUsers, assignIssue, uploadAttachment, fetchIssueTypes, createIssue, fetchProjectVersions, updateIssue, searchLabels } from './services/api';
import { 
  Search, X, Plus, Loader2, AlertCircle, CheckCircle, Info, 
  ChevronUp, ChevronDown, Minus, Bug, FileText, ClipboardList, Layers,
  Inbox, Paperclip, Link2, Tag, Package, Calendar, PlusCircle,
  Maximize2, Minimize2, ExternalLink, ArrowLeft
} from 'lucide-react';
import './index.css';

const STATUS_CHIPS = [
  { value: '', label: 'Active', icon: null },
  { value: 'To Do', label: 'To Do', icon: Minus },
  { value: 'In Progress', label: 'In Progress', icon: ChevronUp },
  { value: 'Done', label: 'Done', icon: CheckCircle },
  { value: 'Cancelled', label: 'Cancelled', icon: X },
  { value: 'Closed', label: 'Closed', icon: AlertCircle },
];

const getStatusClass = (status) => {
  if (!status) return '';
  const normalized = status.toLowerCase().replace(/\s+/g, '-');
  if (normalized === 'in-progress') return 'in-progress';
  if (normalized === 'done') return 'done';
  if (normalized === 'closed') return 'closed';
  return 'todo';
};

const getPriorityIcon = (priority) => {
  if (!priority) return null;
  const name = priority.toLowerCase();
  if (name.includes('highest') || name.includes('high')) {
    return <ChevronUp size={16} />;
  }
  if (name.includes('lowest') || name.includes('low')) {
    return <ChevronDown size={16} />;
  }
  return <Minus size={16} />;
};

const getIssueTypeIcon = (type) => {
  if (!type) return <FileText size={16} />;
  const name = type.toLowerCase();
  if (name.includes('bug')) return <Bug size={16} />;
  if (name.includes('story') || name.includes('epic')) return <Layers size={16} />;
  if (name.includes('task')) return <ClipboardList size={16} />;
  return <FileText size={16} />;
};

const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

const SEVERITY_FIELD = 'customfield_10260';

const getSeverityIcon = (severity) => {
  if (!severity) return null;
  const name = severity.toLowerCase();
  if (name.includes('blocker') || name.includes('critical') || name.includes('sev-1')) {
    return <AlertCircle size={14} />;
  }
  if (name.includes('major') || name.includes('sev-2')) {
    return <ChevronUp size={14} />;
  }
  if (name.includes('minor') || name.includes('sev-3')) {
    return <Minus size={14} />;
  }
  if (name.includes('trivial') || name.includes('sev-4') || name.includes('sev-5')) {
    return <ChevronDown size={14} />;
  }
  return <Info size={14} />;
};

const formatSeverity = (severity) => {
  if (!severity) return '';
  return severity;
};

function StandaloneIssuePage() {
  const [issueKey, setIssueKey] = useState(null);
  const [issueDetail, setIssueDetail] = useState(null);
  const [comments, setComments] = useState([]);
  const [transitions, setTransitions] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [newCommentText, setNewCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [targetTransitionId, setTargetTransitionId] = useState('');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [targetAccountId, setTargetAccountId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [projectVersions, setProjectVersions] = useState([]);
  const [isUpdatingVersions, setIsUpdatingVersions] = useState(false);
  const [newLabelText, setNewLabelText] = useState('');
  const [labelSuggestions, setLabelSuggestions] = useState([]);
  const [showLabelSuggestions, setShowLabelSuggestions] = useState(false);
  const [isUpdatingLabels, setIsUpdatingLabels] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  useEffect(() => {
    const loadFromHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/view/')) {
        const key = hash.replace('#/view/', '');
        if (key && key !== issueKey) {
          setIssueKey(key);
          loadIssueData(key);
        }
      }
    };
    
    loadFromHash();
    window.addEventListener('hashchange', loadFromHash);
    window.addEventListener('popstate', loadFromHash);
    
    return () => {
      window.removeEventListener('hashchange', loadFromHash);
      window.removeEventListener('popstate', loadFromHash);
    };
  }, [issueKey]);

  useEffect(() => {
    if (!newLabelText || newLabelText.length < 1) {
      setLabelSuggestions([]);
      setShowLabelSuggestions(false);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const labels = await searchLabels(newLabelText);
        const currentLabels = issueDetail?.fields?.labels || [];
        const filtered = labels.filter(l => !currentLabels.includes(l));
        setLabelSuggestions(filtered);
        setShowLabelSuggestions(filtered.length > 0);
      } catch (err) {
        console.error('Label search error:', err);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [newLabelText, issueDetail]);

  useEffect(() => {
    if (!issueKey || !assigneeSearch || assigneeSearch.length < 1) return;
    const timer = setTimeout(async () => {
      try {
        const users = await fetchAssignableUsers(issueKey, assigneeSearch);
        setAssignableUsers(users);
      } catch (err) {
        console.error('Assignee search error:', err);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [assigneeSearch, issueKey]);

  const loadIssueData = async (key) => {
    setLoading(true);
    setError(null);
    setIssueDetail(null);
    setComments([]);
    setTransitions([]);
    setAssignableUsers([]);
    setNewCommentText('');
    setTargetTransitionId('');
    setTargetAccountId('');
    setAssigneeSearch('');
    setUploadMessage('');
    setNewLabelText('');
    
    try {
      const [detailData, commentsData, transitionsData, usersData] = await Promise.all([
        fetchIssueDetail(key),
        fetchComments(key),
        fetchTransitions(key).catch(() => []),
        fetchAssignableUsers(key).catch(() => [])
      ]);
      setIssueDetail(detailData);
      setComments(commentsData);
      setTransitions(transitionsData);
      setAssignableUsers(usersData);
      
      if (detailData.fields.project?.key) {
        const versions = await fetchProjectVersions(detailData.fields.project.key).catch(() => []);
        setProjectVersions(versions);
      }
    } catch (err) {
      setError(err.message || 'Failed to load issue');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!targetTransitionId || !issueKey) return;
    setIsTransitioning(true);
    try {
      await transitionIssue(issueKey, targetTransitionId);
      const updatedDetail = await fetchIssueDetail(issueKey);
      setIssueDetail(updatedDetail);
      const newTransitions = await fetchTransitions(issueKey);
      setTransitions(newTransitions);
      setTargetTransitionId('');
      addToast('Status updated successfully', 'success');
    } catch (err) {
      addToast(`Error updating status: ${err.message}`, 'error');
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleAssignUser = async () => {
    if (!targetAccountId || !issueKey) return;
    setIsAssigning(true);
    try {
      await assignIssue(issueKey, targetAccountId);
      const updatedDetail = await fetchIssueDetail(issueKey);
      setIssueDetail(updatedDetail);
      setTargetAccountId('');
      addToast('Issue assigned successfully', 'success');
    } catch (err) {
      addToast(`Error assigning user: ${err.message}`, 'error');
    } finally {
      setIsAssigning(false);
    }
  };

  const handlePostComment = async () => {
    if (!newCommentText.trim() || !issueKey) return;
    setIsPostingComment(true);
    try {
      const postedComment = await postComment(issueKey, newCommentText);
      setComments(prev => [...prev, postedComment]);
      setNewCommentText('');
      addToast('Comment posted successfully', 'success');
    } catch (err) {
      addToast(`Error posting comment: ${err.message}`, 'error');
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !issueKey) return;
    
    if (file.size > 10 * 1024 * 1024) {
      setUploadMessage('Error: File size exceeds 10MB limit');
      return;
    }
    
    setIsUploading(true);
    setUploadMessage('');
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      await uploadAttachment(issueKey, formData);
      setUploadMessage('File uploaded successfully');
      const updatedDetail = await fetchIssueDetail(issueKey);
      setIssueDetail(updatedDetail);
    } catch (err) {
      setUploadMessage(`Error uploading file: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpdateVersion = async (versionId) => {
    if (!issueKey) return;
    setIsUpdatingVersions(true);
    try {
      await updateIssue(issueKey, { fixVersions: versionId ? [{ id: versionId }] : [] });
      const updatedDetail = await fetchIssueDetail(issueKey);
      setIssueDetail(updatedDetail);
      addToast('Fix version updated', 'success');
    } catch (err) {
      addToast(`Error updating version: ${err.message}`, 'error');
    } finally {
      setIsUpdatingVersions(false);
    }
  };

  const handleAddLabel = async (labelToAdd) => {
    if (!issueKey) return;
    const label = labelToAdd || newLabelText.trim();
    if (!label) return;
    
    setIsUpdatingLabels(true);
    try {
      const currentLabels = issueDetail?.fields?.labels || [];
      await updateIssue(issueKey, { labels: [...currentLabels, label] });
      const updatedDetail = await fetchIssueDetail(issueKey);
      setIssueDetail(updatedDetail);
      setNewLabelText('');
      setShowLabelSuggestions(false);
      addToast('Label added', 'success');
    } catch (err) {
      addToast(`Error adding label: ${err.message}`, 'error');
    } finally {
      setIsUpdatingLabels(false);
    }
  };

  const handleRemoveLabel = async (labelToRemove) => {
    if (!issueKey) return;
    setIsUpdatingLabels(true);
    try {
      const currentLabels = issueDetail?.fields?.labels || [];
      await updateIssue(issueKey, { labels: currentLabels.filter(l => l !== labelToRemove) });
      const updatedDetail = await fetchIssueDetail(issueKey);
      setIssueDetail(updatedDetail);
      addToast('Label removed', 'success');
    } catch (err) {
      addToast(`Error removing label: ${err.message}`, 'error');
    } finally {
      setIsUpdatingLabels(false);
    }
  };

  if (loading) {
    return (
      <div className="standalone-page">
        <div className="standalone-issue-container">
          <header className="standalone-header">
            <a href="/" className="standalone-back-btn">
              <ArrowLeft size={18} />
              Back to Dashboard
            </a>
          </header>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Loader2 size={32} style={{ animation: 'spin 1s linear infinite' }} />
            <span style={{ marginLeft: '12px', fontSize: '16px', color: 'var(--text-muted)' }}>Loading issue...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !issueDetail) {
    return (
      <div className="standalone-page">
        <div className="standalone-issue-container">
          <header className="standalone-header">
            <a href="/" className="standalone-back-btn">
              <ArrowLeft size={18} />
              Back to Dashboard
            </a>
          </header>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
            <AlertCircle size={48} style={{ color: '#de350b' }} />
            <h2 style={{ margin: 0, color: 'var(--text-main)' }}>{error || 'Issue not found'}</h2>
            <a href="/" className="btn-primary" style={{ textDecoration: 'none', padding: '12px 24px' }}>
              Back to Dashboard
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="standalone-page">
      <div className="standalone-issue-container">
        <header className="standalone-header">
          <a href="/" className="standalone-back-btn">
            <ArrowLeft size={18} />
            Back to Dashboard
          </a>
          <div className="drawer-header-actions">
            <button className="action-btn" aria-label="Watch issue">
              <Info size={18} />
            </button>
            <button 
              className="action-btn" 
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                addToast('Link copied to clipboard', 'success');
              }}
              aria-label="Copy link"
            >
              <Link2 size={18} />
            </button>
          </div>
        </header>

        <div className="drawer-body">
          <div className="drawer-main">
            <div className="main-content-section">
              <h3>Description</h3>
              <div className="description-content">
                {issueDetail.fields.descriptionHtml ? (
                  <div dangerouslySetInnerHTML={{ __html: issueDetail.fields.descriptionHtml }} />
                ) : (
                  issueDetail.fields.descriptionText || <i style={{ color: 'var(--text-muted)' }}>No description provided.</i>
                )}
              </div>
            </div>

            {issueDetail.fields.subtasksMapped?.length > 0 && (
              <div className="main-content-section">
                <h3>Subtasks ({issueDetail.fields.subtasksMapped.length})</h3>
                <div className="subtask-list">
                  {issueDetail.fields.subtasksMapped.map(st => (
                    <div key={st.key} className="subtask-item">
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
                    <div key={link.key} className="linked-item">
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
                        href={`http://localhost:5000/api/issues/image/proxy?url=${encodeURIComponent(att.content)}`}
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
              <div className="comment-composer">
                <textarea 
                  className="comment-box" 
                  placeholder="Add a comment..." 
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  disabled={isPostingComment}
                  aria-label="Add comment"
                />
                <button 
                  className="btn-primary" 
                  onClick={handlePostComment}
                  disabled={!newCommentText.trim() || isPostingComment}
                  aria-label="Post comment"
                >
                  {isPostingComment ? (
                    <>
                      <Loader2 size={16} className="spinner" />
                      Posting...
                    </>
                  ) : 'Post Comment'}
                </button>
              </div>
              {comments.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '13px', padding: '16px', textAlign: 'center', background: 'var(--sidebar-bg)', borderRadius: 'var(--radius-md)', marginTop: '16px' }}>
                  No comments yet. Be the first to comment!
                </div>
              ) : (
                <div className="comments-list">
                  {[...comments].reverse().map(comment => (
                    <div key={comment.id} className="comment-item">
                      <div className="comment-header">
                        <span className="avatar">
                          {getInitials(comment.author?.displayName || 'Unknown')}
                        </span>
                        <span className="comment-author">{comment.author?.displayName || 'Unknown'}</span>
                        <span className="comment-date">{new Date(comment.created).toLocaleString()}</span>
                      </div>
                      <div className="comment-body">
                        {comment.renderedHtml ? (
                          <div dangerouslySetInnerHTML={{ __html: comment.renderedHtml }} />
                        ) : (
                          comment.bodyText || <i>Empty comment</i>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="drawer-sidebar">
            <div className="sidebar-section">
              <div className="sidebar-label">Status</div>
              <div className="status-sidebar">
                <span className={`status-badge ${getStatusClass(issueDetail.fields.status?.name)}`}>
                  {issueDetail.fields.status?.name || 'Unknown'}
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
                    onClick={handleUpdateStatus}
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
                {issueDetail.fields.assignee ? (
                  <div className="user-info">
                    <span className="avatar small">
                      {getInitials(issueDetail.fields.assignee.displayName)}
                    </span>
                    <span style={{ fontSize: '13px' }}>{issueDetail.fields.assignee.displayName}</span>
                  </div>
                ) : (
                  <span className="unassigned-text">Unassigned</span>
                )}
                <input 
                  type="text" 
                  className="text-input" 
                  placeholder="Change assignee..." 
                  value={assigneeSearch}
                  onChange={(e) => setAssigneeSearch(e.target.value)}
                  aria-label="Search for assignee"
                />
                {assigneeSearch.trim() && (
                  <div className="assignee-suggestions-dropdown">
                    {assignableUsers
                      .filter(u => u.displayName.toLowerCase().includes(assigneeSearch.toLowerCase()))
                      .slice(0, 10)
                      .map(u => (
                        <div 
                          key={u.accountId} 
                          className="assignee-suggestion-item"
                          onClick={() => {
                            setTargetAccountId(u.accountId);
                            setAssigneeSearch(u.displayName);
                          }}
                        >
                          <span className="avatar small">
                            {getInitials(u.displayName)}
                          </span>
                          <span className="user-name">{u.displayName}</span>
                        </div>
                      ))}
                  </div>
                )}
                {targetAccountId && (
                  <div className="assignee-actions">
                    <button 
                      className="btn-primary btn-sm"
                      disabled={isAssigning}
                      onClick={handleAssignUser}
                      aria-label="Assign"
                    >
                      {isAssigning ? '...' : 'Assign'}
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
              <div className="sidebar-label">Priority</div>
              <div className="sidebar-value">
                <span className={`priority-badge ${issueDetail.fields.priority?.name?.toLowerCase().replace(/\s+/g, '-') || ''}`}>
                  {getPriorityIcon(issueDetail.fields.priority?.name)}
                  {issueDetail.fields.priority?.name || 'None'}
                </span>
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
          </div>
        </div>
      </div>

      {toasts.length > 0 && (
        <div className="standalone-toast-container">
          {toasts.map(toast => (
            <div key={toast.id} className={`standalone-toast ${toast.type}`}>
              {toast.type === 'success' && <CheckCircle size={16} />}
              {toast.type === 'error' && <AlertCircle size={16} />}
              {toast.type === 'info' && <Info size={16} />}
              {toast.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function App() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [projectKey] = useState('ADW');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  const [selectedIssueKey, setSelectedIssueKey] = useState(null);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [isStandaloneView, setIsStandaloneView] = useState(false);
  const isInitialLoad = useRef(true);
  const [issueDetail, setIssueDetail] = useState(null);
  const [comments, setComments] = useState([]);
  const [transitions, setTransitions] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerError, setDrawerError] = useState(null);
  
  const [newCommentText, setNewCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [issueTypes, setIssueTypes] = useState([]);
  const [createData, setCreateData] = useState({
    projectKey: '',
    summary: '',
    description: '',
    issueType: '',
    priority: ''
  });
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const [targetTransitionId, setTargetTransitionId] = useState('');
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [targetAccountId, setTargetAccountId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  const [toasts, setToasts] = useState([]);
  
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);

  const [projectVersions, setProjectVersions] = useState([]);
  const [newLabelText, setNewLabelText] = useState('');
  const [labelSuggestions, setLabelSuggestions] = useState([]);
  const [showLabelSuggestions, setShowLabelSuggestions] = useState(false);
  const [isUpdatingLabels, setIsUpdatingLabels] = useState(false);
  const [isUpdatingVersions, setIsUpdatingVersions] = useState(false);

  // URL hash sync - open issue from URL
  useEffect(() => {
    const checkHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/issue/')) {
        const issueKey = hash.replace('#/issue/', '');
        if (issueKey && issueKey !== selectedIssueKey) {
          openDrawer(issueKey);
        }
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  // Fetch label suggestions when typing
  useEffect(() => {
    if (!newLabelText || newLabelText.length < 1) {
      setLabelSuggestions([]);
      setShowLabelSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const labels = await searchLabels(newLabelText);
        const currentLabels = issueDetail?.fields?.labels || [];
        const filtered = labels.filter(l => !currentLabels.includes(l));
        setLabelSuggestions(filtered);
        setShowLabelSuggestions(filtered.length > 0);
      } catch (err) {
        console.error('Label search error:', err);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [newLabelText, issueDetail]);

  useEffect(() => {
    const checkStandalone = () => {
      const hash = window.location.hash;
      
      // Only treat as standalone on initial page load
      // Ignore hash changes from clicking issues in the dashboard
      if (isInitialLoad.current) {
        setIsStandaloneView(hash.startsWith('#/view/'));
        isInitialLoad.current = false;
      }
    };
    
    checkStandalone();
    window.addEventListener('hashchange', checkStandalone);
    window.addEventListener('popstate', checkStandalone);
    window.addEventListener('load', checkStandalone);
    
    return () => {
      window.removeEventListener('hashchange', checkStandalone);
      window.removeEventListener('popstate', checkStandalone);
      window.removeEventListener('load', checkStandalone);
    };
  }, []);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const fetchIssuesList = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getIssues({
        project: projectKey,
        status: statusFilter ? statusFilter : 'exclude:Done,Cancelled,Closed',
      });
      setIssues(data.issues || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch issues');
    } finally {
      setLoading(false);
    }
  };

  const fetchSuggestions = async (query) => {
    if (!query || query.length < 2) {
      setSearchSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    try {
      // Pass the search query only to get suggestions
      const data = await getIssues({
        project: projectKey,
        search: query,
      });
      const suggestions = (data.issues || []).slice(0, 6);
      setSearchSuggestions(suggestions);
      setShowSuggestions(suggestions.length > 0);
      setSelectedSuggestionIndex(-1);
    } catch (err) {
      console.error('Suggestion fetch error:', err);
      setSearchSuggestions([]);
      setShowSuggestions(false);
    }
  };

  // Fetch only table issues on filter change (but NOT on search typing)
  useEffect(() => {
    fetchIssuesList();
  }, [projectKey, statusFilter]);

  // Fetch suggestions only (separately) on search typing
  useEffect(() => {
    if (!searchQuery) {
      setSearchSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const timer = setTimeout(() => {
      fetchSuggestions(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Debounced search for assignable users when typing
  useEffect(() => {
    if (!selectedIssueKey || !assigneeSearch || assigneeSearch.length < 1) return;
    
    const timer = setTimeout(async () => {
      try {
        const users = await fetchAssignableUsers(selectedIssueKey, assigneeSearch);
        setAssignableUsers(users);
      } catch (err) {
        console.error('Assignee search error:', err);
      }
    }, 500);
    
    return () => clearTimeout(timer);
  }, [assigneeSearch, selectedIssueKey]);

  useEffect(() => {
    if (createData.projectKey) {
      fetchIssueTypes(createData.projectKey).then(setIssueTypes).catch(console.error);
    } else {
      setIssueTypes([]);
    }
  }, [createData.projectKey]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        document.querySelector('.text-input')?.focus();
      }
      if (e.key === 'Escape') {
        if (showSuggestions) {
          setShowSuggestions(false);
          setSelectedSuggestionIndex(-1);
        } else if (selectedIssueKey) {
          setSelectedIssueKey(null);
        } else if (showCreateModal) {
          setShowCreateModal(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIssueKey, showCreateModal, showSuggestions]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showSuggestions && !e.target.closest('.search-input-wrapper')) {
        setShowSuggestions(false);
        setSelectedSuggestionIndex(-1);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showSuggestions]);

  const openDrawer = async (issueKey) => {
    isInitialLoad.current = false;
    setSelectedIssueKey(issueKey);
    setDrawerLoading(true);
    setDrawerError(null);
    setIssueDetail(null);
    setComments([]);
    setTransitions([]);
    setAssignableUsers([]);
    setNewCommentText('');
    setTargetTransitionId('');
    setTargetAccountId('');
    setAssigneeSearch('');
    setUploadMessage('');
    setNewLabelText('');
    setIsDrawerExpanded(false);
    
    try {
      const [detailData, commentsData, transitionsData, usersData] = await Promise.all([
        fetchIssueDetail(issueKey),
        fetchComments(issueKey),
        fetchTransitions(issueKey).catch(() => []),
        fetchAssignableUsers(issueKey).catch(() => [])
      ]);
      setIssueDetail(detailData);
      setComments(commentsData);
      setTransitions(transitionsData);
      setAssignableUsers(usersData);

      // Fetch project versions if project info is available
      if (detailData.fields.project?.key) {
        const versions = await fetchProjectVersions(detailData.fields.project.key).catch(() => []);
        setProjectVersions(versions);
      }
    } catch (err) {
      setDrawerError(err.message || 'Failed to load issue details');
    } finally {
      setDrawerLoading(false);
    }
  };

  const closeDrawer = () => {
    setSelectedIssueKey(null);
  };

  const handleUpdateStatus = async () => {
    if (!targetTransitionId) return;
    setIsTransitioning(true);
    try {
      await transitionIssue(selectedIssueKey, targetTransitionId);
      await fetchIssuesList();
      const updatedDetail = await fetchIssueDetail(selectedIssueKey);
      setIssueDetail(updatedDetail);
      const newTransitions = await fetchTransitions(selectedIssueKey);
      setTransitions(newTransitions);
      setTargetTransitionId('');
      addToast('Status updated successfully', 'success');
    } catch (err) {
      addToast(`Error updating status: ${err.message}`, 'error');
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleAssignUser = async () => {
    if (!targetAccountId) return;
    setIsAssigning(true);
    try {
      await assignIssue(selectedIssueKey, targetAccountId);
      await fetchIssuesList();
      const updatedDetail = await fetchIssueDetail(selectedIssueKey);
      setIssueDetail(updatedDetail);
      setTargetAccountId('');
      addToast('Issue assigned successfully', 'success');
    } catch (err) {
      addToast(`Error assigning user: ${err.message}`, 'error');
    } finally {
      setIsAssigning(false);
    }
  };

  const handlePostComment = async () => {
    if (!newCommentText.trim()) return;
    setIsPostingComment(true);
    try {
      const postedComment = await postComment(selectedIssueKey, newCommentText);
      setComments(prev => [...prev, postedComment]);
      setNewCommentText('');
      addToast('Comment posted', 'success');
    } catch (err) {
      addToast(`Error posting comment: ${err.message}`, 'error');
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    setUploadMessage('');
    try {
      await uploadAttachment(selectedIssueKey, file);
      setUploadMessage(`Successfully attached ${file.name}`);
      addToast('File attached successfully', 'success');
    } catch (err) {
      setUploadMessage(`Error attaching file: ${err.message}`);
      addToast(`Error attaching file: ${err.message}`, 'error');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleCreateSubmit = async () => {
    if (!createData.projectKey || !createData.summary || !createData.issueType) return;
    setIsCreating(true);
    setCreateError('');
    try {
      await createIssue(createData);
      setShowCreateModal(false);
      setCreateData({ projectKey: '', summary: '', description: '', issueType: '', priority: '' });
      fetchIssuesList();
      addToast('Issue created successfully', 'success');
    } catch (err) {
      setCreateError(err.message || 'Failed to create issue');
      addToast(`Error creating issue: ${err.message}`, 'error');
    } finally {
      setIsCreating(false);
    }
  };

  const handleAddLabel = async (labelToAdd) => {
    const label = (typeof labelToAdd === 'string' ? labelToAdd : newLabelText).trim();
    if (!label) return;
    const currentLabels = issueDetail.fields.labels || [];
    if (currentLabels.includes(label)) return;
    
    setIsUpdatingLabels(true);
    try {
      const updatedLabels = [...currentLabels, label];
      await updateIssue(selectedIssueKey, { labels: updatedLabels });
      const updatedDetail = { ...issueDetail };
      updatedDetail.fields.labels = updatedLabels;
      setIssueDetail(updatedDetail);
      setNewLabelText('');
      setShowLabelSuggestions(false);
      addToast('Label added', 'success');
    } catch (err) {
      addToast(`Error adding label: ${err.message}`, 'error');
    } finally {
      setIsUpdatingLabels(false);
    }
  };

  const handleRemoveLabel = async (labelToRemove) => {
    setIsUpdatingLabels(true);
    try {
      const updatedLabels = issueDetail.fields.labels.filter(l => l !== labelToRemove);
      await updateIssue(selectedIssueKey, { labels: updatedLabels });
      const updatedDetail = { ...issueDetail };
      updatedDetail.fields.labels = updatedLabels;
      setIssueDetail(updatedDetail);
      addToast('Label removed', 'success');
    } catch (err) {
      addToast(`Error removing label: ${err.message}`, 'error');
    } finally {
      setIsUpdatingLabels(false);
    }
  };

  const handleUpdateVersion = async (versionId) => {
    setIsUpdatingVersions(true);
    try {
      const fixVersions = versionId ? [{ id: versionId }] : [];
      await updateIssue(selectedIssueKey, { fixVersions });
      const updatedDetail = { ...issueDetail };
      const selectedVersion = projectVersions.find(v => v.id === versionId);
      updatedDetail.fields.fixVersions = selectedVersion ? [selectedVersion] : [];
      setIssueDetail(updatedDetail);
      addToast('Fix version updated', 'success');
    } catch (err) {
      addToast(`Error updating version: ${err.message}`, 'error');
    } finally {
      setIsUpdatingVersions(false);
    }
  };

  const renderLoadingSkeleton = () => (
    <div className="table-container">
      <table className="issue-table">
        <thead>
          <tr>
            <th>Key</th>
            <th>Summary</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Priority</th>
            <th>Severity</th>
          </tr>
        </thead>
        <tbody>
          {[...Array(5)].map((_, i) => (
            <tr key={i} className="skeleton-row">
              <td><div className="skeleton skeleton-cell" style={{ maxWidth: '100px' }}></div></td>
              <td><div className="skeleton skeleton-cell"></div></td>
              <td><div className="skeleton skeleton-cell" style={{ maxWidth: '100px' }}></div></td>
              <td><div className="skeleton skeleton-avatar"></div></td>
              <td><div className="skeleton skeleton-cell" style={{ maxWidth: '80px' }}></div></td>
              <td><div className="skeleton skeleton-cell" style={{ maxWidth: '80px' }}></div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  if (isStandaloneView) {
    return <StandaloneIssuePage />;
  }

  return (
    <div className="dashboard-container">
      <header className="header">
        <h1>Jira Dashboard</h1>
        <div className="header-actions">
          <button className="btn-primary" onClick={() => setShowCreateModal(true)} aria-label="Create new issue">
            <Plus size={18} />
            Create Issue
          </button>
        </div>
      </header>

      <div className="controls">
        <div className="controls-main">
          <div className="input-group search-group">
            <label className="input-label">Search</label>
            <div className="search-input-wrapper">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                className="text-input"
                placeholder="Search issues or jump to (e.g. ADW-123)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (selectedSuggestionIndex >= 0 && searchSuggestions[selectedSuggestionIndex]) {
                      openDrawer(searchSuggestions[selectedSuggestionIndex].key);
                      setSearchQuery('');
                      setShowSuggestions(false);
                    } else if (searchQuery.trim()) {
                      const query = searchQuery.trim().toUpperCase();
                      const jiraKeyPattern = /^[A-Z]+-\d+$/;
                      if (jiraKeyPattern.test(query)) {
                        openDrawer(query);
                      }
                    }
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setSelectedSuggestionIndex(prev => 
                      prev < searchSuggestions.length - 1 ? prev + 1 : prev
                    );
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setSelectedSuggestionIndex(prev => prev > 0 ? prev - 1 : -1);
                  } else if (e.key === 'Escape') {
                    setShowSuggestions(false);
                    setSelectedSuggestionIndex(-1);
                  }
                }}
                onFocus={() => {
                  if (searchSuggestions.length > 0) {
                    setShowSuggestions(true);
                  }
                }}
                aria-label="Search issues"
                aria-autocomplete="list"
              />
              {searchQuery && (
                <button 
                  className="search-clear-btn" 
                  onClick={() => {
                    setSearchQuery('');
                    setShowSuggestions(false);
                  }}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
              {showSuggestions && searchSuggestions.length > 0 && (
                <div className="search-suggestions-dropdown">
                  {searchSuggestions.map((issue, index) => (
                    <div
                      key={issue.id}
                      className={`search-suggestion-item ${index === selectedSuggestionIndex ? 'selected' : ''}`}
                      onClick={() => {
                        openDrawer(issue.key);
                        setSearchQuery('');
                        setShowSuggestions(false);
                      }}
                      onMouseEnter={() => setSelectedSuggestionIndex(index)}
                    >
                      <span className="suggestion-key">{issue.key}</span>
                      <span className="suggestion-summary">{issue.fields.summary}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="error" role="alert">
          <AlertCircle size={16} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
          {error}
        </div>
      )}

      {loading && renderLoadingSkeleton()}

      {!loading && !error && issues.length === 0 && (
        <div className="empty-state">
          <Inbox size={48} className="empty-state-icon" />
          <h3>No issues found</h3>
          <p>Try adjusting your filters or create a new issue</p>
        </div>
      )}

      {!loading && !error && issues.length > 0 && (
        <div className="table-container">
          <table className="issue-table" role="grid">
            <thead>
              <tr>
                <th>Key</th>
                <th>Summary</th>
                 <th>Status</th>
                 <th>Assignee</th>
                 <th>Severity</th>
              </tr>
            </thead>
            <tbody>
              {[...issues]
                .sort((a, b) => {
                  const aStatus = a.fields.status?.name?.toLowerCase() || '';
                  const bStatus = b.fields.status?.name?.toLowerCase() || '';
                  if (aStatus === 'backlog' && bStatus !== 'backlog') return 1;
                  if (aStatus !== 'backlog' && bStatus === 'backlog') return -1;
                  return 0;
                })
                .map((issue) => (
                <tr 
                  key={issue.id} 
                  className="clickable-row" 
                  onClick={() => openDrawer(issue.key)}
                  role="row"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && openDrawer(issue.key)}
                >
                  <td>
                    <span className="issue-key">
                      {getIssueTypeIcon(issue.fields.issuetype?.name)}
                      {issue.key}
                    </span>
                  </td>
                  <td>
                    <span className="issue-summary" title={issue.fields.summary}>
                      {issue.fields.summary}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${getStatusClass(issue.fields.status?.name)}`}>
                      {issue.fields.status?.name || 'Unknown'}
                    </span>
                  </td>
                  <td>
                    <div className="assignee-cell">
                      {issue.fields.assignee ? (
                        <>
                          <span className="avatar">
                            {getInitials(issue.fields.assignee.displayName)}
                          </span>
                          <span>{issue.fields.assignee.displayName}</span>
                        </>
                      ) : (
                        <>
                          <span className="avatar placeholder">
                            {getInitials('Unassigned')}
                          </span>
                          <span>Unassigned</span>
                        </>
                      )}
                    </div>
                  </td>
                  <td>
                    {issue.fields[SEVERITY_FIELD] ? (
                      <span className={`severity-badge ${(issue.fields[SEVERITY_FIELD].value || issue.fields[SEVERITY_FIELD].name || '').toLowerCase().replace(/\s+/g, '-')}`}>
                        {getSeverityIcon(issue.fields[SEVERITY_FIELD].value || issue.fields[SEVERITY_FIELD].name)}
                        {formatSeverity(issue.fields[SEVERITY_FIELD].value || issue.fields[SEVERITY_FIELD].name)}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedIssueKey && (
        <div className="drawer-overlay" onClick={closeDrawer}>
          <div className={`drawer ${isDrawerExpanded ? 'expanded' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="drawer-title">
            <div className="drawer-header">
              <div className="drawer-header-content">
                <div className="drawer-breadcrumb">
                  <span className="drawer-breadcrumb-project">{projectKey}</span>
                  <span>/</span>
                  <span>{selectedIssueKey}</span>
                </div>
                {issueDetail && (
                  <h2 id="drawer-title">
                    {getIssueTypeIcon(issueDetail.fields.issuetype?.name)}
                    {issueDetail.fields.summary}
                  </h2>
                )}
              </div>
              <div className="drawer-header-actions">
                <button 
                  className="action-btn" 
                  onClick={() => setIsDrawerExpanded(!isDrawerExpanded)}
                  aria-label={isDrawerExpanded ? "Collapse" : "Expand to full view"}
                >
                  {isDrawerExpanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                </button>
                <button 
                  className="action-btn" 
                  onClick={() => window.open(`/#/view/${selectedIssueKey}`, '_blank')}
                  aria-label="Open in new tab"
                >
                  <ExternalLink size={18} />
                </button>
                <button 
                  className="action-btn" 
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    addToast('Link copied to clipboard', 'success');
                  }}
                  aria-label="Copy link"
                >
                  <Link2 size={18} />
                </button>
                <button className="close-btn" onClick={closeDrawer} aria-label="Close drawer">
                  <X size={20} />
                </button>
              </div>
            </div>
            
            <div className="drawer-body">
              {drawerLoading && (
                <div className="loading" style={{ gridColumn: '1 / -1' }}>
                  <Loader2 size={24} className="spinner" style={{ animation: 'spin 1s linear infinite' }} />
                  <span style={{ marginLeft: '0.5rem' }}>Loading details...</span>
                </div>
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
                      <h3>Description</h3>
                      <div className="description-content">
                        {issueDetail.fields.descriptionHtml ? (
                          <div dangerouslySetInnerHTML={{ __html: issueDetail.fields.descriptionHtml }} />
                        ) : (
                          issueDetail.fields.descriptionText || <i style={{ color: 'var(--text-muted)' }}>No description provided.</i>
                        )}
                      </div>
                    </div>

                    {issueDetail.fields.subtasksMapped?.length > 0 && (
                      <div className="main-content-section">
                        <h3>Subtasks ({issueDetail.fields.subtasksMapped.length})</h3>
                        <div className="subtask-list">
                          {issueDetail.fields.subtasksMapped.map(st => (
                            <div 
                              key={st.key} 
                              className="subtask-item"
                              onClick={() => openDrawer(st.key)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => e.key === 'Enter' && openDrawer(st.key)}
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
                              onClick={() => openDrawer(link.key)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => e.key === 'Enter' && openDrawer(link.key)}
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
                                href={`http://localhost:5000/api/issues/image/proxy?url=${encodeURIComponent(att.content)}`}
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
                      <div className="comment-composer">
                        <textarea 
                          className="comment-box" 
                          placeholder="Add a comment..." 
                          value={newCommentText}
                          onChange={(e) => setNewCommentText(e.target.value)}
                          disabled={isPostingComment}
                          aria-label="Add comment"
                        />
                        <button 
                          className="btn-primary" 
                          onClick={handlePostComment}
                          disabled={!newCommentText.trim() || isPostingComment}
                          aria-label="Post comment"
                        >
                          {isPostingComment ? (
                            <>
                              <Loader2 size={16} className="spinner" />
                              Posting...
                            </>
                          ) : 'Post Comment'}
                        </button>
                      </div>
                      {comments.length === 0 ? (
                        <div style={{ color: 'var(--text-muted)', fontSize: '13px', padding: '16px', textAlign: 'center', background: 'var(--sidebar-bg)', borderRadius: 'var(--radius-md)', marginTop: '16px' }}>
                          No comments yet. Be the first to comment!
                        </div>
                      ) : (
                        <div className="comments-list">
                          {[...comments].reverse().map(comment => (
                            <div key={comment.id} className="comment-item">
                              <div className="comment-header">
                                <span className="avatar">
                                  {getInitials(comment.author?.displayName || 'Unknown')}
                                </span>
                                <span className="comment-author">{comment.author?.displayName || 'Unknown'}</span>
                                <span className="comment-date">{new Date(comment.created).toLocaleString()}</span>
                              </div>
                              <div className="comment-body">
                                {comment.renderedHtml ? (
                                  <div dangerouslySetInnerHTML={{ __html: comment.renderedHtml }} />
                                ) : (
                                  comment.bodyText || <i>Empty comment</i>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="drawer-sidebar">
                    <div className="sidebar-section">
                      <div className="sidebar-label">Status</div>
                      <div className="status-sidebar">
                        <span className={`status-badge ${getStatusClass(issueDetail.fields.status?.name)}`}>
                          {issueDetail.fields.status?.name || 'Unknown'}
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
                            onClick={handleUpdateStatus}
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
                        {issueDetail.fields.assignee ? (
                          <div className="user-info">
                            <span className="avatar small">
                              {getInitials(issueDetail.fields.assignee.displayName)}
                            </span>
                            <span style={{ fontSize: '13px' }}>{issueDetail.fields.assignee.displayName}</span>
                          </div>
                        ) : (
                          <span className="unassigned-text">Unassigned</span>
                        )}
                        <input 
                          type="text" 
                          className="text-input" 
                          placeholder="Change assignee..." 
                          value={assigneeSearch}
                          onChange={(e) => setAssigneeSearch(e.target.value)}
                          aria-label="Search for assignee"
                        />
                        {assigneeSearch.trim() && (
                          <div className="assignee-suggestions-dropdown">
                            {assignableUsers
                              .filter(u => u.displayName.toLowerCase().includes(assigneeSearch.toLowerCase()))
                              .slice(0, 10)
                              .map(u => (
                                <div 
                                  key={u.accountId} 
                                  className="assignee-suggestion-item"
                                  onClick={() => {
                                    setTargetAccountId(u.accountId);
                                    setAssigneeSearch(u.displayName);
                                  }}
                                >
                                  <span className="avatar small">
                                    {getInitials(u.displayName)}
                                  </span>
                                  <span className="user-name">{u.displayName}</span>
                                </div>
                              ))}
                          </div>
                        )}
                        {targetAccountId && (
                          <div className="assignee-actions">
                            <button 
                              className="btn-primary btn-sm"
                              disabled={isAssigning}
                              onClick={handleAssignUser}
                              aria-label="Assign"
                            >
                              {isAssigning ? '...' : 'Assign'}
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
                      <div className="sidebar-label">Priority</div>
                      <div className="sidebar-value">
                        <span className={`priority-badge ${issueDetail.fields.priority?.name?.toLowerCase().replace(/\s+/g, '-') || ''}`}>
                          {getPriorityIcon(issueDetail.fields.priority?.name)}
                          {issueDetail.fields.priority?.name || 'None'}
                        </span>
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
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-header">
              <h2 id="modal-title">Create Issue</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)} aria-label="Close modal">
                <X size={24} />
              </button>
            </div>
            
            <div className="modal-body">
              {createError && (
                <div className="error" role="alert" style={{ marginBottom: '1rem' }}>
                  <AlertCircle size={16} style={{ marginRight: '0.5rem' }} />
                  {createError}
                </div>
              )}
              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Project *</label>
                <select 
                  className="select-input" 
                  style={{ width: '100%' }}
                  value={createData.projectKey}
                  onChange={(e) => setCreateData({ ...createData, projectKey: e.target.value, issueType: '' })}
                  aria-label="Select project"
                >
                  <option value="">Select Project</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.key}>{p.name} ({p.key})</option>
                  ))}
                </select>
              </div>

              {createData.projectKey && (
                <div className="input-group" style={{ marginBottom: '1rem' }}>
                  <label className="input-label">Issue Type *</label>
                  <select 
                    className="select-input" 
                    style={{ width: '100%' }}
                    value={createData.issueType}
                    onChange={(e) => setCreateData({ ...createData, issueType: e.target.value })}
                    aria-label="Select issue type"
                  >
                    <option value="">Select Type</option>
                    {issueTypes.filter(t => !t.subtask).map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Summary *</label>
                <input 
                  type="text" 
                  className="text-input" 
                  style={{ width: '100%' }}
                  placeholder="Short description"
                  value={createData.summary}
                  onChange={(e) => setCreateData({ ...createData, summary: e.target.value })}
                  aria-label="Issue summary"
                />
              </div>

              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Description</label>
                <textarea 
                  className="comment-box" 
                  style={{ width: '100%', minHeight: '100px' }}
                  placeholder="Detailed description..."
                  value={createData.description}
                  onChange={(e) => setCreateData({ ...createData, description: e.target.value })}
                  aria-label="Issue description"
                />
              </div>

              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Priority (Optional)</label>
                <select 
                  className="select-input" 
                  style={{ width: '100%' }}
                  value={createData.priority}
                  onChange={(e) => setCreateData({ ...createData, priority: e.target.value })}
                  aria-label="Select priority"
                >
                  <option value="">Default Priority</option>
                  <option value="1">Highest</option>
                  <option value="2">High</option>
                  <option value="3">Medium</option>
                  <option value="4">Low</option>
                  <option value="5">Lowest</option>
                </select>
              </div>
            </div>
            
            <div className="modal-footer">
              <button 
                className="btn-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </button>
              <button 
                className="btn-primary" 
                onClick={handleCreateSubmit}
                disabled={!createData.projectKey || !createData.summary || !createData.issueType || isCreating}
                aria-label="Create issue"
              >
                {isCreating ? (
                  <>
                    <Loader2 size={16} className="spinner" />
                    Creating...
                  </>
                ) : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="toast-container" aria-live="polite">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast ${toast.type}`} role="alert">
            {toast.type === 'success' && <CheckCircle size={18} />}
            {toast.type === 'error' && <AlertCircle size={18} />}
            {toast.type === 'info' && <Info size={18} />}
            <span>{toast.message}</span>
            <button className="toast-close" onClick={() => removeToast(toast.id)} aria-label="Dismiss">
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
