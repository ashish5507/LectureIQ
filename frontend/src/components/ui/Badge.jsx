/**
 * LectureIQ — Badge Component
 * Small label for status, difficulty, or metadata display.
 */

import React from 'react';

const colorMap = {
  default: 'bg-sand text-slate',
  green: 'bg-forest-light/10 text-forest-light',
  yellow: 'bg-amber/10 text-amber',
  red: 'bg-red/10 text-red',
  accent: 'bg-forest/10 text-forest',
};

const sizeMap = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
  lg: 'px-3 py-1.5 text-base',
};

export default function Badge({
  children,
  color = 'default',
  size = 'md',
  className = '',
}) {
  return (
    <span
      className={`
        inline-flex items-center gap-1
        font-medium rounded
        whitespace-nowrap
        ${colorMap[color] || colorMap.default}
        ${sizeMap[size] || sizeMap.md}
        ${className}
      `}
    >
      {children}
    </span>
  );
}
