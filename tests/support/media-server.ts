import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';

function createCertificate() {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'perchoir-'));
    const keyFile = path.join(folder, 'key');
    const certFile = path.join(folder, 'cert');
    const options = [
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-days',
        '1',
        '-subj',
        '/CN=test'
    ];
    execFileSync('openssl', ['req', ...options, '-keyout', keyFile, '-out', certFile], {
        stdio: 'ignore'
    });
    const certificate = { key: fs.readFileSync(keyFile), cert: fs.readFileSync(certFile) };
    fs.rmSync(folder, { recursive: true, force: true });
    return certificate;
}

export type MediaServer = Awaited<ReturnType<typeof startMediaServer>>;

export async function startMediaServer() {
    const requestedUrls: string[] = [];
    const state = { isSlow: false };

    function answer(request: IncomingMessage, response: ServerResponse): void {
        const url = request.url ?? '';
        requestedUrls.push(`${request.headers.host}${url}`);
        const headers = { 'content-type': 'application/octet-stream' };
        if (state.isSlow) {
            response.writeHead(200, { ...headers, 'content-length': 9_000_000 });
            response.write('x'.repeat(5000));
        } else if (url.includes('BBB') && url.includes('orig')) {
            response.writeHead(404);
            response.end();
        } else {
            response.writeHead(200, headers);
            response.end('data');
        }
    }

    const server = https.createServer(createCertificate(), answer);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;

    return {
        requestedUrls,
        browserArgs: [
            '--ignore-certificate-errors',
            `--host-resolver-rules=MAP *.twimg.com 127.0.0.1:${port}`
        ],
        slowDown: () => {
            state.isSlow = true;
        },
        close: () => {
            server.close();
            server.closeAllConnections();
        }
    };
}
