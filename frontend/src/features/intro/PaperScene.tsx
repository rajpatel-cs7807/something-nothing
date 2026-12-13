import { useEffect, useRef } from 'react';
import {
    AmbientLight,
    DirectionalLight,
    DoubleSide,
    Group,
    Mesh,
    MeshStandardMaterial,
    PerspectiveCamera,
    PlaneGeometry,
    Scene,
    WebGLRenderer,
} from 'three';

/**
 * The welcome screen's 3D backdrop: a handful of soft paper ribbons drifting
 * slowly and leaning gently toward the pointer.
 *
 * Written against plain three.js (named imports only) rather than a React
 * renderer, so the bundler can drop everything this tiny scene doesn't use.
 * Cheap by design: no models, textures or post-processing; pixel ratio capped
 * at 1.5; the render loop stops whenever the tab is hidden or the canvas is
 * off-screen. Loaded lazily, only on devices that pass `canRender3D()`.
 */

interface RibbonConfig {
    color: string;
    position: [number, number, number];
    rotation: number;
    width: number;
    waves: number;
    amplitude: number;
    speed: number;
    phase: number;
}

// Hand-placed so the composition frames the centred text instead of covering it.
const RIBBONS: RibbonConfig[] = [
    {
        color: '#EFD3CB',
        position: [-3.4, 1.7, -1.0],
        rotation: 0.35,
        width: 4.2,
        waves: 1.6,
        amplitude: 0.28,
        speed: 0.22,
        phase: 0.0,
    },
    {
        color: '#B9AAD4',
        position: [3.3, 1.9, -1.6],
        rotation: -0.5,
        width: 3.6,
        waves: 2.0,
        amplitude: 0.24,
        speed: 0.18,
        phase: 1.2,
    },
    {
        color: '#C48A8A',
        position: [-3.0, -1.9, -0.6],
        rotation: -0.25,
        width: 3.8,
        waves: 1.4,
        amplitude: 0.3,
        speed: 0.2,
        phase: 2.1,
    },
    {
        color: '#F2E8D9',
        position: [3.6, -1.5, -0.4],
        rotation: 0.42,
        width: 4.4,
        waves: 1.8,
        amplitude: 0.26,
        speed: 0.24,
        phase: 3.0,
    },
    {
        color: '#7A2E45',
        position: [0.4, -2.7, -2.4],
        rotation: 0.08,
        width: 3.2,
        waves: 2.2,
        amplitude: 0.2,
        speed: 0.16,
        phase: 4.2,
    },
    {
        color: '#EFD3CB',
        position: [0.9, 2.8, -2.8],
        rotation: -0.12,
        width: 3.0,
        waves: 1.5,
        amplitude: 0.22,
        speed: 0.2,
        phase: 5.1,
    },
];

/** A long, thin plane bent into a gentle wave, like a strip of folded paper. */
function createRibbon(config: RibbonConfig): Mesh {
    const geometry = new PlaneGeometry(config.width, 0.55, 64, 1);
    const position = geometry.attributes.position!;
    for (let i = 0; i < position.count; i++) {
        position.setZ(i, Math.sin(position.getX(i) * config.waves) * config.amplitude);
    }
    geometry.computeVertexNormals();

    const material = new MeshStandardMaterial({
        color: config.color,
        roughness: 0.85,
        side: DoubleSide,
    });
    const mesh = new Mesh(geometry, material);
    mesh.position.set(...config.position);
    return mesh;
}

export default function PaperScene() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const renderer = new WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true,
            powerPreference: 'low-power',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

        const scene = new Scene();
        const camera = new PerspectiveCamera(45, 1, 0.1, 50);
        camera.position.z = 6;

        scene.add(new AmbientLight('#ffffff', 1.15));
        const sun = new DirectionalLight('#fff4ea', 1.4);
        sun.position.set(3, 4, 5);
        scene.add(sun);

        const rig = new Group();
        const ribbons = RIBBONS.map((config) => ({ config, mesh: createRibbon(config) }));
        ribbons.forEach(({ mesh }) => rig.add(mesh));
        scene.add(rig);

        // Match the canvas size to its container.
        const resize = () => {
            const { clientWidth: width, clientHeight: height } = canvas;
            if (width === 0 || height === 0) return;
            renderer.setSize(width, height, false);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
        };
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(canvas);
        resize();

        // Pointer position in -1..1, tracked on the window because the text sits on top.
        const pointer = { x: 0, y: 0 };
        const onPointerMove = (event: PointerEvent) => {
            pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
            pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
        };
        window.addEventListener('pointermove', onPointerMove, { passive: true });

        // Render loop that only runs while visible.
        let frame = 0;
        let last = performance.now();
        let elapsed = 0;
        let onScreen = true;

        const tick = (now: number) => {
            const delta = Math.min((now - last) / 1000, 0.1);
            last = now;
            elapsed += delta;

            for (const { config, mesh } of ribbons) {
                const t = elapsed * config.speed + config.phase;
                mesh.position.y = config.position[1] + Math.sin(t) * 0.18;
                mesh.rotation.z = config.rotation + Math.sin(t * 0.7) * 0.06;
                mesh.rotation.x = Math.sin(t * 0.5) * 0.25;
            }
            const ease = Math.min(1, delta * 1.5);
            rig.rotation.y += (pointer.x * 0.12 - rig.rotation.y) * ease;
            rig.rotation.x += (pointer.y * 0.08 - rig.rotation.x) * ease;

            renderer.render(scene, camera);
            frame = requestAnimationFrame(tick);
        };

        const start = () => {
            if (frame || document.hidden || !onScreen) return;
            last = performance.now();
            frame = requestAnimationFrame(tick);
        };
        const stop = () => {
            cancelAnimationFrame(frame);
            frame = 0;
        };
        const onVisibility = () => (document.hidden ? stop() : start());
        document.addEventListener('visibilitychange', onVisibility);

        const intersection = new IntersectionObserver(([entry]) => {
            onScreen = entry?.isIntersecting ?? true;
            if (onScreen) start();
            else stop();
        });
        intersection.observe(canvas);
        start();

        return () => {
            stop();
            intersection.disconnect();
            resizeObserver.disconnect();
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('pointermove', onPointerMove);
            for (const { mesh } of ribbons) {
                mesh.geometry.dispose();
                (mesh.material as MeshStandardMaterial).dispose();
            }
            renderer.dispose();
        };
    }, []);

    return <canvas ref={canvasRef} className="block size-full" />;
}
