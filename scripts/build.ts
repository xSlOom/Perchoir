import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { context } from 'esbuild';

const PROJECT = path.resolve(import.meta.dirname, '..');
const STATIC_FILES = path.join(PROJECT, 'public');
const OUTPUT = path.join(PROJECT, 'extension');
const isWatching = process.argv.includes('--watch');

async function emptyOutput(): Promise<void> {
    await mkdir(OUTPUT, { recursive: true });
    for (const name of await readdir(OUTPUT)) {
        await rm(path.join(OUTPUT, name), { recursive: true });
    }
}

await emptyOutput();
await cp(STATIC_FILES, OUTPUT, { recursive: true });

const bundler = await context({
    absWorkingDir: PROJECT,
    entryPoints: {
        page: 'src/page/main.ts',
        content: 'src/content/main.ts',
        background: 'src/background/downloads.ts',
        'popup/popup': 'src/popup/popup.ts'
    },
    outdir: OUTPUT,
    bundle: true,
    format: 'iife',
    target: 'chrome120',
    charset: 'utf8',
    logLevel: 'info'
});

await bundler.rebuild();
console.log('Extension built in extension/');
if (isWatching) await bundler.watch();
else await bundler.dispose();
