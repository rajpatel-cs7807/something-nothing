import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CHAPTER_IDS } from '../../content/ids';
import { issueCertificate, loadProgress, saveProgress } from '../../lib/progress';
import { jsonResponse, mockApi, realContent as content } from '../../test/mockApi';
import { renderRoute } from '../../test/renderRoute';

const { finale } = content;
const { challenge, afterparty } = finale;

/* ---------- Fakes for the browser APIs the afterparty uses ---------- */

/** A fake microphone and MediaRecorder. `deny` simulates a blocked permission. */
function installMicrophone({ deny = false } = {}) {
    const track = { stop: vi.fn() };
    const getUserMedia = deny
        ? vi.fn().mockRejectedValue(new DOMException('Blocked', 'NotAllowedError'))
        : vi.fn().mockResolvedValue({ getTracks: () => [track] });
    Object.defineProperty(navigator, 'mediaDevices', {
        value: { getUserMedia },
        configurable: true,
    });

    class FakeMediaRecorder {
        static isTypeSupported = (type: string) => type === 'audio/webm;codecs=opus';
        state: 'inactive' | 'recording' = 'inactive';
        mimeType: string;
        ondataavailable: ((event: { data: Blob }) => void) | null = null;
        onstop: (() => void) | null = null;
        constructor(_stream: unknown, options?: { mimeType?: string }) {
            this.mimeType = options?.mimeType ?? '';
        }
        start() {
            this.state = 'recording';
        }
        stop() {
            this.state = 'inactive';
            this.ondataavailable?.({ data: new Blob(['voice'], { type: this.mimeType }) });
            this.onstop?.();
        }
    }
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
    URL.createObjectURL = vi.fn(() => 'blob:voice-note');
    URL.revokeObjectURL = vi.fn();
    return { getUserMedia, track };
}

/** A fake XMLHttpRequest that answers uploads with `status` (0 = network failure). */
function installUploads(status: number) {
    const sent: { url: string; body: FormData }[] = [];
    class FakeXhr {
        upload: { onprogress: ((e: ProgressEvent) => void) | null } = { onprogress: null };
        status = 0;
        responseText = '';
        withCredentials = false;
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        private url = '';
        open(_method: string, url: string) {
            this.url = url;
        }
        setRequestHeader() {}
        send(body: FormData) {
            sent.push({ url: this.url, body });
            queueMicrotask(() => {
                if (status === 0) return this.onerror?.();
                this.upload.onprogress?.({
                    lengthComputable: true,
                    loaded: 1,
                    total: 2,
                } as ProgressEvent);
                this.status = status;
                this.responseText = JSON.stringify(status === 201 ? { id: 'x' } : { error: 'no' });
                this.onload?.();
            });
        }
    }
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
    return sent;
}

/* ---------- Helpers ---------- */

type Stage = 'start' | 'certificate' | 'afterparty';

async function openFinale(stage: Stage = 'start', api: Parameters<typeof mockApi>[0] = {}) {
    const user = userEvent.setup();
    saveProgress({
        completedChapters: [...CHAPTER_IDS],
        ...(stage !== 'start' && { challengeDone: true, certificate: issueCertificate() }),
    });
    mockApi({ loggedIn: true, ...api });
    renderRoute('/finale');
    if (stage === 'afterparty') {
        await user.click(
            await screen.findByRole('button', { name: new RegExp(finale.certificate.continue) }),
        );
        await screen.findByRole('heading', { level: 1, name: afterparty.title });
    } else {
        await screen.findByRole('heading', { level: 1 });
    }
    return user;
}

/* ---------- Tests ---------- */

describe('Finale access', () => {
    it('stays closed until every chapter is done', async () => {
        saveProgress({ completedChapters: ['space', 'happiness'] });
        mockApi({ loggedIn: true });
        renderRoute('/finale');

        expect(
            await screen.findByRole('heading', { name: finale.locked.title }),
        ).toBeInTheDocument();
        expect(screen.getByRole('link', { name: finale.locked.back })).toHaveAttribute(
            'href',
            '/space',
        );
    });
});

describe('Final challenge', () => {
    const first = challenge.questions[0]!;

    it('crosses out wrong answers kindly, offers a hint, and accepts the right one', async () => {
        const user = await openFinale();
        expect(screen.getByRole('heading', { name: first.prompt })).toBeInTheDocument();

        const wrongIndex = first.answer === 0 ? 1 : 0;
        const wrongButton = screen.getByRole('button', { name: first.options[wrongIndex] });
        await user.click(wrongButton);
        expect(wrongButton).toBeDisabled();
        expect(challenge.wrong.some((message) => screen.queryByText(message))).toBe(true);

        await user.click(screen.getByRole('button', { name: challenge.hint }));
        expect(screen.getByText(first.hint)).toHaveFocus();

        await user.click(screen.getByRole('button', { name: first.options[first.answer] }));
        expect(challenge.correct.some((message) => screen.queryByText(message))).toBe(true);
        expect(screen.getByRole('button', { name: challenge.next })).toHaveFocus();
    });

    it('counts first-try answers, then issues the certificate', async () => {
        const user = await openFinale();
        const [q1, ...rest] = challenge.questions;

        // First question: skipped. The rest: right first time.
        await user.click(screen.getByRole('button', { name: challenge.skipQuestion }));
        expect(screen.getByRole('heading', { name: rest[0]!.prompt })).toHaveFocus();
        for (const [i, q] of rest.entries()) {
            await user.click(screen.getByRole('button', { name: q.options[q.answer] }));
            const last = i === rest.length - 1;
            await user.click(
                screen.getByRole('button', { name: last ? challenge.finish : challenge.next }),
            );
        }
        expect(q1).toBeDefined();

        const total = challenge.questions.length;
        const result = challenge.results.other
            .replace('{score}', String(total - 1))
            .replace('{total}', String(total));
        expect(screen.getByRole('heading', { name: result })).toHaveFocus();

        await user.click(screen.getByRole('button', { name: new RegExp(challenge.continue) }));
        expect(
            await screen.findByRole('heading', { level: 1, name: finale.certificate.title }),
        ).toHaveFocus();
        expect(loadProgress()).toMatchObject({ challengeDone: true });
        expect(loadProgress().certificate?.id).toMatch(/^SN-/);
    });

    it('can be skipped entirely', async () => {
        const user = await openFinale();
        await user.click(screen.getByRole('button', { name: challenge.skipAll }));
        expect(
            await screen.findByRole('heading', { level: 1, name: finale.certificate.title }),
        ).toBeInTheDocument();
    });
});

describe('Certificate step', () => {
    it('previews the certificate and downloads it as a PDF', async () => {
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
        URL.createObjectURL = vi.fn(() => 'blob:certificate');
        URL.revokeObjectURL = vi.fn();
        const user = await openFinale('certificate');
        const { certificate } = loadProgress();

        const preview = within(screen.getByRole('figure'));
        expect(preview.getByText(content.meta.recipientName)).toBeInTheDocument();
        expect(preview.getByText(content.meta.signature)).toBeInTheDocument();
        expect(preview.getByText(new RegExp(certificate!.id))).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: finale.certificate.download }));
        await waitFor(() => expect(click).toHaveBeenCalled());
        const link = click.mock.contexts[0] as HTMLAnchorElement;
        expect(link.download).toBe('certificate-of-best-friendship.pdf');
        const blob = vi.mocked(URL.createObjectURL).mock.calls[0]![0] as Blob;
        expect(blob.type).toBe('application/pdf');
    });
});

describe('Afterparty', () => {
    const recordOnce = async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(screen.getByRole('button', { name: afterparty.start }));
        await user.click(await screen.findByRole('button', { name: afterparty.stop }));
        await screen.findByText(new RegExp(afterparty.previewLabel));
    };

    it('explains privacy up front and only asks for the mic on Start', async () => {
        const { getUserMedia } = installMicrophone();
        const user = await openFinale('afterparty');

        expect(screen.getByText(afterparty.invite)).toBeInTheDocument();
        expect(await screen.findByText(/deleted automatically after 60 days/)).toBeInTheDocument();
        expect(getUserMedia).not.toHaveBeenCalled();

        await user.click(screen.getByRole('button', { name: afterparty.start }));
        expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
        expect(await screen.findByText(afterparty.recording)).toBeInTheDocument();
    });

    it('explains a blocked microphone and still offers a way out', async () => {
        installMicrophone({ deny: true });
        const user = await openFinale('afterparty');

        await user.click(screen.getByRole('button', { name: afterparty.start }));
        expect(await screen.findByRole('alert')).toHaveTextContent(afterparty.denied);
        expect(screen.getByRole('button', { name: afterparty.skip })).toBeInTheDocument();
    });

    it('releases the mic and offers a preview after stopping', async () => {
        const { track } = installMicrophone();
        const user = await openFinale('afterparty');
        await recordOnce(user);

        expect(track.stop).toHaveBeenCalled();
        expect(document.querySelector('audio')).toHaveAttribute('src', 'blob:voice-note');
    });

    it('cancelling throws the recording away', async () => {
        const { track } = installMicrophone();
        const user = await openFinale('afterparty');

        await user.click(screen.getByRole('button', { name: afterparty.start }));
        await user.click(await screen.findByRole('button', { name: afterparty.cancel }));

        expect(track.stop).toHaveBeenCalled();
        expect(document.querySelector('audio')).toBeNull();
        expect(screen.getByRole('button', { name: afterparty.start })).toBeInTheDocument();
    });

    it('stops recording when the tab is hidden', async () => {
        installMicrophone();
        const user = await openFinale('afterparty');
        await user.click(screen.getByRole('button', { name: afterparty.start }));
        await screen.findByText(afterparty.recording);

        Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
        act(() => {
            document.dispatchEvent(new Event('visibilitychange'));
        });
        expect(await screen.findByText(new RegExp(afterparty.previewLabel))).toBeInTheDocument();
        Reflect.deleteProperty(document, 'visibilityState');
    });

    it('deletes and records again', async () => {
        installMicrophone();
        const user = await openFinale('afterparty');
        await recordOnce(user);

        await user.click(screen.getByRole('button', { name: afterparty.rerecord }));
        expect(document.querySelector('audio')).toBeNull();
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:voice-note');
        await recordOnce(user);
    });

    it('sends only after confirmation, then shows the closing', async () => {
        installMicrophone();
        const uploads = installUploads(201);
        const user = await openFinale('afterparty');
        await recordOnce(user);

        await user.click(screen.getByRole('button', { name: afterparty.send }));
        expect(screen.getByRole('heading', { name: afterparty.confirmTitle })).toHaveFocus();
        expect(uploads).toHaveLength(0);

        await user.click(screen.getByRole('button', { name: afterparty.confirm }));
        expect(await screen.findByText(finale.closing.text)).toBeInTheDocument();
        expect(screen.getByText(new RegExp(finale.closing.sent))).toBeInTheDocument();

        expect(uploads).toHaveLength(1);
        expect(uploads[0]!.url).toBe('/api/voice-notes');
        const audio = uploads[0]!.body.get('audio') as File;
        expect(audio.name).toBe('voice-note.webm');
        expect(Number(uploads[0]!.body.get('durationSeconds'))).toBeGreaterThanOrEqual(0);
        expect(loadProgress().finaleDone).toBe(true);
    });

    it('keeps the recording and offers a retry when sending fails', async () => {
        installMicrophone();
        installUploads(500);
        const user = await openFinale('afterparty');
        await recordOnce(user);

        await user.click(screen.getByRole('button', { name: afterparty.send }));
        await user.click(screen.getByRole('button', { name: afterparty.confirm }));

        expect(await screen.findByRole('alert')).toHaveTextContent(afterparty.failed);
        expect(document.querySelector('audio')).not.toBeNull();
        expect(screen.getByRole('button', { name: afterparty.retry })).toBeInTheDocument();
    });

    it('says plainly when sending is not set up, and never offers to send', async () => {
        installMicrophone();
        const user = await openFinale('afterparty', {
            voiceConfig: () =>
                jsonResponse({ enabled: false, maxSeconds: 120, maxBytes: 1, retentionDays: 60 }),
        });
        expect(await screen.findByText(new RegExp(afterparty.notConfigured))).toBeInTheDocument();

        await recordOnce(user);
        expect(screen.queryByRole('button', { name: afterparty.send })).not.toBeInTheDocument();
    });

    it('"Not now" goes straight to the closing', async () => {
        installMicrophone();
        const user = await openFinale('afterparty');

        await user.click(screen.getByRole('button', { name: afterparty.skip }));
        expect(await screen.findByText(finale.closing.text)).toBeInTheDocument();
        expect(screen.queryByText(new RegExp(finale.closing.sent))).not.toBeInTheDocument();
        expect(loadProgress().finaleDone).toBe(true);
    });
});

describe('Closing', () => {
    it('greets a returning visitor and can show the certificate again', async () => {
        saveProgress({ finaleDone: true, challengeDone: true, certificate: issueCertificate() });
        const user = await openFinale('start');

        expect(screen.getByRole('heading', { name: finale.closing.text })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: finale.closing.again }));
        expect(
            screen.getByRole('heading', { level: 1, name: finale.certificate.title }),
        ).toBeInTheDocument();
    });
});
