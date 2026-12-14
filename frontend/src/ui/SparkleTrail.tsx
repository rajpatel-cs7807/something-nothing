import { useEffect, useRef } from 'react';

const GLYPHS = ['✦', '♥', '✧', '•'];
const LIFE = 0.9;
const MAX = 60;

interface Sparkle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    born: number;
    glyph: string;
    size: number;
    color: string;
    spin: number;
}

/**
 * Tiny stars and hearts that trail behind the mouse and fade away. Drawn on one
 * canvas over the page that never takes clicks, and it only animates while
 * there are sparkles left. Off for touch screens and for reduced motion.
 */
export function SparkleTrail() {
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const element = canvas.current;
        const context = element?.getContext('2d');
        const fine = window.matchMedia('(pointer: fine)').matches;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!element || !context || !fine || still) return;

        const sparkles: Sparkle[] = [];
        let frame = 0;
        let last = { x: -100, y: -100 };
        let colors: string[] = [];

        // The theme can change while she's here, so its colours are read again
        // whenever a new trail starts.
        const readColors = () => {
            const style = getComputedStyle(document.documentElement);
            colors = ['--color-marigold', '--color-rose', '--color-ember'].map(
                (name) => style.getPropertyValue(name).trim() || '#ff8fb8',
            );
        };
        const resize = () => {
            const ratio = Math.min(window.devicePixelRatio, 2);
            element.width = window.innerWidth * ratio;
            element.height = window.innerHeight * ratio;
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
        };
        resize();

        const draw = (time: number) => {
            const now = time / 1000;
            context.clearRect(0, 0, window.innerWidth, window.innerHeight);
            for (let i = sparkles.length - 1; i >= 0; i--) {
                const s = sparkles[i]!;
                const age = (now - s.born) / LIFE;
                if (age >= 1) {
                    sparkles.splice(i, 1);
                    continue;
                }
                s.x += s.vx;
                s.y += s.vy;
                s.vy += 0.04;
                context.save();
                context.globalAlpha = 1 - age;
                context.translate(s.x, s.y);
                context.rotate(s.spin * age);
                context.fillStyle = s.color;
                context.font = `${s.size * (1 - age * 0.5)}px sans-serif`;
                context.textAlign = 'center';
                context.textBaseline = 'middle';
                context.fillText(s.glyph, 0, 0);
                context.restore();
            }
            frame = sparkles.length > 0 ? requestAnimationFrame(draw) : 0;
        };

        const move = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') return;
            const distance = Math.hypot(event.clientX - last.x, event.clientY - last.y);
            if (distance < 14) return;
            last = { x: event.clientX, y: event.clientY };
            if (!frame) readColors();
            if (sparkles.length >= MAX) sparkles.shift();
            const i = Math.floor(Math.random() * 1000);
            sparkles.push({
                x: event.clientX,
                y: event.clientY,
                vx: (Math.random() - 0.5) * 1.2,
                vy: (Math.random() - 0.5) * 1.2 - 0.4,
                born: performance.now() / 1000,
                glyph: GLYPHS[i % GLYPHS.length]!,
                size: 9 + Math.random() * 9,
                color: colors[i % colors.length]!,
                spin: (Math.random() - 0.5) * 4,
            });
            if (!frame) frame = requestAnimationFrame(draw);
        };

        window.addEventListener('pointermove', move, { passive: true });
        window.addEventListener('resize', resize);
        return () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <canvas
            ref={canvas}
            aria-hidden
            className="pointer-events-none fixed inset-0 z-[60] size-full"
        />
    );
}
