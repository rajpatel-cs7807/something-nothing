import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';

import { FONTS } from '../keepsakes/canvasText';

/**
 * A short word floating in the 3D world, drawn once onto a small canvas (in the
 * page's handwriting font) and shown as a sprite that always faces the camera.
 * Unlike an HTML overlay it hides, scales and fades with whatever it sits in.
 */
export function TextSprite({
    text,
    color,
    height = 0.42,
    position,
    opacity = 1,
}: {
    text: string;
    color: string;
    /** Height of the lettering in world units. */
    height?: number;
    position: [number, number, number];
    opacity?: number;
}) {
    const { texture, aspect } = useMemo(() => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        const font = `600 96px ${FONTS.hand}`;
        let width = 256;
        if (context) {
            context.font = font;
            width = Math.ceil(context.measureText(text).width) + 48;
        }
        canvas.width = width;
        canvas.height = 128;
        if (context) {
            context.font = font;
            context.fillStyle = color;
            context.textBaseline = 'middle';
            context.fillText(text, 24, 68);
        }
        const map = new CanvasTexture(canvas);
        map.colorSpace = SRGBColorSpace;
        return { texture: map, aspect: width / 128 };
    }, [text, color]);

    useEffect(() => () => texture.dispose(), [texture]);

    return (
        <sprite position={position} scale={[height * aspect, height, 1]}>
            <spriteMaterial
                map={texture}
                transparent
                opacity={opacity}
                depthWrite={false}
                toneMapped={false}
            />
        </sprite>
    );
}
