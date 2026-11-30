import { defineConfig } from 'vitest/config';

// Pure unit tests do not need to start the Workers development runtime.
export default defineConfig({ test: { environment: 'node' } });
