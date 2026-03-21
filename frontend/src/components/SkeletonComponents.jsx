import React from 'react';

export function SkeletonTitle({ width = '60%' }) {
  return <div className="skeleton skeleton-title" style={{ width }} />;
}

export function SkeletonText({ lines = 3, lastLineWidth = '60%' }) {
  return (
    <>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="skeleton skeleton-line"
          style={{ width: i === lines - 1 ? lastLineWidth : '100%' }}
        />
      ))}
    </>
  );
}

export function SkeletonAvatar({ size = 32 }) {
  return (
    <div
      className="skeleton skeleton-avatar"
      style={{ width: size, height: size }}
    />
  );
}

export function SkeletonChip({ width = 80 }) {
  return (
    <div
      className="skeleton skeleton-chip"
      style={{ width }}
    />
  );
}

export function SkeletonSidebarItem() {
  return (
    <div className="skeleton-sidebar-item">
      <div className="skeleton" style={{ height: 14, width: '30%', marginBottom: 4 }} />
      <div className="skeleton" style={{ height: 20, width: '50%' }} />
    </div>
  );
}
