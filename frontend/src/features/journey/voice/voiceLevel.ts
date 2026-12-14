/**
 * How loud she is right now while recording, 0 to 1 (0 when not recording).
 * Written by the waveform every frame, read by the 3D microphone; a plain object so
 * it never causes re-renders.
 */
export const voiceLevel = { current: 0 };
