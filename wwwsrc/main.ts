import type * as MapLibre from './types/maplibre-gl.d.ts';

// maplibregl is provided globally by the script tag in index.html
declare const maplibregl: typeof MapLibre;

interface Photo {
    id: number;
    name: string;
    lat: number;
    lng: number;
    date: string;
}

// Determine tile path based on page and current location (supporting subpaths)
const isOfflinePage = window.location.pathname.includes('offline.html');
const tilePath = isOfflinePage ? '/offlinetiles' : '/tiles';

// Calculate base path (everything before index.html or offline.html)
const pathParts = window.location.pathname.split('/');
pathParts.pop(); // Remove filename
const baseDir = pathParts.join('/');
const fullTilePath = window.location.origin + baseDir + tilePath;

const map = new maplibregl.Map({
    container: 'map',
    style: {
        version: 8,
        sources: {
            'naturalearth': {
                type: 'vector',
                tiles: [fullTilePath + '/{z}/{x}/{y}.pbf'],
                minzoom: 0,
                maxzoom: 7
            }
        },
        layers: [
            {
                id: 'background',
                type: 'background',
                paint: { 'background-color': '#f8f4f0' }
            },
            {
                id: 'water',
                type: 'fill',
                source: 'naturalearth',
                'source-layer': 'water',
                paint: { 'fill-color': '#aacae9' }
            },
            {
                id: 'admin-country',
                type: 'line',
                source: 'naturalearth',
                'source-layer': 'admin',
                filter: ['all', ['<=', 'admin_level', 2]],
                paint: { 
                    'line-color': '#444', 
                    'line-width': 1.2
                }
            },
            {
                id: 'admin-state',
                type: 'line',
                source: 'naturalearth',
                'source-layer': 'admin',
                filter: ['all', ['>', 'admin_level', 2]],
                paint: { 
                    'line-color': '#888', 
                    'line-width': 0.6,
                    'line-dasharray': [2, 1]
                }
            },
            {
                id: 'country-labels',
                type: 'symbol',
                source: 'naturalearth',
                'source-layer': 'country_label',
                layout: {
                    'text-field': '{name}',
                    'text-size': 12,
                    'text-transform': 'uppercase'
                },
                paint: { 
                    'text-color': '#666',
                    'text-halo-color': 'rgba(255,255,255,0.8)',
                    'text-halo-width': 1
                }
            },
            {
                id: 'place-labels',
                type: 'symbol',
                source: 'naturalearth',
                'source-layer': 'place_label',
                layout: {
                    'text-field': '{name}',
                    'text-size': 11
                },
                paint: { 
                    'text-color': '#333',
                    'text-halo-color': 'rgba(255,255,255,0.8)',
                    'text-halo-width': 1
                }
            }
        ]
    },
    center: [0, 20],
    zoom: 1.5
});

function showPhotoDetails(photo: Photo): void {
    const content = document.getElementById('details-content');
    if (!content) return;

    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${photo.lat},${photo.lng}`;
    
    content.innerHTML = `
        <div class="photo-detail-label">Filename</div>
        <div class="photo-detail-value">${photo.name}</div>
        
        <div class="photo-detail-label">Date Taken</div>
        <div class="photo-detail-value">${photo.date}</div>
        
        <div class="photo-detail-label">Coordinates</div>
        <div class="photo-detail-value">${photo.lat.toFixed(4)}, ${photo.lng.toFixed(4)}</div>
        
        <a href="${mapsUrl}" target="_blank" class="maps-btn">Open in Google Maps</a>
    `;
}

function addRandomMarkers(count: number): void {
    const photoCountEl = document.getElementById('photo-count');
    
    for (let i = 0; i < count; i++) {
        const lng = (Math.random() * 360) - 180;
        const lat = (Math.random() * 130) - 60;
        
        const date = new Date(Date.now() - Math.random() * 5 * 365 * 24 * 60 * 60 * 1000)
                        .toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

        const photo: Photo = {
            id: i + 1,
            name: `IMG_${1000 + i}.JPG`,
            lat: lat,
            lng: lng,
            date: date
        };

        const el = document.createElement('div');
        el.className = 'marker';
        el.addEventListener('click', (e) => {
            e.stopPropagation();
            showPhotoDetails(photo);
        });

        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
        const popupHtml = `
            <div style="font-family:sans-serif">
                <strong>${photo.name}</strong><br>
                ${photo.date}<br>
                <a href="${mapsUrl}" target="_blank" class="maps-btn" style="color:white; display:block; text-align:center;">View on Maps</a>
            </div>
        `;

        new maplibregl.Marker({ element: el })
            .setLngLat([lng, lat])
            .setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(popupHtml))
            .addTo(map);
    }
    if (photoCountEl) {
        photoCountEl.innerText = `Total Photos: ${count}`;
    }
}

map.on('load', () => {
    addRandomMarkers(50);
});
