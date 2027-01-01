import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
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

const readJson = async (file: string): Promise<Record<string, unknown>> =>
    JSON.parse(await readFile(file, 'utf8'));

async function writeManifest(): Promise<void> {
    const manifest = await readJson(path.join(STATIC_FILES, 'manifest.json'));
    const { version } = await readJson(path.join(PROJECT, 'package.json'));
    const content = JSON.stringify({ ...manifest, version }, null, 4);
    await writeFile(path.join(OUTPUT, 'manifest.json'), content);
}

await emptyOutput();
await cp(STATIC_FILES, OUTPUT, { recursive: true });
await writeManifest();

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
