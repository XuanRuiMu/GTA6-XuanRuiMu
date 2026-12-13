import 基 from '../vite.config.ts';

export default {
  ...基,
  cacheDir: 'node_modules/.vite-u3',
  server: { ...基.server, hmr: false }
};
