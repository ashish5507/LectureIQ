/**
 * LectureIQ — Tabs Component
 * Horizontal tab bar with animated active indicator.
 */

import React from 'react';
import { motion } from 'framer-motion';

export default function Tabs({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div
      className={`
        flex items-center gap-0
        border-b border-line
        overflow-x-auto
        ${className}
      `}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`
            relative px-4 py-3
            text-sm font-medium
            whitespace-nowrap
            transition-colors duration-200
            cursor-pointer
            ${
              activeTab === tab.id
                ? 'text-forest'
                : 'text-slate hover:text-ink'
            }
          `}
        >
          <span className="flex items-center gap-2">
            {tab.icon && <tab.icon size={16} />}
            {tab.label}
            {tab.badge !== undefined && (
              <span
                className={`
                  text-xs px-1.5 py-0.5 rounded-full font-medium
                  ${
                    activeTab === tab.id
                      ? 'bg-forest/10 text-forest'
                      : 'bg-sand text-slate'
                  }
                `}
              >
                {tab.badge}
              </span>
            )}
          </span>
          {activeTab === tab.id && (
            <motion.div
              layoutId="activeTab"
              className="absolute bottom-0 left-0 right-0 h-[2px] bg-forest"
              transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
            />
          )}
        </button>
      ))}
    </div>
  );
}
