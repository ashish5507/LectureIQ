/**
 * LectureIQ — SSE Hook
 * Connects to the Server-Sent Events endpoint for real-time
 * progress updates during lecture processing.
 */

import { useEffect, useCallback, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';

/**
 * Connect to SSE endpoint for a lecture's processing progress.
 * @param {string} lectureId - UUID of the lecture being processed
 * @param {object} options - Callbacks for progress events
 * @returns {{ steps, isConnected, isComplete, error }}
 */
export function useSSE(lectureId, { onComplete, onError } = {}) {
  const [steps, setSteps] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState(null);
  const eventSourceRef = useRef(null);

  const connect = useCallback(async () => {
    if (!lectureId || !supabase) return;

    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;

    if (!token) {
      setError('Not authenticated');
      return;
    }

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const url = `/api/lectures/${lectureId}/progress`;

    try {
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'text/event-stream',
        },
      });

      if (!response.ok) {
        throw new Error(`SSE connection failed (${response.status})`);
      }

      setIsConnected(true);
      setError(null);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const readStream = async () => {
        try {
          while (true) {
            const { done, value } = await reader.read();

            if (done) {
              setIsConnected(false);
              break;
            }

            buffer += decoder.decode(value, { stream: true });

            const lines = buffer.split('\n\n');
            buffer = lines.pop() || '';

            for (const eventBlock of lines) {
              const dataLine = eventBlock
                .split('\n')
                .find((line) => line.startsWith('data: '));

              if (dataLine) {
                try {
                  const data = JSON.parse(dataLine.slice(6));

                  setSteps((prev) => {
                    const existing = prev.findIndex((s) => s.step === data.step);
                    if (existing >= 0) {
                      const updated = [...prev];
                      updated[existing] = data;
                      return updated;
                    }
                    return [...prev, data];
                  });

                  if (data.status === 'ready') {
                    setIsComplete(true);
                    setIsConnected(false);
                    onComplete?.(data);
                    reader.cancel();
                    return;
                  }

                  if (data.status === 'error') {
                    setError(data.message);
                    setIsConnected(false);
                    onError?.(data);
                    reader.cancel();
                    return;
                  }
                } catch {
                }
              }
            }
          }
        } catch (err) {
          if (err.name !== 'AbortError') {
            setError(err.message);
            setIsConnected(false);
          }
        }
      };

      readStream();
    } catch (err) {
      setError(err.message);
      setIsConnected(false);
    }
  }, [lectureId, onComplete, onError]);

  useEffect(() => {
    if (lectureId) {
      connect();
    }

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, [lectureId, connect]);

  return { steps, isConnected, isComplete, error };
}
