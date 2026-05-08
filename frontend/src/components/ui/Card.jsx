/**
 * LectureIQ — Card Component
 * Clean card container with optional header and padding variants.
 */

import React from 'react';

export default function Card({
  children,
  className = '',
  padding = 'md',
  hover = false,
  active = false,
  onClick,
  ...props
}) {
  const paddings = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <div
      onClick={onClick}
      className={`
        bg-white border border-line rounded-xl
        ${paddings[padding] || paddings.md}
        ${hover ? 'hover:border-forest/30 transition-colors duration-200 cursor-pointer' : ''}
        ${active ? 'border-forest bg-forest/5' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
}

/**
 * Card Header — optional title row with action slot.
 */
export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex items-start justify-between mb-4 ${className}`}>
      <div>
        <h3 className="text-xl font-medium text-ink">{title}</h3>
        {subtitle && (
          <p className="text-sm text-slate mt-1">{subtitle}</p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
