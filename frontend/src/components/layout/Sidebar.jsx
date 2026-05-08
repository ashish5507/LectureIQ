import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../ui/Button';
import { SkeletonList } from '../ui/EmptyState';
import useStore from '../../store/useStore';

export default function Sidebar({ lectures = [], isLoading = false, onSelectLecture }) {
  const navigate = useNavigate();
  const { user, currentLectureId, searchQuery, setSearchQuery } = useStore();

  const filteredLectures = useMemo(() => {
    if (!searchQuery) return lectures;
    const q = searchQuery.toLowerCase();
    return lectures.filter((l) =>
      l.title.toLowerCase().includes(q)
    );
  }, [lectures, searchQuery]);

  const formatDate = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch { return ''; }
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '';
    const m = Math.floor(seconds / 60);
    return `${m}min`;
  };

  const getStatusIcon = (status) => {
    if (status === 'processing') {
      return (
        <span className="flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-amber opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-amber"></span>
        </span>
      );
    }
    if (status === 'error') {
      return <span className="inline-flex rounded-full h-2 w-2 bg-red shadow-sm"></span>;
    }
    return null;
  };

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[260px] bg-white border-r border-line flex flex-col z-30 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
      <div className="px-6 py-5 border-b border-line flex items-center bg-cream/30">
        <span className="text-xl font-bold text-forest tracking-tight cursor-pointer hover:opacity-80 transition-opacity" onClick={() => navigate('/')}>
          LectureIQ
        </span>
      </div>

      <div className="px-4 py-5">
        <Button
          variant="primary"
          fullWidth
          size="md"
          className="shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5"
          onClick={() => navigate('/upload')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New lecture
        </Button>
      </div>

      <div className="px-4 pb-4 border-b border-line/50">
        <div className="relative group">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-forest transition-colors" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search lectures..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-sand border border-transparent rounded-lg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-forest/20 focus:bg-white focus:border-forest/40 transition-all shadow-inner"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        {isLoading ? (
          <SkeletonList count={4} />
        ) : filteredLectures.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-slate">
              {searchQuery ? 'No lectures match your search' : 'No lectures yet'}
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {filteredLectures.map((lecture) => {
              const isActive = currentLectureId === lecture.id;

              return (
                <button
                  key={lecture.id}
                  onClick={() => onSelectLecture(lecture.id)}
                  className={`
                  w-full text-left px-4 py-3 rounded-xl
                  transition-all duration-200 ease-out
                  cursor-pointer border border-transparent
                  group relative overflow-hidden
                  ${isActive
                      ? 'bg-gradient-to-r from-forest to-forest-dark text-white shadow-md transform scale-[1.02] border-forest-dark/20'
                      : 'bg-white hover:bg-sand text-ink hover:border-line hover:shadow-sm'
                    }
                `}
                >
                  {isActive && (
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-white/30" />
                  )}

                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0 z-10">
                      <p className={`text-sm font-bold truncate ${isActive ? 'text-white' : 'text-ink group-hover:text-forest transition-colors'}`}>
                        {lecture.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[11px] font-medium ${isActive ? 'text-white/80' : 'text-slate'}`}>
                          {formatDate(lecture.created_at)}
                        </span>
                        {lecture.duration_seconds > 0 && (
                          <>
                            <span className={`text-[10px] ${isActive ? 'text-white/40' : 'text-line'}`}>•</span>
                            <span className={`text-[11px] font-medium ${isActive ? 'text-white/80' : 'text-slate'}`}>
                              {formatDuration(lecture.duration_seconds)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="mt-1.5 relative shrink-0 z-10">
                      {getStatusIcon(lecture.status)}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="p-4 border-t border-line bg-cream/50">
        <button
          onClick={() => navigate('/settings')}
          className="w-full flex items-center gap-3 bg-white hover:bg-sand p-2.5 border border-line rounded-2xl shadow-sm transition-colors group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-full bg-forest/10 flex items-center justify-center text-forest text-sm font-bold shrink-0">
            {user?.full_name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0 text-left">
            <p className="text-sm font-semibold text-ink truncate group-hover:text-forest transition-colors">
              {user?.full_name || 'My Account'}
            </p>
            <p className="text-xs text-slate truncate">
              Settings & Profile
            </p>
          </div>
          <div className="text-slate group-hover:text-forest transition-colors pr-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>
          </div>
        </button>
      </div>
    </aside>
  );
}