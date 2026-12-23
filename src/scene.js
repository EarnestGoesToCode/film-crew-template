// Film entry point. Replace this one adapter for the next production.
// The independent calibration scene and its reference images stay unchanged.
import { drawSample } from '../benchmark/orrery.js';
import { FPS, DURATION } from './film.js';
import { shutter } from './shutter.js';

export { FPS, FRAMES, DURATION } from './film.js';
export const WIDTH = 1280;
export const HEIGHT = 720;
export const renderFrame = shutter((buf, frame) => drawSample(buf, frame / FPS / DURATION));
