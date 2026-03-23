import React, { useRef } from 'react';
import { 
  X, Link2, ExternalLink, Pencil, Save, XCircle, Loader2
} from 'lucide-react';
import IssueDetailPanel from './IssueDetailPanel';
import { getIssueTypeIcon } from '../utils/issueHelpers.jsx';
import { useFocusTrap } from '../hooks/useFocusTrap.js';

export default React.memo(function IssueDrawer({
  issueKey,
  isExpanded,
  onClose,
  onExpand,
  addToast,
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
  const drawerRef = useRef(null);
  useFocusTrap(drawerRef, isExpanded);

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    addToast('Link copied to clipboard', 'success');
  };

  return (
    <div className="drawer-overlay" ref={drawerRef} onClick={onClose}>
      <div className={`drawer ${isExpanded ? 'expanded' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div className="drawer-header">
          <div className="drawer-header-content">
            <div className="drawer-breadcrumb">
              <span>{issueKey?.split('-')[0]}</span>
              <span>/</span>
              <span>{issueKey}</span>
            </div>
            {issueDetail && (
              <h2 id="drawer-title">
                {getIssueTypeIcon(issueDetail.fields.issuetype?.name)}
                {isEditingSummary ? (
                  <div className="summary-edit-container">
                    <input
                      type="text"
                      className="summary-edit-input"
                      value={editingSummaryText}
                      onChange={(e) => setEditingSummaryText(e.target.value)}
                      disabled={isUpdatingSummary}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEditSummary();
                        if (e.key === 'Escape') cancelEditSummary();
                      }}
                    />
                    <div className="summary-edit-actions">
                      <button
                        className="btn-icon-success"
                        onClick={saveEditSummary}
                        disabled={isUpdatingSummary || !editingSummaryText.trim()}
                        aria-label="Save summary"
                      >
                        {isUpdatingSummary ? <Loader2 size={14} className="spinner" /> : <Save size={14} />}
                      </button>
                      <button
                        className="btn-icon-danger"
                        onClick={cancelEditSummary}
                        disabled={isUpdatingSummary}
                        aria-label="Cancel"
                      >
                        <XCircle size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <span className="summary-editable">
                    {issueDetail.fields.summary}
                    <button
                      className="edit-btn"
                      onClick={startEditSummary}
                      aria-label="Edit summary"
                    >
                      <Pencil size={14} />
                    </button>
                  </span>
                )}
              </h2>
            )}
          </div>
          <div className="drawer-header-actions">
            <button 
              className="action-btn" 
              onClick={() => onExpand(!isExpanded)}
              aria-label={isExpanded ? "Collapse" : "Expand to full view"}
            >
              {isExpanded ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
                </svg>
              )}
            </button>
            <button 
              className="action-btn" 
              onClick={() => window.open(`/#/view/${issueKey}`, '_blank')}
              aria-label="Open in new tab"
            >
              <ExternalLink size={18} />
            </button>
            <button 
              className="action-btn" 
              onClick={copyLink}
              aria-label="Copy link"
            >
              <Link2 size={18} />
            </button>
            <button className="close-btn" onClick={onClose} aria-label="Close drawer">
              <X size={20} />
            </button>
          </div>
        </div>
        
        <div className="drawer-body">
          <IssueDetailPanel
            mode="drawer"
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
            onSubtaskClick={onSubtaskClick}
            currentUser={currentUser}
            editingCommentId={editingCommentId}
            editingCommentText={editingCommentText}
            setEditingCommentText={setEditingCommentText}
            isEditingComment={isEditingComment}
            startEditComment={startEditComment}
            cancelEditComment={cancelEditComment}
            saveEditComment={saveEditComment}
            isEditingSummary={isEditingSummary}
            editingSummaryText={editingSummaryText}
            setEditingSummaryText={setEditingSummaryText}
            isUpdatingSummary={isUpdatingSummary}
            startEditSummary={startEditSummary}
            cancelEditSummary={cancelEditSummary}
            saveEditSummary={saveEditSummary}
            isEditingDescription={isEditingDescription}
            editingDescriptionText={editingDescriptionText}
            setEditingDescriptionText={setEditingDescriptionText}
            isUpdatingDescription={isUpdatingDescription}
            startEditDescription={startEditDescription}
            cancelEditDescription={cancelEditDescription}
            saveEditDescription={saveEditDescription}
          />
        </div>
      </div>
    </div>
  );
});
