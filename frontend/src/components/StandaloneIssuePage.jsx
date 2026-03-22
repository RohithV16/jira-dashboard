import { useState, useEffect } from 'react';
import { useIssueDrawer } from '../hooks/useIssueDrawer';
import IssueDetailPanel from './IssueDetailPanel';
import { useToasts } from '../hooks/useToasts';
import {
  X, Loader2, AlertCircle, Link2, Calendar, Package,
  PlusCircle, ArrowLeft
} from 'lucide-react';

export default function StandaloneIssuePage() {
  const [issueKey, setIssueKey] = useState(null);
  const { toasts, addToast, removeToast } = useToasts();
  const {
    issueDetail,
    comments,
    transitions,
    assignableUsers,
    drawerLoading,
    drawerError,
    newCommentText,
    setNewCommentText,
    isPostingComment,
    targetTransitionId,
    setTargetTransitionId,
    isTransitioning,
    assigneeSearch,
    setAssigneeSearch,
    targetAccountId,
    setTargetAccountId,
    isAssigning,
    projectVersions,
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
    currentUser,
    editingCommentId,
    editingCommentText,
    setEditingCommentText,
    isEditingComment,
    startEditComment,
    cancelEditComment,
    saveEditComment
  } = useIssueDrawer(issueKey, addToast);

  useEffect(() => {
    const loadFromHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/view/')) {
        const key = hash.replace('#/view/', '');
        if (key && key !== issueKey) {
          setIssueKey(key);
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

  if (drawerLoading) {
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
            <span style={{ marginLeft: '12px', fontSize: '16px', color: '#666' }}>Loading issue...</span>
          </div>
        </div>
      </div>
    );
  }

  if (drawerError || !issueDetail) {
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
            <h2 style={{ margin: 0, color: 'var(--text-main)' }}>{drawerError || 'Issue not found'}</h2>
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
          <IssueDetailPanel
            mode="standalone"
            issueDetail={issueDetail}
            comments={comments}
            transitions={transitions}
            assignableUsers={assignableUsers}
            projectVersions={projectVersions}
            drawerLoading={drawerLoading}
            drawerError={drawerError}
            newCommentText={newCommentText}
            setNewCommentText={setNewCommentText}
            isPostingComment={isPostingComment}
            targetTransitionId={targetTransitionId}
            setTargetTransitionId={setTargetTransitionId}
            isTransitioning={isTransitioning}
            assigneeSearch={assigneeSearch}
            setAssigneeSearch={setAssigneeSearch}
            targetAccountId={targetAccountId}
            setTargetAccountId={setTargetAccountId}
            isAssigning={isAssigning}
            isUpdatingVersions={isUpdatingVersions}
            newLabelText={newLabelText}
            setNewLabelText={setNewLabelText}
            labelSuggestions={labelSuggestions}
            showLabelSuggestions={showLabelSuggestions}
            setShowLabelSuggestions={setShowLabelSuggestions}
            isUpdatingLabels={isUpdatingLabels}
            isUploading={isUploading}
            uploadMessage={uploadMessage}
            handlePostComment={handlePostComment}
            handleAssignUser={handleAssignUser}
            handleFileUpload={handleFileUpload}
            handleUpdateVersion={handleUpdateVersion}
            handleAddLabel={handleAddLabel}
            handleRemoveLabel={handleRemoveLabel}
            handleUpdateStatus={handleUpdateStatus}
            currentUser={currentUser}
            editingCommentId={editingCommentId}
            editingCommentText={editingCommentText}
            setEditingCommentText={setEditingCommentText}
            isEditingComment={isEditingComment}
            startEditComment={startEditComment}
            cancelEditComment={cancelEditComment}
            saveEditComment={saveEditComment}
          />
        </div>
      </div>
    </div>
  );
}
