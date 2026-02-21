/// <reference lib="webworker" />

// Use relative path for scripts
importScripts('./lib/sql-wasm.js');

declare const initSqlJs: any;

let db: any = null;
let initPromise: Promise<any> | null = null;
const MAP_FILE_URL = './map.mbtiles';

async function broadcastProgress(progress: number, status: string) {
    const clients = await (self as any).clients.matchAll();
    clients.forEach((client: any) => {
        client.postMessage({ type: 'DB_PROGRESS', progress, status });
    });
}

async function initDb() {
    if (db) return db;
    if (initPromise) return initPromise;

    initPromise = (async () => {
        try {
            await broadcastProgress(0, 'Initializing Engine...');
            const SQL = await initSqlJs({
                locateFile: (file: string) => `./lib/${file}`
            });

            await broadcastProgress(1, 'Fetching Map Data...');
            const response = await fetch(MAP_FILE_URL);
            if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            
            const contentLength = response.headers.get('Content-Length');
            const total = contentLength ? parseInt(contentLength, 10) : 0;
            
            const reader = response.body!.getReader();
            let loaded = 0;
            const chunks = [];

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                chunks.push(value);
                loaded += value.length;
                if (total > 0) {
                    await broadcastProgress(Math.round((loaded / total) * 100), 'Downloading...');
                }
            }

            const allChunks = new Uint8Array(loaded);
            let offset = 0;
            for (const chunk of chunks) {
                allChunks.set(chunk, offset);
                offset += chunk.length;
            }
            db = new SQL.Database(allChunks);

            await broadcastProgress(100, 'Ready');
            return db;
        } catch (err: any) {
            console.error('SW: Init Failed', err);
            await broadcastProgress(-1, `Error: ${err.message}`);
            initPromise = null;
            throw err;
        }
    })();

    return initPromise;
}

self.addEventListener('install', (event: any) => event.waitUntil((self as any).skipWaiting()));
self.addEventListener('activate', (event: any) => event.waitUntil((self as any).clients.claim()));

self.addEventListener('fetch', (event: any) => {
    const url = new URL(event.request.url);
    if (url.pathname.includes('/offlinetiles/')) {
        event.respondWith(handleTileRequest(url));
    }
});

async function handleTileRequest(url: URL) {
    try {
        const database = await initDb();
        const parts = url.pathname.split('/');
        
        // Find index of 'offlinetiles' to get relative parts
        const idx = parts.indexOf('offlinetiles');
        const z = parseInt(parts[idx + 1]);
        const x = parseInt(parts[idx + 2]);
        const y = parseInt(parts[idx + 3].split('.')[0]);

        const tmsY = (Math.pow(2, z) - 1) - y;

        const stmt = database.prepare("SELECT tile_data FROM tiles WHERE zoom_level = :z AND tile_column = :x AND tile_row = :y");
        const result = stmt.getAsObject({ ':z': z, ':x': x, ':y': tmsY });
        stmt.free();

        if (result && result.tile_data) {
            const blob = new Blob([result.tile_data]);
            const ds = new (globalThis as any).DecompressionStream('gzip');
            const decompressedResponse = new Response(blob.stream().pipeThrough(ds));
            const finalBuffer = await decompressedResponse.arrayBuffer();

            return new Response(finalBuffer, {
                headers: {
                    'Content-Type': 'application/x-protobuf',
                    'Cache-Control': 'public, max-age=3600'
                }
            });
        }
        return new Response('Not Found', { status: 404 });
    } catch (err: any) {
        return new Response(`SW Error: ${err.message}`, { status: 500 });
    }
}
