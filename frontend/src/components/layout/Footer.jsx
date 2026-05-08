/**
 * LectureIQ — Footer Component
 * Clean, minimal footer for the landing page.
 */

import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-line relative z-10">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="flex flex-col md:flex-row items-start justify-between gap-8">
          <div>
            <span className="text-xl font-bold text-forest tracking-tight">
              LectureIQ
            </span>
            <p className="text-sm text-slate mt-2">
              Study smarter, not harder
            </p>
          </div>

          <div className="flex gap-8">
            <button
              onClick={() => {
                const el = document.getElementById('features');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="text-sm text-slate hover:text-forest transition-colors bg-transparent border-none cursor-pointer font-medium"
            >
              Features
            </button>
            <Link to="/privacy" className="text-sm text-slate hover:text-forest transition-colors font-medium">
              Privacy
            </Link>
            <Link to="/terms" className="text-sm text-slate hover:text-forest transition-colors font-medium">
              Terms
            </Link>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-line flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted">
            © {new Date().getFullYear()} LectureIQ
          </p>
          <p className="text-sm text-muted">
            Created by <a href="https://github.com/ashish5507" target="_blank" rel="noopener noreferrer" className="text-forest hover:text-forest-dark font-medium transition-colors">ashish5507</a>
          </p>
        </div>
      </div>
    </footer>
  );
}