import { m } from 'motion/react';
import { useEffect, useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { track } from '../../../lib/activity';
import { getJson, postForm } from '../../../lib/api';
import { fillTemplate } from '../../../lib/text';
import { useFocusOn } from '../../../lib/useFocusOn';
import { Button } from '../../../ui/Button';
import { Confetti } from '../../../ui/Confetti';
import { Kitty } from '../../../ui/Kitty';
import { canPause, useRecorder } from './useRecorder';
import {
    EXTENSIONS,
    FALLBACK_SECONDS,
    formatClock,
    parseVoiceConfig,
    type VoiceConfig,
} from './voice';
import { Waveform } from './Waveform';
import { WrittenMessage } from './WrittenMessage';

type Config = { state: 'loading' } | { state: 'ready'; config: VoiceConfig } | { state: 'failed' };
type Upload =
    | { state: 'idle' }
    | { state: 'confirming' }
    | { state: 'sending'; percent: number }
    | { state: 'failed'; reason: 'tooLarge' | 'other' };

/**
 * Her turn: a voice note (the main thing), and an optional written message.
 *
 * Nothing happens without a deliberate tap:
 * - the mic is requested only on "Start recording" (see `useRecorder`)
 * - she can pause, listen back, or delete and record again
 * - sending needs a second "Yes, send it", and nothing uploads before that
 *
 * If the server has no storage configured, she can still record and listen
 * back, and the page says plainly that it can't be sent.
 */
export function Afterparty() {
    const copy = useContent().afterparty;
    const [config, setConfig] = useState<Config>({ state: 'loading' });
    const [upload, setUpload] = useState<Upload>({ state: 'idle' });
    const [outcome, setOutcome] = useState<'sent' | 'skipped' | null>(null);
    const onDone = (sent: boolean) => setOutcome(sent ? 'sent' : 'skipped');
    const tryAgain = () => {
        track('voice', 'came back to record after skipping');
        setOutcome(null);
    };

    const settings = config.state === 'ready' ? config.config : null;
    const maxSeconds = settings?.maxSeconds ?? FALLBACK_SECONDS;
    const recorder = useRecorder(maxSeconds);
    const canSend = settings?.enabled === true;

    const confirmRef = useFocusOn<HTMLHeadingElement>(upload.state === 'confirming');
    const previewRef = useFocusOn<HTMLAudioElement>(recorder.status === 'recorded');

    // For the owner's log: each step of the recorder, never the audio itself.
    useEffect(() => {
        if (recorder.status !== 'idle' && recorder.status !== 'requesting') {
            track('voice', recorder.status);
        }
    }, [recorder.status]);

    useEffect(() => {
        const controller = new AbortController();
        getJson('/api/voice-notes/config', parseVoiceConfig, controller.signal)
            .then((value) => setConfig({ state: 'ready', config: value }))
            .catch((error: unknown) => {
                if (!controller.signal.aborted) {
                    console.error('Voice-note config failed', error);
                    setConfig({ state: 'failed' });
                }
            });
        return () => controller.abort();
    }, []);

    const send = async () => {
        const recording = recorder.recording;
        if (!recording) return;
        setUpload({ state: 'sending', percent: 0 });

        const baseType = recording.type.split(';')[0]!.trim();
        const form = new FormData();
        form.append('audio', recording.blob, `voice-note.${EXTENSIONS[baseType] ?? 'webm'}`);
        form.append('durationSeconds', recording.seconds.toFixed(1));

        try {
            const result = await postForm('/api/voice-notes', form, (fraction) =>
                setUpload({ state: 'sending', percent: Math.round(fraction * 100) }),
            );
            if (result.status === 201) {
                track('voice', `sent a ${recording.seconds.toFixed(0)}s voice note`);
                onDone(true);
                return;
            }
            setUpload({ state: 'failed', reason: result.status === 413 ? 'tooLarge' : 'other' });
        } catch (error) {
            console.error('Voice-note upload failed', error);
            setUpload({ state: 'failed', reason: 'other' });
        }
    };

    const rerecord = () => {
        setUpload({ state: 'idle' });
        recorder.reset();
    };

    const skip = () => {
        track('voice', 'skipped');
        recorder.cancel();
        onDone(false);
    };

    const { status } = recorder;
    const live = status === 'recording' || status === 'paused';
    const sending = upload.state === 'sending';
    const errorMessage =
        status === 'denied'
            ? copy.denied
            : status === 'unsupported'
              ? copy.unsupported
              : status === 'error'
                ? copy.micError
                : null;

    return (
        <div>
            <p className="mt-5 max-w-xl text-lg">{copy.invite}</p>
            <p className="mt-2 max-w-xl text-sm text-mist">
                {copy.privateNote}{' '}
                {fillTemplate(copy.limit, { minutes: String(Math.round(maxSeconds / 60)) })}
            </p>

            <div className="relative mt-[clamp(4.5rem,12svh,6.5rem)] max-w-xl rounded-[1.75rem] border border-cream/15 bg-dusk/80 p-[clamp(1.25rem,3vw,2rem)] backdrop-blur">
                <Kitty
                    spot="voice"
                    pose={outcome === 'skipped' ? 'skipped' : undefined}
                    mood={outcome === 'sent' ? 'happy' : live ? 'idle' : 'wave'}
                    className="absolute -top-[clamp(4.5rem,11svh,6rem)] right-4 size-[clamp(5.5rem,14svh,7.5rem)]"
                />

                {outcome === 'sent' ? (
                    <div>
                        <Confetti />
                        {/* Big, bouncy thanks: she just sent her voice. */}
                        <m.p
                            role="status"
                            initial={{ scale: 0.5, opacity: 0, rotate: -6 }}
                            animate={{ scale: [0.5, 1.12, 1], opacity: 1, rotate: [-6, 3, 0] }}
                            transition={{ duration: 0.7, ease: 'easeOut' }}
                            className="font-hand text-4xl leading-tight text-cream"
                        >
                            {copy.sent}
                        </m.p>
                    </div>
                ) : outcome === 'skipped' ? (
                    <div>
                        <p role="status" className="font-hand text-3xl leading-tight">
                            {copy.skipped}
                        </p>
                        {/* A soft ask, a moment later, with no pressure in it. */}
                        {copy.nudge.lines.map((line, i) => (
                            <m.p
                                key={line}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 1.2 + i * 1.1, duration: 0.6 }}
                                className="mt-2 text-mist"
                            >
                                {line}
                            </m.p>
                        ))}
                        <m.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 1.4 + copy.nudge.lines.length * 1.1 }}
                        >
                            <Button variant="secondary" className="mt-4" onClick={tryAgain}>
                                {copy.nudge.button}
                            </Button>
                        </m.div>
                    </div>
                ) : (
                    <>
                        {(status === 'idle' || errorMessage) && (
                            <div>
                                {/* Before the mic opens: a friendly nudge, and why sending might not work. */}
                                <p className="font-hand text-2xl leading-snug">{copy.reminder}</p>
                                {config.state === 'failed' && (
                                    <p className="mt-2 text-sm text-mist">{copy.configFailed}</p>
                                )}
                                {config.state === 'ready' && !canSend && (
                                    <p className="mt-2 text-sm text-mist">{copy.notConfigured}</p>
                                )}
                                {status !== 'unsupported' && (
                                    <Button size="lg" className="mt-5" onClick={recorder.start}>
                                        <span
                                            aria-hidden
                                            className="size-2.5 rounded-full bg-night"
                                        />
                                        {copy.start}
                                    </Button>
                                )}
                                {errorMessage && (
                                    <p role="alert" className="mt-4 text-ember">
                                        {errorMessage}
                                    </p>
                                )}
                            </div>
                        )}

                        {status === 'requesting' && (
                            <p role="status" className="text-mist">
                                {copy.requesting}
                            </p>
                        )}

                        {live && (
                            <div>
                                {/* Only the status is announced. The clock is a timer, which screen
                                    readers don't read out every second, but can still be read on demand. */}
                                <div className="flex items-center gap-3 text-lg">
                                    <span
                                        aria-hidden
                                        className={
                                            status === 'recording'
                                                ? 'size-3 rounded-full bg-ember motion-safe:animate-pulse'
                                                : 'size-3 rounded-full bg-mist'
                                        }
                                    />
                                    <p role="status" className="font-semibold">
                                        {status === 'recording' ? copy.recording : copy.paused}
                                    </p>
                                    <span role="timer" className="text-mist tabular-nums">
                                        {formatClock(recorder.elapsed)} / {formatClock(maxSeconds)}
                                    </span>
                                </div>
                                <Waveform
                                    analyser={recorder.analyser}
                                    paused={status === 'paused'}
                                />
                                <div
                                    aria-hidden
                                    className="mt-2 h-1 overflow-hidden rounded-full bg-cream/10"
                                >
                                    <div
                                        className="h-full bg-marigold transition-[width] duration-200"
                                        style={{
                                            width: `${(recorder.elapsed / maxSeconds) * 100}%`,
                                        }}
                                    />
                                </div>
                                <div className="mt-5 flex flex-wrap gap-3">
                                    <Button onClick={recorder.stop}>
                                        <span
                                            aria-hidden
                                            className="size-2.5 rounded-[2px] bg-night"
                                        />
                                        {copy.stop}
                                    </Button>
                                    {canPause() && (
                                        <Button
                                            variant="secondary"
                                            onClick={
                                                status === 'paused'
                                                    ? recorder.resume
                                                    : recorder.pause
                                            }
                                        >
                                            {status === 'paused' ? copy.resume : copy.pause}
                                        </Button>
                                    )}
                                    <Button variant="quiet" onClick={recorder.cancel}>
                                        {copy.cancel}
                                    </Button>
                                </div>
                            </div>
                        )}

                        {status === 'recorded' && recorder.recording && (
                            <div>
                                <p className="font-semibold" id="voice-preview-label">
                                    {copy.previewLabel} ({formatClock(recorder.recording.seconds)})
                                </p>
                                {/* Her own just-made recording: there is nothing to caption. */}
                                {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                                <audio
                                    ref={previewRef}
                                    tabIndex={-1}
                                    controls
                                    src={recorder.recording.url}
                                    aria-labelledby="voice-preview-label"
                                    className="mt-3 w-full"
                                />
                                {recorder.autoStopped && (
                                    <p role="status" className="mt-3 text-sm text-mist">
                                        {copy.autoStopped}
                                    </p>
                                )}

                                {upload.state === 'confirming' ? (
                                    <div className="mt-5 border-l-2 border-marigold pl-5">
                                        <h3 ref={confirmRef} tabIndex={-1} className="text-2xl">
                                            {copy.confirmTitle}
                                        </h3>
                                        <div className="mt-4 flex flex-wrap gap-3">
                                            <Button onClick={send}>{copy.confirm}</Button>
                                            <Button
                                                variant="secondary"
                                                onClick={() => setUpload({ state: 'idle' })}
                                            >
                                                {copy.notYet}
                                            </Button>
                                        </div>
                                    </div>
                                ) : sending ? (
                                    <div className="mt-5">
                                        <p role="status" className="text-sm font-semibold">
                                            {fillTemplate(copy.sending, {
                                                percent: String(upload.percent),
                                            })}
                                        </p>
                                        <div
                                            role="progressbar"
                                            aria-label={copy.send}
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                            aria-valuenow={upload.percent}
                                            className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream/10"
                                        >
                                            <div
                                                className="h-full bg-marigold transition-[width] duration-200"
                                                style={{ width: `${upload.percent}%` }}
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mt-5 flex flex-wrap gap-3">
                                        {canSend && (
                                            <Button
                                                onClick={() => setUpload({ state: 'confirming' })}
                                            >
                                                {upload.state === 'failed' ? copy.retry : copy.send}
                                            </Button>
                                        )}
                                        <Button variant="secondary" onClick={rerecord}>
                                            {copy.rerecord}
                                        </Button>
                                    </div>
                                )}

                                {upload.state === 'failed' && (
                                    <p role="alert" className="mt-4 text-ember">
                                        {upload.reason === 'tooLarge' ? copy.tooLarge : copy.failed}
                                    </p>
                                )}
                            </div>
                        )}

                        {!sending && (
                            <Button variant="quiet" className="mt-6" onClick={skip}>
                                {copy.skip}
                            </Button>
                        )}
                    </>
                )}
            </div>

            <h3 className="mt-12 text-2xl">{copy.writing.title}</h3>
            <div className="max-w-xl">
                <WrittenMessage />
            </div>
        </div>
    );
}
