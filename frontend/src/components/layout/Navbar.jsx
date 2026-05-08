/**
 * LectureIQ — Navbar Component
 * Clean top navigation for public pages (landing, login, signup).
 * Sticky on scroll with subtle border-bottom appearing.
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../ui/Button';

export default function Navbar() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className={`
        fixed top-0 left-0 right-0 z-40
        bg-cream/95 backdrop-blur-sm
        transition-all duration-200
        ${scrolled ? 'border-b border-line shadow-sm' : 'border-b border-transparent'}
      `}
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 no-underline">
          <span className="text-xl font-semibold text-forest tracking-tight">
            LectureIQ
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          <button
            onClick={() => scrollToSection('features')}
            className="text-sm text-slate hover:text-ink transition-colors bg-transparent border-none cursor-pointer font-medium"
          >
            Features
          </button>
          <button
            onClick={() => scrollToSection('how-it-works')}
            className="text-sm text-slate hover:text-ink transition-colors bg-transparent border-none cursor-pointer font-medium"
          >
            How it works
          </button>
          <Link
            to="/login"
            className="text-sm text-slate hover:text-ink transition-colors font-medium"
          >
            Sign in
          </Link>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/signup')}
          >
            Get started free
          </Button>
        </div>

        <div className="md:hidden flex items-center">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="text-forest hover:text-forest-dark focus:outline-none bg-transparent border-none"
          >
            <svg className="w-6 h-6" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
              {mobileMenuOpen ? (
                <path d="M6 18L18 6M6 6l12 12"></path>
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16"></path>
              )}
            </svg>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="md:hidden border-b border-line bg-cream px-6 py-4 flex flex-col gap-4 shadow-lg"
        >
          <button
            onClick={() => scrollToSection('features')}
            className="text-left text-sm text-slate hover:text-ink font-medium bg-transparent border-none"
          >
            Features
          </button>
          <button
            onClick={() => scrollToSection('how-it-works')}
            className="text-left text-sm text-slate hover:text-ink font-medium bg-transparent border-none"
          >
            How it works
          </button>
          <Link
            to="/login"
            onClick={() => setMobileMenuOpen(false)}
            className="text-sm text-slate hover:text-ink font-medium"
          >
            Sign in
          </Link>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setMobileMenuOpen(false);
              navigate('/signup');
            }}
            fullWidth
          >
            Get started free
          </Button>
        </motion.div>
      )}
    </motion.nav>
  );
}
