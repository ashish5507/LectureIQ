/**
 * LectureIQ — Button Component
 * Reusable button with multiple variants, sizes, and loading state.
 */

import React from 'react';
import { motion } from 'framer-motion';

const variants = {
  primary:
    'bg-forest text-white hover:bg-forest-dark disabled:opacity-50',
  secondary:
    'bg-white text-ink border border-line hover:bg-sand disabled:opacity-50',
  ghost:
    'bg-transparent text-slate hover:bg-sand hover:text-ink disabled:opacity-50',
  danger:
    'bg-white text-red border border-line hover:bg-red/5 disabled:opacity-50',
  accent_outline:
    'bg-transparent text-forest border border-forest hover:bg-forest hover:text-white disabled:opacity-50',
  white:
    'bg-white text-forest hover:bg-sand disabled:opacity-50',
};

const sizes = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
  xl: 'px-8 py-4 text-lg',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon: Icon,
  iconPosition = 'left',
  className = '',
  onClick,
  type = 'button',
  ...props
}) {
  return (
    <motion.button
      whileTap={{ scale: disabled || loading ? 1 : 0.98 }}
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center gap-2
        font-medium rounded-md
        transition-all duration-200 ease-out
        cursor-pointer
        disabled:cursor-not-allowed
        ${variants[variant] || variants.primary}
        ${sizes[size] || sizes.md}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      {loading && (
        <svg
          className="animate-spin h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      {!loading && Icon && iconPosition === 'left' && <Icon size={16} />}
      {children}
      {!loading && Icon && iconPosition === 'right' && <Icon size={16} />}
    </motion.button>
  );
}
