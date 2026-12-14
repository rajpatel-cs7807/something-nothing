import { useCallback, useEffect, useRef, useState } from 'react';

export type RecorderStatus =
    | 'idle'
    | 'requesting'
    | 'recording'
    | 'paused'
    | 'recorded'
    | 'denied'
    | 'unsupported'
    | 'error';

export interface Recording {
    blob: Blob;
    /** Object URL for the preview player. Revoked automatically on reset and unmount. */
    url: string;
    /** As the browser reports it, e.g. `audio/webm;codecs=opus`. */
    type: string;
    seconds: number;
}

/** Formats the browser can record, best first: Opus in WebM or Ogg, then AAC in MP4 (Safari). */
const PREFERRED_TYPES = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
];

function pickType(): string | undefined {
    if (typeof MediaRecorder.isTypeSupported !== 'function') return undefined;
    return PREFERRED_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

const isPermissionError = (error: unknown) =>
    error instanceof DOMException &&
    (error.name === 'NotAllowedError' || error.name === 'SecurityError');

interface Session {
    recorder: MediaRecorder;
    stream: MediaStream;
    startedAt: number;
    /** Time spent paused so far, and when the current pause began (0 if not paused). */
    pausedMs: number;
    pausedAt: number;
    timer: number;
    audio: AudioContext | null;
    /** Set by cancel: throw the audio away instead of offering a preview. */
    discard: boolean;
}

/** Seconds actually recorded, not counting pauses. */
const recordedSeconds = (s: Session, now: number) =>
    (now - s.startedAt - s.pausedMs - (s.pausedAt ? now - s.pausedAt : 0)) / 1000;

/** Pausing is in every current browser, but check rather than assume. */
export const canPause = () =>
    typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.prototype.pause === 'function';

/** Bits per second for the recording (see where the recorder is created). */
const VOICE_BITRATE = 64_000;

/**
 * A small voice recorder built on MediaRecorder.
 *
 * Privacy rules, enforced here rather than left to the UI:
 * - The microphone is requested only when `start()` is called, i.e. after she
 *   presses Start, never on page load.
 * - The microphone is released (all tracks stopped) as soon as recording stops.
 * - Recording stops if the tab is hidden: never record in the background.
 * - It stops by itself at `maxSeconds` (time spent paused doesn't count).
 * - Nothing leaves the device here; uploading is a separate, explicit step.
 *
 * While recording it also offers an `analyser`, so the page can draw the
 * live waveform (her voice, visibly arriving: proof the mic is working).
 */
export function useRecorder(maxSeconds: number) {
    const [status, setStatus] = useState<RecorderStatus>('idle');
    const [elapsed, setElapsed] = useState(0);
    const [recording, setRecording] = useState<Recording | null>(null);
    const [autoStopped, setAutoStopped] = useState(false);
    const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
    const session = useRef<Session | null>(null);
    const previewUrl = useRef<string | null>(null);
    const mounted = useRef(true);

    const stop = useCallback(() => {
        const current = session.current;
        if (current && current.recorder.state !== 'inactive') current.recorder.stop();
    }, []);

    const pause = useCallback(() => {
        const current = session.current;
        if (!current || current.recorder.state !== 'recording' || !canPause()) return;
        current.recorder.pause();
        current.pausedAt = Date.now();
        setStatus('paused');
    }, []);

    const resume = useCallback(() => {
        const current = session.current;
        if (!current || current.recorder.state !== 'paused') return;
        current.recorder.resume();
        current.pausedMs += Date.now() - current.pausedAt;
        current.pausedAt = 0;
        setStatus('recording');
    }, []);

    const cancel = useCallback(() => {
        if (session.current) session.current.discard = true;
        stop();
    }, [stop]);

    const clearPreview = () => {
        if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
        previewUrl.current = null;
    };

    /** Deletes the current recording and goes back to the start. */
    const reset = useCallback(() => {
        clearPreview();
        setRecording(null);
        setElapsed(0);
        setAutoStopped(false);
        setStatus('idle');
    }, []);

    const start = useCallback(async () => {
        if (
            typeof navigator.mediaDevices?.getUserMedia !== 'function' ||
            typeof MediaRecorder === 'undefined'
        ) {
            setStatus('unsupported');
            return;
        }
        reset();
        setStatus('requesting');

        let stream: MediaStream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (error) {
            setStatus(isPermissionError(error) ? 'denied' : 'error');
            return;
        }
        // She left the page while the permission prompt was open: let go of the mic at once.
        if (!mounted.current) {
            stream.getTracks().forEach((track) => track.stop());
            return;
        }

        const type = pickType();
        let recorder: MediaRecorder;
        try {
            // 64 kbps is clear for a voice and keeps even a 6-minute note near 3 MB, well
            // under the upload limit (browsers default to about 128 kbps).
            recorder = new MediaRecorder(stream, {
                ...(type ? { mimeType: type } : {}),
                audioBitsPerSecond: VOICE_BITRATE,
            });
        } catch {
            stream.getTracks().forEach((track) => track.stop());
            setStatus('error');
            return;
        }

        const chunks: Blob[] = [];
        recorder.ondataavailable = (event) => {
            if (event.data.size > 0) chunks.push(event.data);
        };
        recorder.onstop = () => {
            const ended = session.current;
            session.current = null;
            stream.getTracks().forEach((track) => track.stop());
            if (!ended) return;
            window.clearInterval(ended.timer);
            void ended.audio?.close();
            if (mounted.current) setAnalyser(null);
            if (ended.discard || !mounted.current) {
                if (mounted.current) reset();
                return;
            }
            const blobType = recorder.mimeType || type || 'audio/webm';
            const blob = new Blob(chunks, { type: blobType });
            const url = URL.createObjectURL(blob);
            previewUrl.current = url;
            const seconds = Math.min(maxSeconds, recordedSeconds(ended, Date.now()));
            setRecording({ blob, url, type: blobType, seconds });
            setStatus('recorded');
        };

        // The live waveform. Optional: recording works the same without it.
        let audio: AudioContext | null = null;
        try {
            audio = new AudioContext();
            const node = audio.createAnalyser();
            node.fftSize = 512;
            audio.createMediaStreamSource(stream).connect(node);
            setAnalyser(node);
        } catch {
            audio = null;
        }

        const timer = window.setInterval(() => {
            const current = session.current;
            if (!current) return;
            const seconds = recordedSeconds(current, Date.now());
            setElapsed(Math.min(seconds, maxSeconds));
            if (seconds >= maxSeconds) {
                setAutoStopped(true);
                stop();
            }
        }, 250);
        session.current = {
            recorder,
            stream,
            startedAt: Date.now(),
            pausedMs: 0,
            pausedAt: 0,
            timer,
            audio,
            discard: false,
        };
        recorder.start();
        setStatus('recording');
    }, [maxSeconds, reset, stop]);

    // Never record in the background: hiding the tab stops (and keeps) the recording.
    useEffect(() => {
        const onVisibility = () => {
            if (document.visibilityState === 'hidden') stop();
        };
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
    }, [stop]);

    // Leaving the page: discard anything in progress, release the mic, free the preview.
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            const current = session.current;
            if (current) {
                current.discard = true;
                window.clearInterval(current.timer);
                void current.audio?.close();
                current.stream.getTracks().forEach((track) => track.stop());
                if (current.recorder.state !== 'inactive') current.recorder.stop();
            }
            if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
        };
    }, []);

    return {
        status,
        elapsed,
        recording,
        autoStopped,
        analyser,
        start,
        stop,
        pause,
        resume,
        cancel,
        reset,
    };
}
