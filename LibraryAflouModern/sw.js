// Service Worker for Library Aflou PWA
// Version: 1.0.0

const CACHE_NAME = 'library-aflou-v1';
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/offline.html',
    '/manifest.json',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap',
    'https://unpkg.com/feather-icons@4.29.2/dist/feather.min.js'
];

const CACHE_STRATEGIES = {
    // Cache first for static assets
    static: 'cache-first',
    // Network first for API calls (when backend exists)
    api: 'network-first',
    // Stale while revalidate for HTML pages
    html: 'stale-while-revalidate'
};

// Install event - cache static assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[SW] Caching static assets');
                return cache.addAll(STATIC_ASSETS.map(url => {
                    return new Request(url, { credentials: 'same-origin' });
                })).catch(err => {
                    console.warn('[SW] Some assets failed to cache:', err);
                    // Continue even if some external resources fail
                    return Promise.allSettled(
                        STATIC_ASSETS.map(url => cache.add(new Request(url, { credentials: 'same-origin' })))
                    );
                });
            })
            .then(() => self.skipWaiting())
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames
                        .filter((name) => name !== CACHE_NAME)
                        .map((name) => {
                            console.log('[SW] Deleting old cache:', name);
                            return caches.delete(name);
                        })
                );
            })
            .then(() => self.clients.claim())
    );
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    
    // Skip non-GET requests
    if (request.method !== 'GET') {
        return;
    }
    
    // Skip chrome-extension and other non-http(s) schemes
    if (!url.protocol.startsWith('http')) {
        return;
    }
    
    // Determine caching strategy based on request type
    const isStaticAsset = STATIC_ASSETS.some(asset => request.url.includes(asset)) ||
                          request.destination === 'script' ||
                          request.destination === 'style' ||
                          request.destination === 'image' ||
                          request.destination === 'font' ||
                          url.hostname === 'fonts.googleapis.com' ||
                          url.hostname === 'fonts.gstatic.com' ||
                          url.hostname === 'unpkg.com';
    
    const isHTML = request.destination === 'document' ||
                   request.headers.get('accept')?.includes('text/html');
    
    const isAPI = url.pathname.startsWith('/api/') || url.pathname.includes('/graphql');
    
    if (isStaticAsset) {
        event.respondWith(cacheFirst(request));
    } else if (isHTML) {
        event.respondWith(staleWhileRevalidate(request));
    } else if (isAPI) {
        event.respondWith(networkFirst(request));
    } else {
        // Default: network first
        event.respondWith(networkFirst(request));
    }
});

// Cache First Strategy - for static assets
async function cacheFirst(request) {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
        return cachedResponse;
    }
    
    try {
        const networkResponse = await fetch(request);
        if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }
        return networkResponse;
    } catch (error) {
        console.error('[SW] Cache first failed:', error);
        // Return offline fallback for images
        if (request.destination === 'image') {
            return new Response('', { status: 404, statusText: 'Offline' });
        }
        throw error;
    }
}

// Stale While Revalidate - for HTML pages
async function staleWhileRevalidate(request) {
    const cachedResponse = await caches.match(request);
    
    const fetchPromise = fetch(request)
        .then((networkResponse) => {
            if (networkResponse.ok) {
                const cache = caches.open(CACHE_NAME);
                cache.then(c => c.put(request, networkResponse.clone()));
            }
            return networkResponse;
        })
        .catch(() => cachedResponse); // Fallback to cache if network fails
    
    return cachedResponse || fetchPromise;
}

// Network First Strategy - for API calls
async function networkFirst(request) {
    try {
        const networkResponse = await fetch(request);
        if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }
        return networkResponse;
    } catch (error) {
        console.log('[SW] Network failed, trying cache:', error);
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        // Return offline response for API calls
        return new Response(
            JSON.stringify({ error: 'Offline', message: 'لا يوجد اتصال بالإنترنت' }),
            {
                status: 503,
                headers: { 'Content-Type': 'application/json' }
            }
        );
    }
}

// Background sync for form submissions (when online)
self.addEventListener('sync', (event) => {
    if (event.tag === 'membership-form') {
        event.waitUntil(syncMembershipForms());
    }
});

async function syncMembershipForms() {
    // In a real implementation, this would sync pending form submissions
    // stored in IndexedDB when the user comes back online
    console.log('[SW] Background sync for membership forms');
}

// Push notifications (for future use)
self.addEventListener('push', (event) => {
    if (!event.data) return;
    
    const data = event.data.json();
    const options = {
        body: data.body || 'لديك إشعار جديد من مكتبة آفلو',
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-72.png',
        dir: 'rtl',
        lang: 'ar',
        vibrate: [200, 100, 200],
        data: data.url ? { url: data.url } : {},
        actions: [
            { action: 'open', title: 'فتح' },
            { action: 'close', title: 'إغلاق' }
        ]
    };
    
    event.waitUntil(
        self.registration.showNotification(data.title || 'مكتبة آفلو', options)
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    
    if (event.action === 'open' || !event.action) {
        const url = event.notification.data?.url || '/';
        event.waitUntil(
            clients.matchAll({ type: 'window' }).then((windowClients) => {
                // Check if there's already a window open
                for (const client of windowClients) {
                    if (client.url === url && 'focus' in client) {
                        return client.focus();
                    }
                }
                // Open new window
                return clients.openWindow(url);
            })
        );
    }
});

// Periodic background sync (for future agenda updates)
self.addEventListener('periodicsync', (event) => {
    if (event.tag === 'update-agenda') {
        event.waitUntil(updateAgendaCache());
    }
});

async function updateAgendaCache() {
    // In production, fetch updated agenda from API
    console.log('[SW] Periodic sync: updating agenda cache');
}

// Message handling from main thread
self.addEventListener('message', (event) => {
    if (event.data === 'skipWaiting') {
        self.skipWaiting();
    }
    
    if (event.data === 'getCacheSize') {
        getCacheSize().then(size => {
            event.ports[0].postMessage({ cacheSize: size });
        });
    }
});

async function getCacheSize() {
    const cache = await caches.open(CACHE_NAME);
    const keys = await cache.keys();
    let totalSize = 0;
    for (const request of keys) {
        const response = await cache.match(request);
        if (response) {
            const blob = await response.blob();
            totalSize += blob.size;
        }
    }
    return totalSize;
}

console.log('[SW] Service Worker loaded');