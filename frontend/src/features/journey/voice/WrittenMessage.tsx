import { useId, useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { track } from '../../../lib/activity';
import { postJson } from '../../../lib/api';
import { Button } from '../../../ui/Button';

const MAX_LENGTH = 2000;

/**
 * The optional written message, separate from the voice note: sent only when
 * she presses Send, and kept (with an error) if sending fails.
 */
export function WrittenMessage() {
    const copy = useContent().afterparty.writing;
    const [text, setText] = useState('');
    const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
    const id = useId();

    const send = async () => {
        if (!text.trim()) return;
        setStatus('sending');
        try {
            const response = await postJson('/api/messages', { text: text.trim() });
            if (response.status !== 201) throw new Error(`Message failed: ${response.status}`);
            track('message', `sent a written message (${text.trim().length} characters)`);
            setText('');
            setStatus('sent');
        } catch (error) {
            console.error('Sending the message failed', error);
            setStatus('failed');
        }
    };

    if (status === 'sent') {
        return (
            <div className="mt-4">
                <p role="status" className="font-hand text-3xl">
                    {copy.sent}
                </p>
                <Button variant="quiet" className="mt-2" onClick={() => setStatus('idle')}>
                    {copy.another}
                </Button>
            </div>
        );
    }

    return (
        <div className="mt-4">
            <label htmlFor={id} className="sr-only">
                {copy.label}
            </label>
            <textarea
                id={id}
                value={text}
                maxLength={MAX_LENGTH}
                rows={4}
                placeholder={copy.placeholder}
                onChange={(event) => setText(event.target.value)}
                className="block w-full resize-y rounded-xl paper px-5 py-4 font-hand text-2xl leading-snug placeholder:text-ink/40 focus-visible:outline-marigold"
            />
            <div className="mt-3 flex flex-wrap items-center gap-4">
                <Button onClick={send} disabled={!text.trim() || status === 'sending'}>
                    {status === 'sending' ? copy.sending : copy.send}
                </Button>
                <span className="text-xs text-mist tabular-nums">
                    {text.length} / {MAX_LENGTH}
                </span>
            </div>
            {status === 'failed' && (
                <p role="alert" className="mt-3 text-ember">
                    {copy.failed}
                </p>
            )}
        </div>
    );
}
