import { defineConfig } from 'vite';

export default defineConfig(({ command, mode }) => ({
  define: { __LOCAL_DEMOS__: JSON.stringify(command === 'serve' || mode === 'demo') },
}));
