import { defineConfig } from 'electron-vite'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import injectProcessEnvPlugin from 'rollup-plugin-inject-process-env'
import { nodePolyfills } from 'vite-plugin-node-polyfills'
import { CSP_META } from './src/shared/csp'

// The production page carries its own policy, so it applies however the file
// is loaded. The dev server gets its policy from the main process instead.
const cspMetaPlugin = {
  name: 'zond-csp-meta',
  apply: 'build' as const,
  transformIndexHtml: (html: string) =>
    html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP_META}" />`),
}

export default defineConfig({
  main: {
    resolve: { tsconfigPaths: true },
    build: {
      outDir: 'node_modules/.dev/main',
      rolldownOptions: {
        input: {
          index: resolve(__dirname, 'src/main/index.ts'),
        },
      },
    },
  },

  preload: {
    resolve: { tsconfigPaths: true },
    build: {
      outDir: 'node_modules/.dev/preload',
      rolldownOptions: {
        input: {
          index: resolve(__dirname, 'src/preload/index.ts'),
        },
      },
    },
  },

  renderer: {
    define: {
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
      'process.platform': JSON.stringify(process.platform),
    },

    server: {
      port: 5173,
    },

    plugins: [
      cspMetaPlugin,
      tailwindcss(),
      vue(),
      nodePolyfills({
        include: ['buffer', 'events', 'stream', 'util'],
        globals: { Buffer: true, process: true },
        protocolImports: true,
      }),
    ],

    root: resolve(__dirname, 'src/renderer'),

    esbuild: { drop: process.env.NODE_ENV === 'development' ? [] : ['console', 'debugger'] },

    build: {
      outDir: 'node_modules/.dev/renderer',
      // Diagnostic output never ships.
      minify: 'esbuild',
      rolldownOptions: {
        plugins: [
          injectProcessEnvPlugin({
            NODE_ENV: 'production',
            platform: process.platform,
          }, { exclude: '**/*.cjs' }),
        ],
        input: {
          index: resolve(__dirname, 'src/renderer/index.html'),
        },
      },
    },

    assetsInclude: ['**/*.mp4'],

    resolve: {
      tsconfigPaths: true,
      alias: {
        '@': resolve(__dirname, 'src/renderer'),
        '@public': resolve(__dirname, 'public'),
      },
    },
  },
})
