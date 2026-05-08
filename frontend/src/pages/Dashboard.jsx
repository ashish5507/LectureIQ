import React, { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Sidebar from '../components/layout/Sidebar';
import { SkeletonContent } from '../components/ui/EmptyState';
import { useLectures } from '../hooks/useLecture';
import { useAuth } from '../hooks/useAuth';
import useStore from '../store/useStore';
import LectureView from './LectureView';
import Button from '../components/ui/Button';

export default function Dashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { currentLectureId, setCurrentLectureId, user } = useStore();

  const { data: lectures = [], isLoading: isLoadingLectures } = useLectures();

  const handleSelectLecture = useCallback((id) => {
    setCurrentLectureId(id);
  }, [setCurrentLectureId]);

  return (
    <div className="min-h-screen bg-cream flex overflow-hidden">
      <Sidebar lectures={lectures} isLoading={isLoadingLectures} onSelectLecture={handleSelectLecture} />

      <main className="flex-1 ml-[260px] flex flex-col h-screen relative bg-pattern-plus">

        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0 mix-blend-multiply">
          <div className="ambient-orb-forest absolute -top-[10%] -left-[10%] w-[60vw] h-[60vw] rounded-full bg-forest/5 blur-[120px]" />
          <div className="ambient-orb-sky absolute top-[30%] -right-[20%] w-[50vw] h-[50vw] rounded-full bg-sky/5 blur-[100px]" />
          <div className="ambient-orb-coral absolute -bottom-[20%] left-[20%] w-[40vw] h-[40vw] rounded-full bg-coral/5 blur-[120px]" />
        </div>

        <div className="sticky top-0 z-20 glass-panel border-b border-line shrink-0">
          <div className="flex items-center justify-between px-8 h-16 max-w-6xl mx-auto w-full">
            <h1 className="text-sm font-semibold tracking-wide text-forest uppercase">
              {currentLectureId ? 'Workspace' : 'Dashboard'}
            </h1>
            <div className="flex items-center gap-4">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-forest to-sky flex items-center justify-center text-white text-sm font-bold shadow-sm">
                {user?.full_name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <button onClick={logout} className="text-sm text-slate hover:text-red transition-colors bg-transparent border-none cursor-pointer font-medium">
                Log out
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-10 py-10 relative z-10">
          <div className="max-w-5xl mx-auto h-full">
            {currentLectureId ? (
              <LectureView lectureId={currentLectureId} />
            ) : lectures.length === 0 && !isLoadingLectures ? (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="h-full flex items-center justify-center">
                <div className="glass-panel rounded-3xl p-12 max-w-lg text-center shadow-premium relative overflow-hidden group border-line">
                  <div className="w-24 h-24 bg-gradient-to-br from-sky-light to-white border border-sky/20 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-sm">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--color-sky)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><path d="M12 18v-6" /><path d="M9 15l3-3 3 3" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-ink mb-4">Your workspace is empty</h3>
                  <p className="text-base text-slate mb-10 leading-relaxed">
                    Upload your first lecture video, audio file, or paste a YouTube link to instantly generate study materials.
                  </p>
                  <Button onClick={() => navigate('/upload')} variant="primary" size="lg" className="shadow-lg py-4 px-8 bg-forest hover:bg-forest-dark text-white rounded-xl">
                    Upload your first lecture
                  </Button>
                </div>
              </motion.div>
            ) : isLoadingLectures ? (
              <div className="glass-panel p-8 rounded-3xl shadow-sm"><SkeletonContent /></div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center py-20 text-center">
                <div className="w-16 h-16 glass-panel border-line rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-slate)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line>
                  </svg>
                </div>
                <p className="text-xl font-bold text-ink">Select a lecture</p>
                <p className="text-base text-slate mt-2">Choose a lecture from the sidebar to view your notes.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}