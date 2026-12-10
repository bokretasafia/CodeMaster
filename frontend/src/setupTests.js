import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'util';

// jsdom (jest 27) lacks these; react-router 7 needs them.
if (!global.TextEncoder) { global.TextEncoder = TextEncoder; global.TextDecoder = TextDecoder; }
