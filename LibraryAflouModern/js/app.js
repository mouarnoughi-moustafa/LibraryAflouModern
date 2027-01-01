/**
 * Library Aflou Modern - Main Application JavaScript
 * مكتبة المطالعة العمومية – ملحقة الشهيد شريط محمد – آفلو
 * Version: 2.0.0 (Phase 2 - Modular Architecture)
 */

// ========================================
// Configuration & Constants
// ========================================
const CONFIG = {
    apiBaseUrl: '/api', // Future backend integration
    cacheVersion: 'v2',
    dataFiles: {
        books: 'data/books.json',
        events: 'data/events.json',
        stats: 'data/collection_stats.json'
    },
    toastDuration: 5000,
    animationDuration: 300
};

// ========================================
// State Management
// ========================================
const state = {
    theme: 'light',
    currentFilter: 'all',
    searchQuery: '',
    currentPage: 1,
    pageSize: 48,
    filteredBooks: [],
    allBooks: [],
    allEvents: [],
    allStats: [],
    isLoggedIn: false,
    lastFocusedElement: null,
    isModalOpen: false
};

// ========================================
// DOM Elements Cache
// ========================================
const elements = {};

// ========================================
// Utility Functions
// ========================================

/**
 * Normalize Arabic text for search comparison
 * - Unifies hamza variants (أ/إ/آ → ا)
 * - Unifies ta marbuta (ة → ه)
 * - Unifies ya variants (ى → ي)
 * - Removes diacritics/tashkeel
 * - Trims and lowercases
 */
function normalizeArabic(text) {
    if (!text) return '';
    return text
        .replace(/[أإآ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي')
        .replace(/[\u064B-\u065F\u0670]/g, '') // Remove diacritics
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Debounce function for search input
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Format date for Arabic locale
 */
function formatEventDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ar-DZ', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

/**
 * Get status label in Arabic
 */
function getStatusLabel(status) {
    const labels = {
        available: 'متاح',
        borrowed: 'معار',
        reserved: 'محجوز'
    };
    return labels[status] || status;
}

/**
 * Get category label (handles both English keys and Arabic values)
 */
function getCategoryLabel(category) {
    const labels = {
        literature: 'أدب ورواية',
        science: 'علوم وتقنية',
        history: 'تاريخ وجغرافيا',
        children: 'أطفال وناشئة',
        religion: 'علوم دينية',
        arts: 'فنون وثقافة',
        student: 'طالب جامعي',
        researcher: 'باحث',
        employee: 'موظف',
        retired: 'متقاعد',
        student_school: 'تلميذ',
        child: 'طفل',
        other: 'أخرى',
        'أدب ورواية': 'أدب ورواية',
        'علوم وتقنية': 'علوم وتقنية',
        'تاريخ وجغرافيا': 'تاريخ وجغرافيا',
        'أطفال وناشئة': 'أطفال وناشئة',
        'علوم دينية': 'علوم دينية',
        'فنون وثقافة': 'فنون وثقافة'
    };
    return labels[category] || category;
}

// ========================================
// Data Loading
// ========================================


function getCoverColor(category) {
    const palette = [
        'linear-gradient(135deg, #1E293B, #0D9488)',
        'linear-gradient(135deg, #0D9488, #14B8A6)',
        'linear-gradient(135deg, #065F46, #047857)',
        'linear-gradient(135deg, #1E3A8A, #2563EB)',
        'linear-gradient(135deg, #7C3AED, #8B5CF6)',
        'linear-gradient(135deg, #92400E, #D97706)',
        'linear-gradient(135deg, #0891B2, #06B6D4)',
        'linear-gradient(135deg, #374151, #1F2937)'
    ];
    let hash = 0;
    const str = String(category || '');
    for (let i = 0; i < str.length; i++) {
        hash = (hash * 31 + str.charCodeAt(i)) % palette.length;
    }
    return palette[Math.abs(hash) % palette.length];
}

function populateCategorySelect() {
    const select = elements.categorySelect;
    if (!select) return;
    const counts = {};
    state.allBooks.forEach(b => {
        const cat = b.category || 'أخرى';
        counts[cat] = (counts[cat] || 0) + 1;
    });
    const sorted = Object.keys(counts).sort((a, b) => a.localeCompare(b, 'ar'));
    select.innerHTML = `<option value="all">جميع التخصصات (${state.allBooks.length.toLocaleString('en-US')} كتاب)</option>` +
        sorted.map(cat => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)} (${counts[cat]})</option>`).join('');
}

function renderPagination(totalPages) {
    const pag = elements.catalogPagination;
    if (!pag) return;
    if (totalPages <= 1) {
        pag.innerHTML = '';
        return;
    }
    const prevDisabled = state.currentPage <= 1 ? 'disabled' : '';
    const nextDisabled = state.currentPage >= totalPages ? 'disabled' : '';
    pag.innerHTML = `
        <button class="filter-btn" id="prevPageBtn" ${prevDisabled} style="padding: 8px 18px; cursor: pointer;">السابق</button>
        <span style="color: var(--text-secondary, #64748b); font-weight: 600;">صفحة ${state.currentPage} من ${totalPages}</span>
        <button class="filter-btn" id="nextPageBtn" ${nextDisabled} style="padding: 8px 18px; cursor: pointer;">التالي</button>
    `;
    document.getElementById('prevPageBtn')?.addEventListener('click', () => {
        if (state.currentPage > 1) {
            state.currentPage--;
            renderBooks();
            document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
        }
    });
    document.getElementById('nextPageBtn')?.addEventListener('click', () => {
        if (state.currentPage < totalPages) {
            state.currentPage++;
            renderBooks();
            document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
        }
    });
}

/**
 * Load JSON data from files
 */
async function loadData() {
    try {
        const [booksResponse, eventsResponse, statsResponse] = await Promise.all([
            fetch(CONFIG.dataFiles.books).catch(() => null),
            fetch(CONFIG.dataFiles.events).catch(() => null),
            fetch(CONFIG.dataFiles.stats).catch(() => null)
        ]);

        if (booksResponse && booksResponse.ok) {
            state.allBooks = await booksResponse.json();
        } else if (typeof BOOKS_DATA !== 'undefined') {
            state.allBooks = BOOKS_DATA;
        }

        if (eventsResponse && eventsResponse.ok) {
            state.allEvents = await eventsResponse.json();
        }

        if (statsResponse && statsResponse.ok) {
            state.allStats = await statsResponse.json();
        } else if (typeof COLLECTION_STATS_DATA !== 'undefined') {
            state.allStats = COLLECTION_STATS_DATA;
        }

        state.filteredBooks = [...state.allBooks];
        populateCategorySelect();
        renderBooks();

        console.log('[App] Data loaded:', state.allBooks.length, 'books,', state.allEvents.length, 'events,', state.allStats.length, 'stats');
        return true;
    } catch (error) {
        console.error('[App] Data loading failed:', error);
        if (typeof BOOKS_DATA !== 'undefined') state.allBooks = BOOKS_DATA;
        if (typeof COLLECTION_STATS_DATA !== 'undefined') state.allStats = COLLECTION_STATS_DATA;
        state.filteredBooks = [...state.allBooks];
        populateCategorySelect();
        renderBooks();
        return true;
    }
}

// ========================================
// Theme Management
// ========================================

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    state.theme = theme;
    feather.replace();
}

function toggleTheme() {
    applyTheme(state.theme === 'light' ? 'dark' : 'light');
}

function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    applyTheme(savedTheme);
}

// ========================================
// Rendering Functions
// ========================================

/**
 * Filter and render books based on search query and category filter
 */

/**
 * Set category filter and scroll to catalog
 */
function setCategoryFilter(category) {
    state.currentFilter = category;
    state.searchQuery = '';
    const select = elements.categorySelect;
    if (select) {
        select.value = category;
    }
    filterAndRenderBooks();
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
}

function filterAndRenderBooks() {
    const normalizedSearch = normalizeArabic(state.searchQuery);

    state.filteredBooks = state.allBooks.filter(book => {
        const normalizedTitle = normalizeArabic(book.title || '');
        const normalizedAuthor = normalizeArabic(book.author || '');
        const normalizedCategory = normalizeArabic(book.category || '');
        const normalizedDdc = String(book.ddc || '').toLowerCase();
        const normalizedPublisher = normalizeArabic(book.publisher || '');
        const isbnStr = String(book.isbn || '');

        const matchesSearch = !normalizedSearch ||
            normalizedTitle.includes(normalizedSearch) ||
            normalizedAuthor.includes(normalizedSearch) ||
            normalizedDdc.includes(normalizedSearch) ||
            normalizedPublisher.includes(normalizedSearch) ||
            isbnStr.includes(normalizedSearch) ||
            normalizedCategory.includes(normalizedSearch);

        const matchesFilter = state.currentFilter === 'all' || book.category === state.currentFilter;

        return matchesSearch && matchesFilter;
    });

    state.currentPage = 1;
    renderBooks();
}

/**
 * Render books grid with pagination
 */
function renderBooks() {
    const container = elements.booksGrid;
    if (!container) return;

    const total = state.filteredBooks.length;
    if (elements.catalogCount) {
        elements.catalogCount.textContent = `عرض ${total.toLocaleString('en-US')} كتاب`;
    }

    if (total === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; color: var(--text-muted);">
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 16px; opacity: 0.5;" aria-hidden="true">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <h3 style="font-size: 1.25rem; color: var(--text-secondary); margin-bottom: 8px;">لا توجد نتائج</h3>
                <p>جرب تغيير كلمات البحث أو التصفية</p>
            </div>
        `;
        if (elements.catalogPagination) elements.catalogPagination.innerHTML = '';
        return;
    }

    const pageSize = state.pageSize || 48;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    if (state.currentPage > totalPages) state.currentPage = totalPages;
    const start = (state.currentPage - 1) * pageSize;
    const pageBooks = state.filteredBooks.slice(start, start + pageSize);

    container.innerHTML = pageBooks.map(book => `
        <article class="book-card" role="listitem" tabindex="0" data-book-id="${book.id}" aria-label="${escapeHtml(book.title)} بقلم ${escapeHtml(book.author)}">
            <div class="book-card-cover" style="background: ${book.coverColor || getCoverColor(book.category)};" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                </svg>
                <span class="book-card-badge ${book.status}">${getStatusLabel(book.status)}</span>
            </div>
            <div class="book-card-content">
                <h4 class="book-card-title">${escapeHtml(book.title)}</h4>
                <p class="book-card-author">${escapeHtml(book.author)}</p>
                <div class="book-card-meta">
                    <span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>${escapeHtml(book.category)}</span>
                    <span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>تصنيف: ${escapeHtml(String(book.ddc || ''))}</span>
                    <span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>${book.year || ''}</span>
                </div>
            </div>
        </article>
    `).join('');

    renderPagination(totalPages);
    attachBookCardListeners();
}

/**
 * Attach click/keyboard listeners to book cards
 */
function attachBookCardListeners() {
    document.querySelectorAll('.book-card').forEach(card => {
        card.addEventListener('click', () => openBookModal(parseInt(card.dataset.bookId)));
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openBookModal(parseInt(card.dataset.bookId));
            }
        });
    });
}

/**
 * Render latest books in hero section
 */
function renderLatestBooks() {
    const container = elements.latestBooksList;
    if (!container) return;

    const latestBooks = [...state.allBooks]
        .sort((a, b) => b.year - a.year)
        .slice(0, 5);

    container.innerHTML = latestBooks.map(book => `
        <div class="book-item" role="listitem" tabindex="0" data-book-id="${book.id}" aria-label="${escapeHtml(book.title)} بقلم ${escapeHtml(book.author)}">
            <div class="book-cover" style="background: ${book.coverColor || getCoverColor(book.category)};" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                </svg>
            </div>
            <div class="book-info">
                <div class="book-title">${escapeHtml(book.title)}</div>
                <div class="book-author">${escapeHtml(book.author)}</div>
            </div>
            <span class="book-status ${book.status}">${getStatusLabel(book.status)}</span>
        </div>
    `).join('');

    // Add listeners
    document.querySelectorAll('#latestBooksList .book-item').forEach(item => {
        item.addEventListener('click', () => openBookModal(parseInt(item.dataset.bookId)));
        item.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openBookModal(parseInt(item.dataset.bookId));
            }
        });
    });
}

/**
 * Render next upcoming event in hero section
 */
function renderNextEvent() {
    const container = elements.nextEventDetails;
    if (!container) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingEvents = state.allEvents
        .filter(event => new Date(event.date) >= today)
        .sort((a, b) => new Date(a.date) - new Date(b.date));

    const nextEvent = upcomingEvents[0];

    if (!nextEvent) {
        container.innerHTML = `
            <div class="event-detail" style="color: var(--text-muted);">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M12 6v6l4 2"></path>
                </svg>
                <span>لا توجد فعاليات قادمة حالياً</span>
            </div>
        `;
        return;
    }

    const eventDate = new Date(nextEvent.date);
    const formattedDate = formatEventDate(nextEvent.date);

    container.innerHTML = `
        <div class="event-detail">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <span>${escapeHtml(nextEvent.location)}</span>
        </div>
        <div class="event-detail">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            <span>${formattedDate} · ${escapeHtml(nextEvent.time)}</span>
        </div>
        <div class="event-detail">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
            </svg>
            <span>${escapeHtml(nextEvent.type)}</span>
        </div>
    `;
}

/**
 * Render agenda section with all upcoming events
 */
function renderAgenda() {
    const container = elements.agendaGrid;
    if (!container) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingEvents = state.allEvents
        .filter(event => new Date(event.date) >= today)
        .sort((a, b) => new Date(a.date) - new Date(b.date));

    if (upcomingEvents.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; color: var(--text-muted);">
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 16px; opacity: 0.5;" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                <h3 style="font-size: 1.25rem; color: var(--text-secondary); margin-bottom: 8px;">لا توجد فعاليات قادمة</h3>
                <p>تحقق لاحقاً للاطلاع على البرنامج الثقافي الجديد</p>
            </div>
        `;
        return;
    }

    container.innerHTML = upcomingEvents.map(event => `
        <article class="agenda-card" role="listitem" data-event-id="${event.id}">
            <div class="agenda-card-header">
                <span class="agenda-card-type">${escapeHtml(event.type)}</span>
                <span class="agenda-card-date">${formatEventDate(event.date)}</span>
            </div>
            <h3 class="agenda-card-title">${escapeHtml(event.title)}</h3>
            <div class="agenda-card-meta">
                <span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>${escapeHtml(event.location)}</span>
                <span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>${escapeHtml(event.time)}</span>
            </div>
            <p class="agenda-card-description">${escapeHtml(event.description)}</p>
            ${event.registrationRequired ? `
                <button class="agenda-card-btn" onclick="registerForEvent(${event.id})">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"></path>
                        <path d="M3 5v14a2 2 0 0 0 2 2h16v-5"></path>
                        <path d="M18 12a2 2 0 0 0 0 4h4v-4Z"></path>
                    </svg>
                    التسجيل في الفعالية
                </button>
            ` : ''}
        </article>
    `).join('');

    feather.replace();
}

/**
 * Animate stat counters
 */
function animateStats() {
    const statNumbers = document.querySelectorAll('.stat-number[data-count]');

    statNumbers.forEach(stat => {
        const target = parseInt(stat.dataset.count);
        const duration = 1500;
        const startTime = performance.now();

        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.floor(target * eased);
            stat.textContent = current.toLocaleString('ar-DZ');

            if (progress < 1) {
                requestAnimationFrame(update);
            } else {
                stat.textContent = target.toLocaleString('ar-DZ');
            }
        }

        requestAnimationFrame(update);
    });
}

/**
 * Render stats table
 */
function renderStats() {
    const container = elements.statsBody;
    if (!container) return;

    // Use global data if state.allStats is empty
    const stats = (state.allStats && state.allStats.length > 0) ? state.allStats : (typeof COLLECTION_STATS_DATA !== 'undefined' ? COLLECTION_STATS_DATA : []);

    container.innerHTML = stats.map((stat, index) => `
        <tr style="border-bottom: 1px solid var(--border-color, #e2e8f0); cursor: pointer;" onclick="setCategoryFilter('${escapeHtml(stat.category).replace(/'/g, "\'")}')" title="انقر لعرض كتب هذا التخصص في الفهرس">
            <td style="padding: 12px 16px; text-align: center; color: var(--text-secondary, #64748b);">${index + 1}</td>
            <td style="padding: 12px 16px; font-weight: 500; color: var(--color-primary, #0d9488); text-decoration: underline;">${escapeHtml(stat.category)}</td>
            <td style="padding: 12px 16px; text-align: center; font-family: monospace; font-weight: 600;">${stat.ddc}</td>
            <td style="padding: 12px 16px; text-align: center;">${stat.titles}</td>
            <td style="padding: 12px 16px; text-align: center;">${stat.copies}</td>
        </tr>
    `).join('');
}

/**
 * Set copyright year in footer
 */
function setCopyrightYear() {
    const element = document.getElementById('copyrightYear');
    if (element) {
        element.textContent = `© ${new Date().getFullYear()} مكتبة المطالعة العمومية – ملحقة الشهيد شريط محمد – آفلو. جميع الحقوق محفوظة لوزارة الثقافة والفنون.`;
    }
}
// Modal Management
// ========================================

/**
 * Open a modal with focus trap
 */
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    state.lastFocusedElement = document.activeElement;
    state.isModalOpen = true;
    modal.hidden = false;
    modal.offsetHeight; // Force reflow
    modal.classList.add('visible');
    document.body.style.overflow = 'hidden';

    // Focus first focusable element
    const focusable = modal.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusable) focusable.focus();
}

/**
 * Close a modal
 */
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    state.isModalOpen = false;
    modal.classList.remove('visible');
    setTimeout(() => {
        modal.hidden = true;
        document.body.style.overflow = '';
        if (state.lastFocusedElement) state.lastFocusedElement.focus();
    }, CONFIG.animationDuration);
}

/**
 * Focus trap for modals
 */
function trapFocus(e, modal) {
    const focusableElements = modal.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (e.shiftKey && document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
    } else if (!e.shiftKey && document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
    }
}

/**
 * Open book detail modal
 */
function openBookModal(bookId) {
    const book = state.allBooks.find(b => b.id === bookId);
    if (!book) return;

    const modalBody = document.getElementById('modalBody');
    if (!modalBody) return;

    modalBody.innerHTML = `
        <div class="modal-book-cover" style="background: ${book.coverColor || getCoverColor(book.category)};" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
            </svg>
        </div>
        <h3 class="modal-book-title">${escapeHtml(book.title)}</h3>
        <p class="modal-book-author">بقلم: ${escapeHtml(book.author)}</p>
        <div class="modal-book-meta">
            <div class="modal-meta-item"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>${escapeHtml(book.category)}</div>
            <div class="modal-meta-item"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>تصنيف: ${book.ddc}</div>
            <div class="modal-meta-item"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>${book.year}</div>
            <div class="modal-meta-item"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>${book.copies ? book.copies + " نسخة" : (book.pages ? book.pages + " صفحة" : "متوفر بالمكتبة")}</div>
            <div class="modal-meta-item"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>${escapeHtml(book.publisher)}</div>
            <div class="modal-meta-item"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>${book.isbn ? "ISBN: " + book.isbn : "الشفرة: " + (book.ddc || "-")}</div>
            <div class="modal-meta-item"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="M12 6v6l4 2"></path></svg>${getStatusLabel(book.status)}</div>
        </div>
        <p class="modal-book-description">${escapeHtml(book.description || ("كتاب في تخصص " + (book.category || "") + (book.publisher ? " - صادر عن " + book.publisher : "")))}</p>
        <div class="modal-actions">
            <button class="modal-btn primary" onclick="reserveBook(${book.id})">
                ${book.status === 'available' ? 'احجز هذا الكتاب' : 'أضف لقائمة الانتظار'}
            </button>
            <button class="modal-btn secondary" onclick="closeModal('bookModal')">إغلاق</button>
        </div>
    `;

    openModal('bookModal');
    feather.replace();
}

/**
 * Reserve a book
 */
function reserveBook(bookId) {
    if (!state.isLoggedIn) {
        showToast('عذراً، خدمة الحجز مخصصة للقرّاء المنخرطين في المكتبة فقط. يرجى التسجيل عبر استمارة الانخراط أولاً.', 'error');
        closeModal('bookModal');
        // Scroll to membership section
        document.getElementById('membership')?.scrollIntoView({ behavior: 'smooth' });
        return;
    }

    const book = state.allBooks.find(b => b.id === bookId);
    if (!book) return;

    if (book.status === 'available') {
        showToast('تم حجز الكتاب بنجاح!', 'success');
        book.status = 'reserved';
    } else {
        showToast('تم إضافتك لقائمة الانتظار', 'info');
    }

    closeModal('bookModal');
    filterAndRenderBooks();
    renderLatestBooks();
}

/**
 * Register for an event
 */
function registerForEvent(eventId) {
    const event = state.allEvents.find(e => e.id === eventId);
    if (!event) return;

    showToast(`تم تسجيلك في "${event.title}". سيتم تأكيد الحضور عبر البريد الإلكتروني.`, 'success');
}

// ========================================
// Membership Form
// ========================================

/**
 * Handle membership form submission
 */
async function handleMembershipSubmit(e) {
    e.preventDefault();

    const formData = new FormData(elements.membershipForm);
    const data = Object.fromEntries(formData);

    // Validate required fields
    if (!data.fullName || !data.nationalId || !data.email || !data.phone || !data.category || !data.terms) {
        showToast('يرجى ملء جميع الحقول المطلوبة', 'error');
        return;
    }

    // Show loading state
    const submitBtn = elements.submitBtn;
    submitBtn.disabled = true;
    submitBtn.querySelector('.btn-text').style.display = 'none';
    submitBtn.querySelector('.btn-loading').style.display = 'inline';

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));

    generateDigitalCard(data);
    state.isLoggedIn = true;

    // Reset form
    elements.membershipForm.reset();
    submitBtn.disabled = false;
    submitBtn.querySelector('.btn-text').style.display = 'inline';
    submitBtn.querySelector('.btn-loading').style.display = 'none';

    // Show card
    elements.membershipFormCard.style.display = 'none';
    elements.digitalCardPreview.classList.add('visible');

    showToast('تم إنشاء بطاقة القارئ الرقمية بنجاح!', 'success');
}

/**
 * Generate digital membership card
 */
function generateDigitalCard(data) {
    const now = new Date();
    const expiry = new Date(now);
    expiry.setFullYear(expiry.getFullYear() + 1);

    const cardNumber = `BPL-AFL-${now.getFullYear()}-${String(Math.floor(Math.random() * 1000000)).padStart(6, '0')}`;

    document.getElementById('cardName').textContent = data.fullName;
    document.getElementById('cardCategory').textContent = getCategoryLabel(data.category);
    document.getElementById('cardNationalId').textContent = data.nationalId;
    document.getElementById('cardIssueDate').textContent = now.toLocaleDateString('ar-DZ');
    document.getElementById('cardExpiryDate').textContent = expiry.toLocaleDateString('ar-DZ');
    document.getElementById('cardNumber').textContent = cardNumber;
    document.getElementById('cardType').textContent = getCategoryLabel(data.category);

    // Generate QR code
    generateQRCode(cardNumber);
}

/**
 * Generate QR code for digital card
 */
function generateQRCode(cardNumber) {
    const qrData = `https://library-aflou.dz/verify/${cardNumber}`;
    const qrSize = 100;

    let qrContainer = document.getElementById('cardQRCode');
    if (!qrContainer) {
        qrContainer = document.createElement('div');
        qrContainer.id = 'cardQRCode';
        qrContainer.style.cssText = 'margin-top: 16px; display: flex; flex-direction: column; align-items: center; gap: 8px;';

        const footer = document.querySelector('.digital-card-footer');
        if (footer) {
            footer.parentNode.insertBefore(qrContainer, footer);
        }
    }

    qrContainer.innerHTML = `
        <img src="https://api.qrserver.com/v1/create-qr-code/?size=${qrSize}x${qrSize}&data=${encodeURIComponent(qrData)}"
             alt="رمز QR للتحقق من البطاقة"
             style="border-radius: var(--radius-sm); background: white; padding: 8px;">
        <span style="font-size: 0.7rem; color: rgba(255,255,255,0.7);">امسح للتحقق من صحة البطاقة</span>
    `;
}

/**
 * Print digital card
 */
function printCard() {
    window.print();
}

/**
 * Download card as image (fallback to text file)
 */
function downloadCardAsImage() {
    showToast('جاري إنشاء الملف...', 'info');

    const cardData = {
        name: document.getElementById('cardName').textContent,
        category: document.getElementById('cardCategory').textContent,
        nationalId: document.getElementById('cardNationalId').textContent,
        issueDate: document.getElementById('cardIssueDate').textContent,
        expiryDate: document.getElementById('cardExpiryDate').textContent,
        cardNumber: document.getElementById('cardNumber').textContent
    };

    const textContent = `بطاقة قارئ رقمية
مكتبة المطالعة العمومية – ملحقة الشهيد شريط محمد – آفلو
وزارة الثقافة والفنون

الاسم: ${cardData.name}
الفئة: ${cardData.category}
الرقم الوطني: ${cardData.nationalId}
تاريخ الإصدار: ${cardData.issueDate}
صلاحية حتى: ${cardData.expiryDate}
رقم البطاقة: ${cardData.cardNumber}

هذا ملف نصي تجريبي. في الإصدار النهائي، ستتمكن من تحميل البطاقة كصورة (PNG) أو PDF.`;

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `بطاقة-قارئ-${cardData.cardNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    showToast('تم حفظ بيانات البطاقة كملف نصي. ميزة الصورة ستتوفر مع مكتبة html2canvas.', 'success');
}

// ========================================
// Toast Notifications
// ========================================

function showToast(message, type = 'info') {
    const container = elements.toastContainer;
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');

    const icons = {
        success: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>',
        error: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
        info: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>'
    };

    toast.innerHTML = `
        ${icons[type]}
        <span class="toast-message">${escapeHtml(message)}</span>
        <button class="toast-close" aria-label="إغلاق"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
    `;

    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.style.animation = 'slideInRight 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    });

    container.appendChild(toast);

    // Auto remove after duration
    setTimeout(() => {
        if (toast.parentNode) {
            toast.style.animation = 'slideInRight 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }
    }, CONFIG.toastDuration);
}

// ========================================
// Event Listeners Setup
// ========================================

function setupEventListeners() {
    if (elements.heroSearchInput) {
        elements.heroSearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') elements.heroSearchBtn.click();
        });
    }

    if (elements.heroSearchBtn) {
        elements.heroSearchBtn.addEventListener('click', () => {
            const query = elements.heroSearchInput.value.trim();
            if (query) {
                elements.catalogSearch.value = query;
                state.searchQuery = normalizeArabic(query);
                filterAndRenderBooks();
                document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
                elements.catalogSearch.focus();
            }
        });
    }

    const debouncedSearch = debounce((value) => {
        state.searchQuery = normalizeArabic(value);
        filterAndRenderBooks();
    }, 150);

    if (elements.catalogSearch) {
        elements.catalogSearch.addEventListener('input', (e) => {
            debouncedSearch(e.target.value);
        });
    }

    if (elements.categorySelect) {
        elements.categorySelect.addEventListener('change', (e) => {
            state.currentFilter = e.target.value;
            filterAndRenderBooks();
        });
    }

    if (elements.filterBtns) {
        elements.filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                elements.filterBtns.forEach(b => {
                    b.classList.remove('active');
                    b.setAttribute('aria-pressed', 'false');
                });
                btn.classList.add('active');
                btn.setAttribute('aria-pressed', 'true');
                state.currentFilter = btn.dataset.filter;
                if (elements.categorySelect) elements.categorySelect.value = state.currentFilter;
                filterAndRenderBooks();
            });
        });
    }

    if (elements.membershipForm) {
        elements.membershipForm.addEventListener('submit', handleMembershipSubmit);
    }

    if (elements.modalClose) {
        elements.modalClose.addEventListener('click', () => closeModal('bookModal'));
    }
    
    if (elements.bookModal) {
        elements.bookModal.addEventListener('click', (e) => {
            if (e.target === elements.bookModal) closeModal('bookModal');
        });
    }

    document.querySelectorAll('a[href="#terms"]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            openModal('termsModal');
        });
    });

    document.querySelectorAll('a[href="#privacy"]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            openModal('privacyModal');
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!elements.bookModal.hidden) closeModal('bookModal');
            if (!document.getElementById('termsModal').hidden) closeModal('termsModal');
            if (!document.getElementById('privacyModal').hidden) closeModal('privacyModal');
        }

        if (e.key === 'Tab' && !elements.bookModal.hidden) {
            trapFocus(e, elements.bookModal.querySelector('.modal'));
        }
    });

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#' || targetId === '#terms' || targetId === '#privacy') return;
            const target = document.querySelector(targetId);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
}

function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('[SW] Registered:', reg.scope))
            .catch(err => console.log('[SW] Registration failed:', err));
    }
}

// ========================================
// Cache DOM Elements
// ========================================

function cacheElements() {
    elements.themeToggle = document.getElementById('themeToggle');
    elements.mobileMenuBtn = document.getElementById('mobileMenuBtn');
    elements.navbarNav = document.getElementById('navbarNav');
    elements.heroSearchInput = document.getElementById('heroSearchInput');
    elements.heroSearchBtn = document.getElementById('heroSearchBtn');
    elements.catalogSearch = document.getElementById('catalogSearch');
    elements.categorySelect = document.getElementById('categorySelect');
    elements.catalogCount = document.getElementById('catalogCount');
    elements.catalogPagination = document.getElementById('catalogPagination');
    elements.filterBtns = document.querySelectorAll('.filter-btn');
    elements.booksGrid = document.getElementById('booksGrid');
    elements.latestBooksList = document.getElementById('latestBooksList');
    elements.nextEventDetails = document.getElementById('nextEventDetails');
    elements.membershipForm = document.getElementById('membershipForm');
    elements.membershipFormCard = document.getElementById('membershipFormCard');
    elements.digitalCardPreview = document.getElementById('digitalCardPreview');
    elements.bookModal = document.getElementById('bookModal');
    elements.modalClose = document.getElementById('modalClose');
    elements.toastContainer = document.getElementById('toastContainer');
    elements.submitBtn = document.getElementById('submitBtn');
    elements.agendaGrid = document.getElementById('agendaGrid');
    elements.statsBody = document.getElementById('statsBody');
}

// ========================================
// Initialization
// ========================================

async function init() {
    // Cache DOM elements
    cacheElements();

    // Initialize theme
    initTheme();

    // Set copyright year
    setCopyrightYear();
    
    // Render stats
    renderStats();

    // Load data from JSON files
    await loadData();

    // Initial renders
    renderBooks();
    renderLatestBooks();
    renderNextEvent();
    renderAgenda();
    renderStats();
    animateStats();

    // Setup event listeners
    setupEventListeners();

    // Register Service Worker
    registerServiceWorker();

    // Initialize Feather Icons
    feather.replace();

    console.log('[App] Initialized successfully');
}

// ========================================
// Start Application
// ========================================
document.addEventListener('DOMContentLoaded', init);

// Export for debugging
window.LibraryApp = {
    state,
    elements,
    openBookModal,
    closeModal,
    showToast,
    normalizeArabic,
    setCategoryFilter
};