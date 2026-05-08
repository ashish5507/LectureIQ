/**
 * LectureIQ — EmptyState Component
 * Placeholder shown when a section has no content yet.
 * Includes an icon/illustration, heading, description, and action button.
 */

import React from 'react';
import Button from './Button';

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-6 text-center ${className}`}>
      {icon && (
        <div className="mb-6 text-muted">
          {icon}
        </div>
      )}
      <h3 className="text-xl font-medium text-ink mb-2">
        {title}
      </h3>
      {description && (
        <p className="text-base text-slate max-w-md mx-auto mb-6 leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="primary" size="md">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

/**
 * Skeleton loader for list items.
 */
export function SkeletonList({ count = 3 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-transparent">
          <div className="skeleton w-10 h-10 rounded-lg" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-3/4 rounded" />
            <div className="skeleton h-3 w-1/2 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton loader for content blocks.
 */
export function SkeletonContent() {
  return (
    <div className="space-y-4 py-4">
      <div className="skeleton h-6 w-2/3 rounded" />
      <div className="skeleton h-4 w-full rounded" />
      <div className="skeleton h-4 w-5/6 rounded" />
      <div className="skeleton h-4 w-4/5 rounded" />
      <div className="space-y-2 mt-6">
        <div className="skeleton h-5 w-1/2 rounded" />
        <div className="skeleton h-4 w-full rounded" />
        <div className="skeleton h-4 w-3/4 rounded" />
      </div>
    </div>
  );
}
