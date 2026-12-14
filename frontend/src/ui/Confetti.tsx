import { useEffect, useRef } from 'react';

const PIECES = 140;
const SECONDS = 3.2;

/**
 * A one-off burst of confetti in the theme's colours, drawn on a canvas over
 * the page. Skipped entirely for visitors who prefer reduced motion.
 */
export function Confetti({ onDone }: { onDone?: () => void }) {
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const element = canvas.current;
        const context = element?.getContext('2d');
        if (!element || !context || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            onDone?.();
            return;
        }
        const style = getComputedStyle(document.documentElement);
        const colors = ['--color-marigold', '--color-rose', '--color-ember', '--color-cream'].map(
            (name) => style.getPropertyValue(name).trim() || '#ffb547',
        );
        const ratio = Math.min(window.devicePixelRatio, 2);
        element.width = window.innerWidth * ratio;
        element.height = window.innerHeight * ratio;
        context.scale(ratio, ratio);

        const width = window.innerWidth;
        const height = window.innerHeight;
        const pieces = Array.from({ length: PIECES }, (_, i) => {
            const fromLeft = i % 2 === 0;
            const angle = (fromLeft ? -1 : -Math.PI + 1) + (Math.random() - 0.5) * 0.9;
            const speed = 9 + Math.random() * 9;
            return {
                x: fromLeft ? 0 : width,
                y: height * 0.75,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 4,
                size: 6 + Math.random() * 6,
                spin: Math.random() * Math.PI,
                turn: (Math.random() - 0.5) * 0.3,
                color: colors[i % colors.length]!,
            };
        });

        let frame = 0;
        const started = performance.now();
        const draw = (now: number) => {
            const t = (now - started) / 1000;
            context.clearRect(0, 0, width, height);
            context.globalAlpha = Math.max(0, 1 - Math.max(0, t - SECONDS + 1));
            for (const p of pieces) {
                p.vy += 0.32;
                p.vx *= 0.985;
                p.x += p.vx;
                p.y += p.vy;
                p.spin += p.turn;
                context.save();
                context.translate(p.x, p.y);
                context.rotate(p.spin);
                context.fillStyle = p.color;
                context.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
                context.restore();
            }
            if (t < SECONDS) frame = requestAnimationFrame(draw);
            else onDone?.();
        };
        frame = requestAnimationFrame(draw);
        return () => cancelAnimationFrame(frame);
    }, [onDone]);

    return (
        <canvas
            ref={canvas}
            aria-hidden
            className="pointer-events-none fixed inset-0 z-50 size-full"
        />
    );
}
