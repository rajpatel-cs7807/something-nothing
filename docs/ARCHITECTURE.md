# Architecture

> This describes the **planned** structure. Update it as the code takes shape.

## Overview

A single-page static site. A full-screen WebGL canvas (React Three Fiber) sits behind or
alongside regular HTML sections. Scrolling and interactions drive the 3D scene and the UI
animations together.

```
Browser
 └── React app (Vite)
      ├── <Canvas>   3D world (React Three Fiber)
      │    └── scenes/      one component per 3D moment
      └── HTML overlay      text, buttons, mini games (sections/)
           └── GSAP + Lenis drive the scroll and timeline animations
```

## Folder structure (`frontend/`)

| Path | What goes there |
|------|-----------------|
| `public/` | Static files served as-is: models (`.glb`), textures, audio, favicon |
| `src/app/` | App entry, root layout, the main `<Canvas>` setup, providers |
| `src/scenes/` | 3D scene components (meshes, lights, cameras for each moment) |
| `src/components/` | Reusable pieces, both 3D (e.g. a floating heart) and UI (e.g. a button) |
| `src/sections/` | Page sections / story beats that combine UI and scenes |
| `src/hooks/` | Custom hooks (scroll progress, device quality tier, pointer, etc.) |
| `src/lib/` | Plain helpers: math, easing, constants, copy/text content |
| `src/styles/` | Global CSS, design tokens (colors, fonts) |
| `src/assets/` | Assets imported through the bundler (small images, SVGs, fonts) |

## Performance principles

- Lazy-load heavy scenes and models with `Suspense`, and show a fun loader meanwhile.
- Detect the device tier and lower the pixel ratio, shadows and effects on weak devices.
- Use compressed models (Draco/Meshopt) and textures (KTX2) when possible.
- Animate with `useFrame` and refs, not React state, so we never re-render every frame.
- Respect `prefers-reduced-motion`.
