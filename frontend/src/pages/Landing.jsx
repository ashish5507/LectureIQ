/**
 * LectureIQ — Landing Page
 * Clean, structured, professional SaaS aesthetic.
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Button from '../components/ui/Button';

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
};

const FEATURES = [
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
    title: 'Detailed Notes',
    desc: 'Structured notes with clickable timestamps. Jump to any moment in the lecture instantly.',
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
    title: 'Exam Questions',
    desc: 'Generated from what your professor actually emphasized. Upload past papers for even better predictions.',
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    ),
    title: 'Pop Quiz',
    desc: 'Test yourself before the exam. Track your weak spots. Know exactly what to re-watch.',
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
    title: 'Lecture Chat',
    desc: 'Ask anything about the lecture. Get answers grounded strictly in what was actually said.',
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
    title: 'Gaps Detector',
    desc: 'Upload your notes. We show you what you missed and exactly when the professor explained it.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Upload your lecture',
    desc: 'Video file, audio file, or just a YouTube link. We handle the rest.',
  },
  {
    num: '02',
    title: 'We extract everything',
    desc: 'Transcription, emphasis detection, concept mapping — in under 60 seconds.',
  },
  {
    num: '03',
    title: 'Study with superpowers',
    desc: 'Notes, questions, quiz, and a chat assistant that knows your lecture.',
  },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen relative">
      <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-white to-transparent pointer-events-none z-0" />

      <Navbar />

      <section className="pt-32 md:pt-44 pb-24 px-6 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div {...fadeUp}>
            <span className="label-caps mb-6 inline-block bg-white px-4 py-1.5 rounded-full border border-line shadow-sm">
              Built for top-tier students
            </span>
          </motion.div>

          <motion.h1
            {...fadeUp}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="text-5xl md:text-7xl font-bold tracking-tight text-ink leading-[1.1] mb-6"
          >
            Turn any lecture into
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-forest to-[#2D6A4F]">
              your smartest study tool
            </span>
          </motion.h1>

          <motion.p
            {...fadeUp}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="text-lg md:text-xl text-slate max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Upload a lecture video or paste a YouTube link.
            Get detailed notes, exam questions, a pop quiz,
            and a chat assistant — all in under a minute.
          </motion.p>

          <motion.div
            {...fadeUp}
            transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6"
          >
            <Button variant="primary" size="xl" className="w-full sm:w-auto shadow-md" onClick={() => navigate('/signup')}>
              Upload your first lecture
            </Button>
            <Button
              variant="secondary"
              size="xl"
              className="w-full sm:w-auto bg-white"
              onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
            >
              See how it works
            </Button>
          </motion.div>

          <motion.p
            {...fadeUp}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-sm text-slate font-medium"
          >
            No credit card required · Works with any lecture format
          </motion.p>

          <motion.div
            {...fadeUp}
            transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mt-20 max-w-4xl mx-auto"
          >
            <div className="border border-line rounded-2xl bg-white overflow-hidden shadow-premium">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-line bg-sand">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-[#E5E4DF]" />
                  <div className="w-3 h-3 rounded-full bg-[#E5E4DF]" />
                  <div className="w-3 h-3 rounded-full bg-[#E5E4DF]" />
                </div>
                <div className="flex-1 mx-12 flex justify-center">
                  <div className="h-6 bg-white border border-line rounded w-full max-w-md shadow-sm" />
                </div>
              </div>
              <div className="flex h-[400px]">
                <div className="w-56 border-r border-line p-4 hidden sm:block bg-cream">
                  <div className="h-5 w-24 bg-forest/20 rounded mb-8" />
                  <div className="h-10 w-full bg-forest text-white rounded-lg mb-6 flex items-center justify-center text-sm font-semibold shadow-sm">
                    + New lecture
                  </div>
                  <div className="space-y-2">
                    <div className="h-10 w-full bg-forest/5 rounded-lg border-l-4 border-forest" />
                    <div className="h-10 w-full hover:bg-sand rounded-lg transition-colors" />
                    <div className="h-10 w-full hover:bg-sand rounded-lg transition-colors" />
                  </div>
                </div>
                <div className="flex-1 p-8 bg-white relative">
                  <div className="h-8 w-1/3 bg-line rounded mb-6" />
                  <div className="flex gap-6 mb-8 border-b border-line pb-0">
                    {['Notes', 'Exam Questions', 'Pop Quiz', 'Gaps'].map((tab, i) => (
                      <div
                        key={tab}
                        className={`text-sm font-semibold pb-3 ${i === 0
                            ? 'text-forest border-b-2 border-forest'
                            : 'text-muted'
                          }`}
                      >
                        {tab}
                      </div>
                    ))}
                  </div>
                  <div className="space-y-4">
                    <div className="h-4 w-1/4 bg-forest/10 rounded" />
                    <div className="h-3 w-full bg-sand rounded" />
                    <div className="h-3 w-5/6 bg-sand rounded" />
                    <div className="h-3 w-4/5 bg-sand rounded" />
                    <div className="h-4 w-1/5 bg-forest/10 rounded mt-8" />
                    <div className="h-3 w-full bg-sand rounded" />
                    <div className="h-3 w-3/4 bg-sand rounded" />
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white to-transparent" />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section id="how-it-works" className="py-24 px-6 bg-white border-y border-line">
        <div className="max-w-5xl mx-auto">
          <motion.p {...fadeUp} className="label-caps text-center mb-4">The Workflow</motion.p>
          <motion.h2 {...fadeUp} className="text-3xl md:text-4xl font-bold text-ink text-center tracking-tight mb-16">
            Three steps to complete mastery
          </motion.h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {STEPS.map((step, i) => (
              <motion.div
                key={i}
                {...fadeUp}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="p-8 rounded-2xl bg-cream border border-line"
              >
                <div className="w-12 h-12 bg-white border border-line rounded-xl flex items-center justify-center mb-6 shadow-sm">
                  <span className="text-lg font-bold text-forest">{step.num}</span>
                </div>
                <h3 className="text-xl font-bold text-ink mb-3">{step.title}</h3>
                <p className="text-base text-slate leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="py-24 px-6 bg-cream">
        <div className="max-w-6xl mx-auto">
          <motion.p {...fadeUp} className="label-caps text-center mb-4">Capabilities</motion.p>
          <motion.h2 {...fadeUp} className="text-3xl md:text-4xl font-bold text-ink text-center tracking-tight mb-16">
            Everything you need for finals week
          </motion.h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            {FEATURES.slice(0, 3).map((f, i) => (
              <motion.div
                key={i}
                {...fadeUp}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="bg-white border border-line rounded-2xl p-8 shadow-premium-hover transition-all duration-300"
              >
                <div className="w-12 h-12 bg-forest/5 border border-forest/10 rounded-xl flex items-center justify-center mb-6 text-forest">
                  {f.icon}
                </div>
                <h3 className="text-lg font-bold text-ink mb-3">{f.title}</h3>
                <p className="text-base text-slate leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-[850px] mx-auto">
            {FEATURES.slice(3).map((f, i) => (
              <motion.div
                key={i + 3}
                {...fadeUp}
                transition={{ duration: 0.5, delay: 0.3 + i * 0.1 }}
                className="bg-white border border-line rounded-2xl p-8 shadow-premium-hover transition-all duration-300"
              >
                <div className="w-12 h-12 bg-forest/5 border border-forest/10 rounded-xl flex items-center justify-center mb-6 text-forest">
                  {f.icon}
                </div>
                <h3 className="text-lg font-bold text-ink mb-3">{f.title}</h3>
                <p className="text-base text-slate leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 px-6 bg-gradient-to-b from-forest to-forest-dark border-t border-line">
        <div className="max-w-2xl mx-auto text-center relative z-10">
          <motion.h2
            {...fadeUp}
            className="text-4xl md:text-5xl font-bold text-white tracking-tight mb-6"
          >
            Ready to upgrade your notes?
          </motion.h2>
          <motion.p
            {...fadeUp}
            transition={{ delay: 0.1 }}
            className="text-forest-light text-lg mb-10 opacity-90"
          >
            Stop rewinding lectures. Get exact timestamps, custom quizzes, and comprehensive study guides in seconds.
          </motion.p>
          <motion.div {...fadeUp} transition={{ delay: 0.2 }}>
            <Button variant="white" size="xl" className="shadow-lg text-forest" onClick={() => navigate('/signup')}>
              Start studying smarter
            </Button>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}