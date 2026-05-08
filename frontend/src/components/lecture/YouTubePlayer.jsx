import React, { useRef, useImperativeHandle, forwardRef } from 'react';

const YouTubePlayer = forwardRef(function YouTubePlayer({ url }, ref) {
    const iframeRef = useRef(null);

    useImperativeHandle(ref, () => ({
        seekTo: (seconds) => {
            if (iframeRef.current?.contentWindow) {
                iframeRef.current.contentWindow.postMessage(JSON.stringify({
                    event: 'command',
                    func: 'seekTo',
                    args: [seconds, true]
                }), '*');
                iframeRef.current.contentWindow.postMessage(JSON.stringify({
                    event: 'command',
                    func: 'playVideo',
                    args: []
                }), '*');
            }
        }
    }));

    const match = url?.match(/(?:youtu\.be\/|youtube\.com\/(?:.*v=|.*\/|.*shorts\/))([^&?]*)/);
    const videoId = match ? match[1] : '';

    if (!videoId) return null;

    return (
        <div className="mb-10 p-2 rounded-3xl glass-panel shadow-premium">
            <div className="aspect-video w-full rounded-2xl overflow-hidden border border-line bg-sand">
                <iframe
                    ref={iframeRef}
                    src={`https://www.youtube.com/embed/${videoId}?enablejsapi=1`}
                    className="w-full h-full border-none"
                    allowFullScreen
                    title="YouTube Video Player"
                />
            </div>
        </div>
    );
});

export default YouTubePlayer;