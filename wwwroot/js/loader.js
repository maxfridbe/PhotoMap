"use strict";
// Service Worker Loader
if ('serviceWorker' in navigator) {
    const statusEl = document.getElementById('sw-status');
    const progressBar = document.getElementById('sw-progress-bar');
    const progressContainer = document.getElementById('sw-progress-container');
    // Listen for messages from the Service Worker
    navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data.type === 'DB_PROGRESS') {
            const percent = event.data.progress;
            const status = event.data.status;
            if (progressContainer && percent >= 0)
                progressContainer.style.display = 'block';
            if (progressBar && percent >= 0)
                progressBar.style.width = percent + '%';
            if (statusEl)
                statusEl.innerText = status + (percent >= 0 && percent < 100 ? ` (${percent}%)` : '');
            if (percent >= 100) {
                setTimeout(() => {
                    if (progressContainer)
                        progressContainer.style.display = 'none';
                }, 1000);
            }
        }
    });
    window.addEventListener('load', () => {
        // Use relative path for SW registration
        navigator.serviceWorker.register('sw.js').then(registration => {
            navigator.serviceWorker.ready.then(() => {
                const script = document.createElement('script');
                script.type = 'module';
                script.src = 'js/main.js';
                document.body.appendChild(script);
            });
        }).catch(err => {
            if (statusEl)
                statusEl.innerText = 'SW Registration Error: ' + err;
        });
    });
}
else {
    const statusEl = document.getElementById('sw-status');
    if (statusEl)
        statusEl.innerText = 'Service Workers not supported.';
}
