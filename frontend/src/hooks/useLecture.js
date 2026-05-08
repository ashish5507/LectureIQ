/**
 * LectureIQ — Lecture Hook
 * React Query hooks for lecture CRUD operations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { lecturesAPI } from '../lib/api';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';

/**
 * Fetch all lectures for the current user.
 */
export function useLectures() {
  return useQuery({
    queryKey: ['lectures'],
    queryFn: lecturesAPI.list,
    staleTime: 10000,
  });
}

/**
 * Fetch a single lecture by ID with all its outputs.
 */
export function useLecture(id) {
  return useQuery({
    queryKey: ['lecture', id],
    queryFn: () => lecturesAPI.get(id),
    enabled: !!id,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data?.status === 'processing') return 3000;
      return false;
    },
  });
}

/**
 * Create a lecture from a URL.
 */
export function useCreateLectureFromURL() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: lecturesAPI.createFromURL,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lectures'] });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to create lecture');
    },
  });
}

/**
 * Create a lecture from an uploaded file.
 */
export function useCreateLectureFromFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: lecturesAPI.createFromFile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lectures'] });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to upload lecture');
    },
  });
}

/**
 * Delete a lecture.
 */
export function useDeleteLecture() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: lecturesAPI.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lectures'] });
      useStore.getState().setCurrentLectureId(null);
      toast.success('Lecture deleted');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to delete lecture');
    },
  });
}

/**
 * Update lecture title.
 */
export function useUpdateLectureTitle() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, title }) => lecturesAPI.updateTitle(id, title),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['lecture', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['lectures'] });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update title');
    },
  });
}

/**
 * Download lecture as PDF.
 */
export function useDownloadPDF() {
  return useMutation({
    mutationFn: async ({ id, title }) => {
      const blob = await lecturesAPI.downloadPDF(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title || 'lecture'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    onSuccess: () => {
      toast.success('PDF downloaded');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to download PDF');
    },
  });
}