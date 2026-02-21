# PhotoMap

A self-hosted, offline-capable photo mapping application powered by .NET 10, MapLibre GL JS, and SQLite WASM.

**Live Demo (Offline Mode): [https://maxfridbe.github.io/PhotoMap/wwwroot/offline.html](https://maxfridbe.github.io/PhotoMap/wwwroot/offline.html)**

PhotoMap provides a dual-mode experience: a high-performance **Hosted Mode** using a .NET backend and a **Serverless Offline Mode** that runs entirely in the browser using Service Workers and SQL.js.

## Features

- **Embedded Map Database**: Includes a 20MB Natural Earth vector map embedded directly in the application.
- **Hosted Mode**: A .NET 10 Kestrel server serving vector tiles directly from an MBTiles (SQLite) database.
- **Offline Mode**: A Service Worker-based architecture that uses WebAssembly (SQL.js) to query the map database in-browser—perfect for GitHub Pages.
- **TypeScript Core**: Frontend logic is written in TypeScript with manual type definitions for MapLibre.
- **Dynamic UI**: A 50/50 split view with a photo gallery/details sidebar and an interactive map.

## Project Structure

- `wwwsrc/`: TypeScript source files.
  - `main.ts`: Primary map and UI logic.
  - `sw.ts`: Service Worker for offline tile interception.
  - `loader.ts`: Safe Service Worker registration logic.
- `wwwroot/`: Static assets and compiled JavaScript.
  - `index.html`: Hosted mode entry point (requires .NET).
  - `offline.html`: Serverless entry point (works on static hosts).
  - `map.mbtiles`: The map database file.
- `Program.cs`: .NET 10 backend logic and tile API.
- `map.mbtiles`: The master map database (embedded in DLL).

## Getting Started

### Prerequisites
- .NET 10 SDK
- TypeScript Compiler (`tsc`)

### Build
Run the provided build script to compile TypeScript and the .NET project:
```bash
./build.sh
```

### Running

#### 1. Hosted Mode (Full Backend)
This mode is best for local development or private server hosting.
```bash
./run.sh
```
Visit: `http://localhost:8082/index.html`

#### 2. Offline Mode (Static Hosting)
This mode allows you to host the `wwwroot` folder on any static provider (GitHub Pages, Netlify).
You can test this locally using a simple static server:
```bash
npx http-server wwwroot
```
Visit: `http://localhost:8080/offline.html`

---

## How It Works

### .NET Tile Server
The backend uses `Microsoft.Data.Sqlite` to read compressed vector tiles from the MBTiles file. It performs a TMS-to-XYZ coordinate flip and serves the raw PBF data with a `gzip` encoding header.

```csharp
app.MapGet("/tiles/{z}/{x}/{y}.pbf", async (int z, int x, int y, HttpContext context) => {
    // ... SQLite query logic ...
    context.Response.Headers.ContentEncoding = "gzip";
    return Results.File(bytes, "application/x-protobuf");
});
```

### Service Worker Tile Interception
In offline mode, `sw.js` intercepts requests to `/offlinetiles/`. It fetches the `map.mbtiles` file once, loads it into a WASM-powered SQLite instance, and decompressess tiles using the `DecompressionStream` API before handing them to the map.

```typescript
// sw.ts snippet
self.addEventListener('fetch', (event) => {
    if (url.pathname.startsWith('/offlinetiles/')) {
        event.respondWith(handleTileRequest(url));
    }
});
```

## Deployment to GitHub Pages

1. Build the project to ensure `wwwroot` is populated.
2. Push the contents of the `wwwroot` folder to your `gh-pages` branch.
3. Access your map at `https://<username>.github.io/PhotoMap/offline.html`.
