import { useEffect, useRef } from 'react';

import { voiceLevel } from './voiceLevel';

const BARS = 36;

/**
 * Live bars that move with her voice while recording (and lie flat while
 * paused), drawn from the recorder's analyser. Decorative: the status text
 * next to it says what is happening.
 */
export function Waveform({ analyser, paused }: { analyser: AnalyserNode | null; paused: boolean }) {
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const element = canvas.current;
        const context = element?.getContext('2d');
        if (!element || !context) return;
        const color = getComputedStyle(element).color;
        const samples = new Uint8Array(analyser?.fftSize ?? 512);
        const levels = new Array<number>(BARS).fill(0);
        let frame = 0;

        const draw = () => {
            const { width, height } = element;
            let level = 0;
            if (analyser && !paused) {
                analyser.getByteTimeDomainData(samples);
                for (const sample of samples) level = Math.max(level, Math.abs(sample - 128) / 128);
            }
            levels.shift();
            levels.push(level);
            voiceLevel.current = level;

            context.clearRect(0, 0, width, height);
            context.fillStyle = color;
            const bar = width / BARS;
            levels.forEach((value, i) => {
                const h = Math.max(4, Math.min(1, value * 2.4) * height);
                context.globalAlpha = 0.35 + 0.65 * (i / BARS);
                context.beginPath();
                context.roundRect(i * bar + bar * 0.2, (height - h) / 2, bar * 0.6, h, 3);
                context.fill();
            });
            frame = requestAnimationFrame(draw);
        };
        frame = requestAnimationFrame(draw);
        return () => {
            cancelAnimationFrame(frame);
            voiceLevel.current = 0;
        };
    }, [analyser, paused]);

    return (
        <canvas
            ref={canvas}
            aria-hidden
            width={360}
            height={56}
            className="h-14 w-full max-w-sm text-marigold"
        />
    );
}
