import { useEffect, useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { getJson, postForm } from '../../../lib/api';
import { fillTemplate } from '../../../lib/text';
import { useFocusOn } from '../../../lib/useFocusOn';
import { Button } from '../../../ui/Button';
import { useRecorder } from './useRecorder';
import {
    EXTENSIONS,
    FALLBACK_SECONDS,
    formatClock,
    parseVoiceConfig,
    type VoiceConfig,
} from './voice';

type Config = { state: 'loading' } | { state: 'ready'; config: VoiceConfig } | { state: 'failed' };
type Upload =
    | { state: 'idle' }
    | { state: 'confirming' }
    | { state: 'sending'; percent: number }
    | { state: 'failed'; reason: 'tooLarge' | 'other' };

/**
 * The optional voice note.
 *
 * Nothing happens without a deliberate tap:
 * - the mic is requested only on "Start recording" (see `useRecorder`)
 * - she can listen back before deciding
 * - sending needs a second "Yes, send it"
 *
 * If the server has no storage configured, she can still record and listen
 * back, and the page says plainly that nothing will be sent.
 */
export function Afterparty() {
    const copy = useContent().afterparty;
    const [config, setConfig] = useState<Config>({ state: 'loading' });
    const [upload, setUpload] = useState<Upload>({ state: 'idle' });
    const [outcome, setOutcome] = useState<'sent' | 'skipped' | null>(null);
    const onDone = (sent: boolean) => setOutcome(sent ? 'sent' : 'skipped');

    const settings = config.state === 'ready' ? config.config : null;
    const maxSeconds = settings?.maxSeconds ?? FALLBACK_SECONDS;
    const recorder = useRecorder(maxSeconds);
    const canSend = settings?.enabled === true;

    const confirmRef = useFocusOn<HTMLHeadingElement>(upload.state === 'confirming');
    const previewRef = useFocusOn<HTMLAudioElement>(recorder.status === 'recorded');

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
        recorder.cancel();
        onDone(false);
    };

    const { status } = recorder;
    const sending = upload.state === 'sending';
    const errorMessage =
        status === 'denied'
            ? copy.denied
            : status === 'unsupported'
              ? copy.unsupported
              : status === 'error'
                ? copy.micError
                : null;

    if (outcome) {
        return (
            <div className="mt-10 max-w-xl border-l-2 border-marigold pl-6">
                <p role="status" className="font-serif text-2xl italic">
                    {outcome === 'sent' ? copy.sent : copy.skipped}
                </p>
                {outcome === 'skipped' && (
                    <Button variant="quiet" className="mt-4" onClick={() => setOutcome(null)}>
                        {copy.start}
                    </Button>
                )}
            </div>
        );
    }

    return (
        <div>
            <p className="mt-6 max-w-xl text-xl">{copy.invite}</p>

            {/* Who can hear it and where it goes, before anything is recorded. */}
            <p className="mt-4 max-w-xl text-sm text-mist">
                {config.state === 'loading'
                    ? ' '
                    : config.state === 'failed'
                      ? copy.configFailed
                      : canSend
                        ? fillTemplate(copy.privacy, { days: String(settings!.retentionDays) })
                        : copy.notConfigured}{' '}
                {fillTemplate(copy.limit, { minutes: String(Math.round(maxSeconds / 60)) })}
            </p>

            <div className="mt-10 max-w-xl border-y border-cream/15 py-8">
                {(status === 'idle' || errorMessage) && (
                    <div>
                        {status !== 'unsupported' && (
                            <Button size="lg" onClick={recorder.start}>
                                <span aria-hidden className="size-2.5 rounded-full bg-night" />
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

                {status === 'recording' && (
                    <div>
                        {/* Only "Recording" is announced. The clock is a timer, which screen
                            readers don't read out every second, but can still be read on demand. */}
                        <div className="flex items-center gap-3 text-lg">
                            <span
                                aria-hidden
                                className="size-3 rounded-full bg-marigold motion-safe:animate-pulse"
                            />
                            <p role="status" className="font-semibold">
                                {copy.recording}
                            </p>
                            <span role="timer" className="text-mist tabular-nums">
                                {formatClock(recorder.elapsed)} / {formatClock(maxSeconds)}
                            </span>
                        </div>
                        <div
                            aria-hidden
                            className="mt-4 h-1 overflow-hidden rounded-full bg-cream/10"
                        >
                            <div
                                className="h-full bg-marigold transition-[width] duration-200"
                                style={{ width: `${(recorder.elapsed / maxSeconds) * 100}%` }}
                            />
                        </div>
                        <div className="mt-6 flex flex-wrap gap-3">
                            <Button onClick={recorder.stop}>
                                <span aria-hidden className="size-2.5 rounded-[2px] bg-night" />
                                {copy.stop}
                            </Button>
                            <Button variant="secondary" onClick={recorder.cancel}>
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
                            <div className="mt-6 border-l-2 border-ember pl-5">
                                <h2 ref={confirmRef} tabIndex={-1} className="text-2xl">
                                    {copy.confirmTitle}
                                </h2>
                                {settings && (
                                    <p className="mt-2 text-sm text-mist">
                                        {fillTemplate(copy.privacy, {
                                            days: String(settings.retentionDays),
                                        })}
                                    </p>
                                )}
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
                            <div className="mt-6">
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
                            <div className="mt-6 flex flex-wrap gap-3">
                                {canSend && (
                                    <Button onClick={() => setUpload({ state: 'confirming' })}>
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
            </div>

            {!sending && (
                <Button variant="quiet" className="mt-8" onClick={skip}>
                    {copy.skip}
                </Button>
            )}
        </div>
    );
}
