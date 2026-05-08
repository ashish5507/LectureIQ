/**
 * LectureIQ — Zustand Store
 * Global state management for auth, current lecture, and UI state.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,

      setUser: (user, accessToken) =>
        set({
          user,
          accessToken,
          isAuthenticated: !!user,
        }),

      clearUser: () =>
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
        }),

      currentLectureId: null,
      setCurrentLectureId: (id) => set({ currentLectureId: id }),

      sidebarOpen: true,
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

      searchQuery: '',
      setSearchQuery: (query) => set({ searchQuery: query }),

      processingLectureId: null,
      processingSteps: [],

      setProcessingLecture: (id) =>
        set({ processingLectureId: id, processingSteps: [] }),

      addProcessingStep: (step) =>
        set((state) => ({
          processingSteps: [
            ...state.processingSteps.filter((s) => s.step !== step.step),
            step,
          ],
        })),

      clearProcessing: () =>
        set({ processingLectureId: null, processingSteps: [] }),
    }),
    {
      name: 'lectureiq-store',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export default useStore;
