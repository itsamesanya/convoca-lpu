'use strict';

/**
 * ==============================================================================
 * CONVOCA - Interactive Convocation Portal Engine
 * Course: CSE326 Internet Programming (Units IV, V & VI)
 *
 * Syllabus Concepts Demonstrated:
 * - Unit IV: Variables (const/let), Data Types, Operators & Expressions,
 *   Strings & Methods, Numbers & Booleans, Conditionals, Functions & Arrow
 *   Functions, Scope & Closures, Arrays & Objects.
 * - Unit V: Loops (for, while, for...of, for...in, forEach), Higher-Order &
 *   Callback Functions, DOM Selection/Manipulation, Event Handling & Delegation,
 *   Accessibility Practices, Form Validation & RegExp, Date & Time Handling,
 *   Audio & Video Events, Web Storage API (localStorage & sessionStorage),
 *   Fetch API & JSON, Geolocation API, Drag and Drop API.
 * - Unit VI: Error Handling (try/catch), Modular Code Organization, Performance
 *   (debounce, throttle, DocumentFragment).
 * ==============================================================================
 */

// ==============================================================================
// 1. APPLICATION CONFIGURATION & STATE
// ==============================================================================

const APP_CONFIG = Object.freeze({
  convocationDate: new Date('2027-03-15T10:00:00'),
  maxGuests: 2,
  robeDeposit: 2000,
  ceremonyYear: 2027,
  institutionName: 'Lovely Professional University',
  portalVersion: '3.0.0',
  venue: Object.freeze({
    name: 'University Auditorium (Shanti Devi Mittal Auditorium)',
    lat: 31.2536,
    lng: 75.7037,
    city: 'Phagwara',
    state: 'Punjab',
    pincode: '144411'
  }),
  mainGateCoords: Object.freeze({
    latitude: 31.2495,
    longitude: 75.7010,
    accuracy: 15
  }),
  robeDimensions: Object.freeze({
    S: 'Height: 5\'2" – 5\'5" · Chest: 35"–37"',
    M: 'Height: 5\'6" – 5\'9" · Chest: 38"–40"',
    L: 'Height: 5\'10" – 6\'1" · Chest: 41"–43"',
    XL: 'Height: 6\'2"+ · Chest: 44"–46"'
  }),
  storageKeys: Object.freeze({
    theme: 'convoca-theme',
    registration: 'convoca-registration',
    robe: 'convoca-robe',
    guests: 'convoca-guests',
    seats: 'convoca-guest-seats',
    ceremony: 'convoca-ceremony-acknowledged',
    itinerary: 'convoca-itinerary',
    submitted: 'convoca-submitted',
    session: 'convoca-session-active'
  }),
  fallbackAnnouncements: Object.freeze([
    {
      id: 1,
      title: 'Convocation Date Announced',
      message: 'The Convocation Ceremony is confirmed for March 15, 2027 at the University Auditorium.',
      date: '2026-11-28',
      type: 'important'
    },
    {
      id: 2,
      title: 'Robe Collection Opens',
      message: 'Graduation robe collection begins from February 20, 2027. Visit the Student Services Center.',
      date: '2026-11-25',
      type: 'info'
    },
    {
      id: 3,
      title: 'Guest Pass Reminder',
      message: 'Last date to request guest passes is March 1, 2027. Maximum 2 guests per graduate.',
      date: '2026-11-22',
      type: 'warning'
    }
  ])
});

let appState = {
  registration: { completed: false, data: null },
  robe: { completed: false, size: 'M', trimColor: '#D5AA63', trimName: 'Engineering Gold', depositPaid: false },
  guests: { completed: false, count: 0, details: [] },
  seats: { self: 'pool', guest1: 'pool', guest2: 'pool' },
  ceremony: { completed: false, acknowledgedAt: null },
  submitted: false,
  itinerary: [],
  announcements: [],
  announcementFilter: 'all',
  announcementQuery: '',
  theme: 'light',
  completedSteps: 0,
  totalSteps: 4,
  userCoordinates: null
};


// ==============================================================================
// 2. CLOSURES, HIGHER-ORDER FUNCTIONS & PURE HELPERS
// ==============================================================================

/**
 * CLOSURE #1: createCounter
 */
function createCounter(initialValue = 0) {
  let privateCount = initialValue;

  return {
    increment: () => {
      privateCount += 1;
      return privateCount;
    },
    decrement: () => {
      if (privateCount > 0) privateCount -= 1;
      return privateCount;
    },
    getValue: () => privateCount,
    reset: () => {
      privateCount = initialValue;
      return privateCount;
    }
  };
}

/**
 * CLOSURE #2: createCountdown
 */
function createCountdown(targetDate) {
  const targetTime = targetDate.getTime();

  return function getRemainingTime() {
    const nowTime = new Date().getTime();
    const difference = targetTime - nowTime;

    if (difference <= 0) {
      return { total: 0, days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
    }

    const days = Math.floor(difference / (1000 * 60 * 60 * 24));
    const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((difference % (1000 * 60)) / 1000);

    return { total: difference, days, hours, minutes, seconds, isExpired: false };
  };
}

/**
 * CLOSURE #3: createToastManager
 */
function createToastManager() {
  let toastIdCounter = 0;
  const activeAlerts = new Map();

  return {
    show: (message, type = 'info', durationMs = 3800) => {
      toastIdCounter += 1;
      const toastId = `toast-${toastIdCounter}-${Date.now()}`;

      let container = document.getElementById('toast-container');
      if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        container.setAttribute('aria-live', 'assertive');
        document.body.appendChild(container);
      }

      const toast = document.createElement('div');
      toast.className = `toast toast-${type}`;
      toast.id = toastId;
      toast.setAttribute('role', 'alert');

      let iconSymbol = 'ℹ';
      switch (type) {
        case 'success':
          iconSymbol = '✓';
          break;
        case 'warning':
          iconSymbol = '⚠';
          break;
        case 'error':
          iconSymbol = '✕';
          break;
        default:
          iconSymbol = 'ℹ';
          break;
      }

      const iconSpan = document.createElement('span');
      iconSpan.className = 'toast-icon';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = iconSymbol;

      const contentDiv = document.createElement('div');
      contentDiv.className = 'toast-content';
      const msgP = document.createElement('p');
      msgP.className = 'toast-message';
      msgP.textContent = message;
      contentDiv.appendChild(msgP);

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'toast-close';
      closeBtn.setAttribute('aria-label', 'Close notification');
      closeBtn.textContent = '×';

      toast.appendChild(iconSpan);
      toast.appendChild(contentDiv);
      toast.appendChild(closeBtn);

      container.appendChild(toast);
      activeAlerts.set(toastId, toast);

      requestAnimationFrame(() => {
        toast.classList.add('visible');
      });

      const dismiss = () => {
        if (!activeAlerts.has(toastId)) return;
        toast.classList.remove('visible');
        toast.classList.add('dismissing');
        setTimeout(() => {
          if (toast.parentNode) toast.parentNode.removeChild(toast);
          activeAlerts.delete(toastId);
        }, 260);
      };

      closeBtn.addEventListener('click', dismiss);

      if (durationMs > 0) {
        setTimeout(dismiss, durationMs);
      }

      return toastId;
    },
    getActiveCount: () => activeAlerts.size
  };
}

const toastManager = createToastManager();

/**
 * HIGHER-ORDER FUNCTION #1: debounce
 */
function debounce(func, delayMs = 250) {
  let timerId = null;

  return function debounced(...args) {
    const context = this;
    if (timerId !== null) clearTimeout(timerId);
    timerId = setTimeout(() => {
      func.apply(context, args);
      timerId = null;
    }, delayMs);
  };
}

/**
 * HIGHER-ORDER FUNCTION #2: throttle
 */
function throttle(func, limitMs = 120) {
  let lastCall = 0;
  let timeoutId = null;

  return function throttled(...args) {
    const now = Date.now();
    const remaining = limitMs - (now - lastCall);

    if (remaining <= 0) {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      lastCall = now;
      func.apply(this, args);
    } else if (!timeoutId) {
      timeoutId = setTimeout(() => {
        lastCall = Date.now();
        timeoutId = null;
        func.apply(this, args);
      }, remaining);
    }
  };
}

/**
 * HIGHER-ORDER FUNCTION #3: createFieldValidator
 */
function createFieldValidator(regex, errorMessage, customCheck = null) {
  return (value) => {
    const trimmed = typeof value === 'string' ? value.trim() : '';
    const regexPassed = regex.test(trimmed);
    const customPassed = customCheck ? customCheck(trimmed) : true;
    const isValid = regexPassed && customPassed;

    return {
      isValid,
      message: isValid ? '' : errorMessage
    };
  };
}

const formatTime = (totalSeconds) => {
  const safeSeconds = Number.isFinite(totalSeconds) && totalSeconds >= 0 ? totalSeconds : 0;
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = Math.floor(safeSeconds % 60);
  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
};

const formatDate = (dateInput) => {
  const dateObj = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(dateObj.getTime())) return 'Invalid Date';
  const day = String(dateObj.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[dateObj.getMonth()]} ${day}, ${dateObj.getFullYear()}`;
};

const generateId = (prefix = 'id') => {
  const timestamp = Date.now().toString(36);
  const randomSuffix = Math.random().toString(36).substring(2, 7);
  return `${prefix}-${timestamp}-${randomSuffix}`;
};

function calculateDistance(lat1, lon1, lat2, lon2) {
  const toRadians = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  return earthRadiusKm * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function getHonoursLabel(cgpaValue) {
  const cgpa = parseFloat(cgpaValue);
  if (isNaN(cgpa) || cgpa < 0 || cgpa > 10) return 'Enter CGPA to check Honours';
  if (cgpa >= 9.0) return '🏅 Gold Medalist Candidate';
  if (cgpa >= 8.0) return '🌟 First Class with Distinction';
  if (cgpa >= 6.5) return '✓ First Class Honours';
  return '✓ Eligible Graduate';
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`LocalStorage write failed for "${key}":`, err);
    return false;
  }
}

function readFromStorage(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}


// ==============================================================================
// 3. THEME TOGGLE & PROFILE HEADER
// ==============================================================================

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  appState.theme = theme;

  const themeToggleBtn = document.getElementById('theme-toggle');
  if (themeToggleBtn) {
    const isDark = theme === 'dark';
    themeToggleBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    themeToggleBtn.setAttribute('title', `Switch to ${isDark ? 'light' : 'dark'} mode`);
  }
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme') ?? 'light';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  applyTheme(newTheme);
  saveToStorage(APP_CONFIG.storageKeys.theme, newTheme);
  toastManager.show(`Switched to ${newTheme.toUpperCase()} mode`, 'info', 2000);
}

function initTheme() {
  sessionStorage.setItem(APP_CONFIG.storageKeys.session, new Date().toISOString());

  let savedTheme = localStorage.getItem(APP_CONFIG.storageKeys.theme);
  if (savedTheme && savedTheme.startsWith('"')) {
    try {
      savedTheme = JSON.parse(savedTheme);
    } catch {
      savedTheme = 'light';
    }
  }
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light');

  const themeToggleBtn = document.getElementById('theme-toggle');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', toggleTheme);
  }
}

function updateProfileHeader(data) {
  const avatarEl = document.getElementById('profile-avatar');
  const nameEl = document.getElementById('profile-name');
  const labelEl = document.getElementById('profile-label');
  if (!avatarEl || !nameEl || !labelEl) return;

  if (data?.name) {
    const parts = data.name.trim().split(/\s+/);
    const initials = parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');
    avatarEl.textContent = initials || 'G';
    nameEl.textContent = parts[0];
    labelEl.textContent = data.regNo ? `Reg: ${data.regNo}` : 'Registered Graduate';
  } else {
    avatarEl.textContent = 'G';
    nameEl.textContent = 'Graduate';
    labelEl.textContent = 'Student Portal';
  }
}


// ==============================================================================
// 4. HAMBURGER MENU & NAVIGATION SCROLL SPY
// ==============================================================================

function initHamburger() {
  const hamburgerBtn = document.getElementById('hamburger-btn');
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebar-overlay');

  if (!hamburgerBtn || !sidebar) return;

  const toggleSidebar = (shouldOpen) => {
    const isOpen = typeof shouldOpen === 'boolean'
      ? shouldOpen
      : !sidebar.classList.contains('sidebar-open');

    sidebar.classList.toggle('sidebar-open', isOpen);
    hamburgerBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

    if (sidebarOverlay) {
      sidebarOverlay.classList.toggle('active', isOpen);
    }
  };

  hamburgerBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleSidebar();
  });

  if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', () => toggleSidebar(false));
  }

  sidebar.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      if (window.innerWidth <= 820) toggleSidebar(false);
    });
  });
}

function initNavigation() {
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('.portal-section[id]');

  navLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        event.preventDefault();
        const targetId = href.substring(1);
        const targetElement = document.getElementById(targetId);

        if (targetElement) {
          targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
          navLinks.forEach((l) => l.classList.remove('active'));
          link.classList.add('active');
          if (history.pushState) history.pushState(null, '', `#${targetId}`);
        }
      }
    });
  });

  if ('IntersectionObserver' in window && sections.length > 0) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const currentId = entry.target.getAttribute('id');
            const matchingLink = Array.from(navLinks).find(
              (link) => link.getAttribute('href') === `#${currentId}`
            );
            if (matchingLink) {
              navLinks.forEach((l) => l.classList.remove('active'));
              matchingLink.classList.add('active');
            }
          }
        });
      },
      { root: null, rootMargin: '-22% 0px -60% 0px', threshold: 0 }
    );

    sections.forEach((section) => sectionObserver.observe(section));
  }

  const handleScroll = throttle(() => {
    const topbar = document.querySelector('.topbar');
    if (topbar) topbar.classList.toggle('topbar-scrolled', window.scrollY > 30);
  }, 100);

  window.addEventListener('scroll', handleScroll);
}


// ==============================================================================
// 5. DYNAMIC GREETING, HERO TYPING & COUNTDOWN
// ==============================================================================

function initGreeting() {
  const greetingElement = document.getElementById('greeting-text');
  if (!greetingElement) return;

  const currentHour = new Date().getHours();
  let salutation = 'Welcome';
  let periodEmoji = '🌙';

  if (currentHour >= 5 && currentHour < 12) {
    salutation = 'Good morning';
    periodEmoji = '🌅';
  } else if (currentHour >= 12 && currentHour < 17) {
    salutation = 'Good afternoon';
    periodEmoji = '☀️';
  } else if (currentHour >= 17 && currentHour < 22) {
    salutation = 'Good evening';
    periodEmoji = '🌆';
  }

  const storedData = readFromStorage(APP_CONFIG.storageKeys.registration);
  const firstName = storedData?.name?.trim()?.split(/\s+/)?.[0] || 'Graduate';
  greetingElement.textContent = `${salutation}, ${firstName}. ${periodEmoji}`;
}

function initHeroTyping() {
  const typedEl = document.getElementById('hero-typed-word');
  if (!typedEl) return;

  const phrases = ['Your moment.', 'Your milestone.', 'Your future.'];
  let phraseIndex = 0;
  let charIndex = phrases[0].length;
  let isDeleting = true;

  const stepTyping = () => {
    const currentPhrase = phrases[phraseIndex];

    if (isDeleting) {
      charIndex -= 1;
      typedEl.textContent = currentPhrase.slice(0, charIndex);
      if (charIndex === 0) {
        isDeleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        setTimeout(stepTyping, 350);
        return;
      }
      setTimeout(stepTyping, 55);
    } else {
      charIndex += 1;
      typedEl.textContent = currentPhrase.slice(0, charIndex);
      if (charIndex === currentPhrase.length) {
        isDeleting = true;
        setTimeout(stepTyping, 2200);
        return;
      }
      setTimeout(stepTyping, 90);
    }
  };

  setTimeout(stepTyping, 2200);
}

function initCountdown() {
  const daysEl = document.getElementById('countdown-days');
  const hoursEl = document.getElementById('countdown-hours');
  const minutesEl = document.getElementById('countdown-minutes');
  const secondsEl = document.getElementById('countdown-seconds');
  if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

  const getRemainingTime = createCountdown(APP_CONFIG.convocationDate);

  const updateCountdownDisplay = () => {
    const { days, hours, minutes, seconds, isExpired } = getRemainingTime();

    if (isExpired) {
      daysEl.textContent = '00';
      hoursEl.textContent = '00';
      minutesEl.textContent = '00';
      secondsEl.textContent = '00';
      const heading = document.getElementById('countdown-heading');
      if (heading) heading.textContent = 'Convocation Ceremony Day!';
      return;
    }

    daysEl.textContent = String(days).padStart(2, '0');
    hoursEl.textContent = String(hours).padStart(2, '0');
    minutesEl.textContent = String(minutes).padStart(2, '0');
    secondsEl.textContent = String(seconds).padStart(2, '0');
  };

  updateCountdownDisplay();
  const timerInterval = setInterval(updateCountdownDisplay, 1000);
  window.addEventListener('beforeunload', () => clearInterval(timerInterval));
}


// ==============================================================================
// 6. FETCH ANNOUNCEMENTS, FILTERS & SEARCH
// ==============================================================================

function fetchAnnouncements() {
  const container = document.getElementById('announcement-list');
  if (!container) return;

  container.innerHTML = `
    <div class="announcement-skeleton" aria-hidden="true">
      <div class="skeleton-line"></div>
      <div class="skeleton-line short"></div>
    </div>
    <div class="announcement-skeleton" aria-hidden="true">
      <div class="skeleton-line"></div>
      <div class="skeleton-line short"></div>
    </div>
    <div class="announcement-skeleton" aria-hidden="true">
      <div class="skeleton-line"></div>
      <div class="skeleton-line short"></div>
    </div>
  `;

  fetch('announcements.json')
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
      return response.json();
    })
    .then((announcements) => {
      appState.announcements = Array.isArray(announcements) ? announcements : [];
      applyAnnouncementFilters();
    })
    .catch((error) => {
      console.warn('Fetch announcements failed, loading local fallback:', error);
      appState.announcements = [...APP_CONFIG.fallbackAnnouncements];
      applyAnnouncementFilters();
    });
}

function applyAnnouncementFilters() {
  const filterType = appState.announcementFilter;
  const query = appState.announcementQuery.trim().toLowerCase();

  const filtered = appState.announcements
    .filter((item) => item && typeof item.title === 'string' && typeof item.message === 'string')
    .filter((item) => filterType === 'all' || item.type === filterType)
    .filter((item) => {
      if (!query) return true;
      return item.title.toLowerCase().includes(query) || item.message.toLowerCase().includes(query);
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  renderAnnouncements(filtered);
}

function renderAnnouncements(announcements) {
  const container = document.getElementById('announcement-list');
  const countEl = document.getElementById('announcement-count');
  if (!container) return;

  container.innerHTML = '';

  if (countEl) {
    countEl.textContent = `${announcements.length} of ${appState.announcements.length} notices`;
  }

  if (announcements.length === 0) {
    container.innerHTML = `
      <div class="announcement-empty">
        <p>No announcements match your current filter or search.</p>
      </div>
    `;
    return;
  }

  const fragment = document.createDocumentFragment();

  announcements.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'announcement-item';
    card.dataset.type = item.type ?? 'info';
    card.dataset.id = String(item.id ?? generateId('ann'));

    let badgeLabel = 'NOTICE';
    let iconEmoji = '📢';
    switch (item.type) {
      case 'important':
        badgeLabel = 'IMPORTANT';
        iconEmoji = '🔔';
        break;
      case 'warning':
        badgeLabel = 'REMINDER';
        iconEmoji = '⚠️';
        break;
      default:
        badgeLabel = 'NOTICE';
        iconEmoji = '📢';
        break;
    }

    card.innerHTML = `
      <div class="announcement-header">
        <span class="announcement-badge badge-${item.type ?? 'info'}">${badgeLabel}</span>
        <time class="announcement-date" datetime="${item.date}">${formatDate(item.date)}</time>
      </div>
      <h3 class="announcement-title">${iconEmoji} ${item.title}</h3>
      <p class="announcement-text">${item.message}</p>
    `;

    fragment.appendChild(card);
  });

  container.appendChild(fragment);

  requestAnimationFrame(() => {
    container.querySelectorAll('.announcement-item').forEach((item, index) => {
      setTimeout(() => item.classList.add('visible'), index * 70);
    });
  });
}

function initAnnouncementControls() {
  const filterGroup = document.querySelector('#announcements .filter-pills');
  const searchInput = document.getElementById('announcement-search');

  if (filterGroup) {
    filterGroup.addEventListener('click', (event) => {
      const btn = event.target.closest('.filter-pill');
      if (!btn) return;
      filterGroup.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      appState.announcementFilter = btn.dataset.filter ?? 'all';
      applyAnnouncementFilters();
    });
  }

  if (searchInput) {
    const onSearch = debounce((value) => {
      appState.announcementQuery = value;
      applyAnnouncementFilters();
    }, 200);
    searchInput.addEventListener('input', (event) => onSearch(event.target.value));
  }
}


// ==============================================================================
// 7. INTERACTIVE CEREMONY SCHEDULE TABLE (Unit II & V)
// ==============================================================================

function initScheduleTable() {
  const table = document.getElementById('schedule-table');
  const filterBar = document.getElementById('schedule-filter-bar');
  if (!table) return;

  const savedIds = readFromStorage(APP_CONFIG.storageKeys.itinerary, []);
  appState.itinerary = Array.isArray(savedIds) ? savedIds : [];

  const syncRows = () => {
    const rows = table.querySelectorAll('tbody tr[data-schedule-id]');
    rows.forEach((row) => {
      const id = row.dataset.scheduleId;
      const isSaved = appState.itinerary.includes(id);
      row.classList.toggle('bookmarked', isSaved);
      const tag = row.querySelector('.itinerary-tag');
      if (tag) tag.textContent = isSaved ? '✓ Saved' : '+ Save';
    });

    const countEl = document.getElementById('saved-itinerary-count');
    if (countEl) countEl.textContent = String(appState.itinerary.length);
  };

  const toggleRowBookmark = (row) => {
    const id = row.dataset.scheduleId;
    if (!id) return;
    if (appState.itinerary.includes(id)) {
      appState.itinerary = appState.itinerary.filter((item) => item !== id);
    } else {
      appState.itinerary = [...appState.itinerary, id];
    }
    saveToStorage(APP_CONFIG.storageKeys.itinerary, appState.itinerary);
    syncRows();
  };

  table.querySelector('tbody')?.addEventListener('click', (event) => {
    const row = event.target.closest('tr[data-schedule-id]');
    if (row) toggleRowBookmark(row);
  });

  table.querySelector('tbody')?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      const row = event.target.closest('tr[data-schedule-id]');
      if (row) {
        event.preventDefault();
        toggleRowBookmark(row);
      }
    }
  });

  if (filterBar) {
    filterBar.addEventListener('click', (event) => {
      const btn = event.target.closest('.filter-pill');
      if (!btn) return;
      filterBar.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');

      const venueFilter = btn.dataset.venueFilter ?? 'all';
      table.querySelectorAll('tbody tr').forEach((row) => {
        const matches = venueFilter === 'all' || row.dataset.venueCat === venueFilter;
        row.hidden = !matches;
      });
    });
  }

  syncRows();
}


// ==============================================================================
// 8. FORM VALIDATION & GRADUATE REGISTRATION (RegExp, HOF, Web Storage)
// ==============================================================================

const FORM_VALIDATORS = {
  studentname: createFieldValidator(
    /^[A-Za-z.\s]{2,50}$/,
    'Full name must be 2–50 alphabetic characters.'
  ),
  registrationnumber: createFieldValidator(
    /^[A-Z0-9]{5,15}$/i,
    'Registration number must be 5–15 alphanumeric characters (e.g., 12203456).'
  ),
  programme: createFieldValidator(
    /^.{3,100}$/,
    'Programme name must be at least 3 characters.'
  ),
  Section: createFieldValidator(
    /^.{2,40}$/,
    'Please enter your school or section code (e.g., K22CS).'
  ),
  graduationyear: createFieldValidator(
    /^(20[2-3][0-9])$/,
    'Graduation year must be between 2020 and 2039.',
    (val) => {
      const year = parseInt(val, 10);
      return year >= 2020 && year <= 2039;
    }
  ),
  email: createFieldValidator(
    /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    'Please enter a valid email address.'
  ),
  phone: createFieldValidator(
    /^[0-9]{10}$/,
    'Phone number must be exactly 10 numeric digits.'
  ),
  degree: createFieldValidator(
    /^.{3,100}$/,
    'Please specify your degree title.'
  ),
  cgpa: createFieldValidator(
    /^(10(\.0{1,2})?|[0-9](\.[0-9]{1,2})?)$/,
    'CGPA must be between 0.00 and 10.00.',
    (val) => {
      const num = parseFloat(val);
      return !isNaN(num) && num >= 0 && num <= 10;
    }
  ),
  birthdate: createFieldValidator(
    /^\d{4}-\d{2}-\d{2}$/,
    'Please select a valid date of birth.',
    (val) => {
      const dob = new Date(val);
      const minDate = new Date('1960-01-01');
      const maxDate = new Date('2012-12-31');
      return !isNaN(dob.getTime()) && dob >= minDate && dob <= maxDate;
    }
  )
};

function validateSingleField(inputElement) {
  if (!inputElement) return true;
  const fieldId = inputElement.id;
  const validator = FORM_VALIDATORS[fieldId];
  if (!validator) return true;

  const { isValid, message } = validator(inputElement.value ?? '');
  const errorSpan = document.getElementById(`error-${fieldId}`);

  if (isValid) {
    inputElement.classList.remove('invalid');
    inputElement.classList.add('valid');
    inputElement.removeAttribute('aria-invalid');
    if (errorSpan) errorSpan.textContent = '';
  } else {
    inputElement.classList.remove('valid');
    inputElement.classList.add('invalid');
    inputElement.setAttribute('aria-invalid', 'true');
    if (errorSpan) errorSpan.textContent = message;
  }

  return isValid;
}

function updateHonoursBadge(cgpaValue) {
  const badge = document.getElementById('cgpa-honours-badge');
  if (badge) badge.textContent = getHonoursLabel(cgpaValue);
}

function initFormValidation() {
  const fieldIds = Object.keys(FORM_VALIDATORS);
  const debouncedValidate = debounce((target) => validateSingleField(target), 220);

  fieldIds.forEach((id) => {
    const input = document.getElementById(id);
    if (!input) return;

    input.addEventListener('input', (event) => {
      debouncedValidate(event.target);
      if (id === 'cgpa') updateHonoursBadge(event.target.value);
    });

    input.addEventListener('blur', (event) => {
      validateSingleField(event.target);
    });

    input.addEventListener('keyup', (event) => {
      if (id === 'registrationnumber') {
        event.target.value = event.target.value.toUpperCase();
      }
    });
  });

  const attendanceBox = document.getElementById('attendance');
  if (attendanceBox) {
    attendanceBox.addEventListener('change', () => {
      const errorMsg = document.getElementById('error-attendance');
      if (errorMsg) {
        errorMsg.textContent = attendanceBox.checked ? '' : 'You must confirm ceremony attendance.';
      }
    });
  }
}

function initRegistration() {
  const form = document.getElementById('registration-form');
  const fillSampleBtn = document.getElementById('fill-sample-btn');
  const clearFormBtn = document.getElementById('clear-form-btn');
  if (!form) return;

  const fieldIds = Object.keys(FORM_VALIDATORS);

  if (fillSampleBtn) {
    fillSampleBtn.addEventListener('click', () => {
      const sampleValues = {
        studentname: 'Sanya Sharma',
        registrationnumber: '12204891',
        programme: 'B.Tech Computer Science and Engineering',
        Section: 'School of CSE / K22CS',
        graduationyear: '2027',
        email: 'sanya.sharma@lpu.in',
        phone: '9876543210',
        degree: 'Bachelor of Technology (Honours)',
        cgpa: '9.18',
        birthdate: '2004-08-14'
      };

      for (const id in sampleValues) {
        if (Object.prototype.hasOwnProperty.call(sampleValues, id)) {
          const el = document.getElementById(id);
          if (el) {
            el.value = sampleValues[id];
            validateSingleField(el);
          }
        }
      }

      const attendanceBox = document.getElementById('attendance');
      if (attendanceBox) attendanceBox.checked = true;
      const errAtt = document.getElementById('error-attendance');
      if (errAtt) errAtt.textContent = '';

      updateHonoursBadge(sampleValues.cgpa);
      toastManager.show('Sample graduate profile populated. Click "Save Registration" to store.', 'info', 3000);
    });
  }

  if (clearFormBtn) {
    clearFormBtn.addEventListener('click', () => {
      form.reset();
      fieldIds.forEach((id) => {
        const el = document.getElementById(id);
        const err = document.getElementById(`error-${id}`);
        if (el) {
          el.classList.remove('valid', 'invalid');
          el.removeAttribute('aria-invalid');
        }
        if (err) err.textContent = '';
      });
      const feedbackMsg = document.getElementById('registrationmessage');
      if (feedbackMsg) feedbackMsg.textContent = '';
      updateHonoursBadge('');
      localStorage.removeItem(APP_CONFIG.storageKeys.registration);
      appState.registration = { completed: false, data: null };
      updateProfileHeader(null);
      initGreeting();
      updateProgressTracker();
      toastManager.show('Registration form cleared.', 'info', 2200);
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const inputsToValidate = fieldIds.map((id) => document.getElementById(id)).filter(Boolean);
    const allFieldsValid = inputsToValidate.every((input) => validateSingleField(input));

    const attendanceBox = document.getElementById('attendance');
    const isAttendanceConfirmed = attendanceBox ? attendanceBox.checked : true;
    const attError = document.getElementById('error-attendance');
    if (attError) {
      attError.textContent = isAttendanceConfirmed ? '' : 'Please check the box to confirm in-person attendance.';
    }

    if (!allFieldsValid || !isAttendanceConfirmed) {
      const firstInvalid = inputsToValidate.find((input) => input.classList.contains('invalid'));
      if (firstInvalid) firstInvalid.focus();
      toastManager.show('Please resolve the highlighted form errors before saving.', 'error');
      return;
    }

    const registrationRecord = {
      name: document.getElementById('studentname').value.trim(),
      regNo: document.getElementById('registrationnumber').value.trim().toUpperCase(),
      programme: document.getElementById('programme').value.trim(),
      section: document.getElementById('Section').value.trim(),
      graduationYear: parseInt(document.getElementById('graduationyear').value, 10),
      email: document.getElementById('email').value.trim().toLowerCase(),
      phone: document.getElementById('phone').value.trim(),
      degree: document.getElementById('degree').value.trim(),
      cgpa: parseFloat(document.getElementById('cgpa').value),
      birthdate: document.getElementById('birthdate').value,
      attendanceConfirmed: isAttendanceConfirmed,
      submittedAt: new Date().toISOString()
    };

    appState = {
      ...appState,
      registration: { completed: true, data: { ...registrationRecord } }
    };

    saveToStorage(APP_CONFIG.storageKeys.registration, registrationRecord);

    const feedbackMsg = document.getElementById('registrationmessage');
    if (feedbackMsg) {
      feedbackMsg.textContent = `✓ Registration saved for ${registrationRecord.name} (${registrationRecord.regNo}).`;
    }

    updateProfileHeader(registrationRecord);
    initGreeting();
    updateProgressTracker();
    toastManager.show(`Registration saved successfully for ${registrationRecord.name}!`, 'success');
  });
}


// ==============================================================================
// 9. INTERACTIVE SVG ROBE CUSTOMIZER (Unit I SVG + Unit V Events)
// ==============================================================================

function updateRobePreview(size, trimColor, trimName) {
  const titleEl = document.getElementById('robe-preview-title');
  const sizeTextEl = document.getElementById('robe-svg-size-text');
  const measureEl = document.getElementById('robe-measurements');
  const stolePath = document.getElementById('robe-stole-path');
  const trimLeft = document.getElementById('robe-trim-left');
  const trimRight = document.getElementById('robe-trim-right');

  if (titleEl) titleEl.textContent = `Size ${size} · ${trimName}`;
  if (sizeTextEl) sizeTextEl.textContent = size;
  if (measureEl) measureEl.textContent = APP_CONFIG.robeDimensions[size] ?? '';

  [stolePath, trimLeft, trimRight].forEach((svgEl) => {
    if (svgEl) svgEl.setAttribute('fill', trimColor);
  });
}

function initRobe() {
  const robeSelect = document.getElementById('robesize');
  const trimRadios = document.querySelectorAll('input[name="robetrim"]');
  const continueRobeBtn = document.getElementById('continuerobe');
  if (!continueRobeBtn) return;

  const getSelectedTrim = () => {
    const checked = document.querySelector('input[name="robetrim"]:checked');
    return {
      color: checked ? checked.value : '#D5AA63',
      name: checked?.dataset.trimName ?? 'Engineering Gold'
    };
  };

  const syncPreview = () => {
    const size = robeSelect ? robeSelect.value : 'M';
    const { color, name } = getSelectedTrim();
    updateRobePreview(size, color, name);
  };

  if (robeSelect) robeSelect.addEventListener('change', syncPreview);
  trimRadios.forEach((radio) => radio.addEventListener('change', syncPreview));

  continueRobeBtn.addEventListener('click', () => {
    const size = robeSelect ? robeSelect.value : 'M';
    const { color, name } = getSelectedTrim();

    const robeRecord = {
      size,
      trimColor: color,
      trimName: name,
      depositAmount: APP_CONFIG.robeDeposit,
      selectedAt: new Date().toISOString()
    };

    appState = {
      ...appState,
      robe: { completed: true, size, trimColor: color, trimName: name, depositPaid: true }
    };

    saveToStorage(APP_CONFIG.storageKeys.robe, robeRecord);
    updateProgressTracker();
    toastManager.show(`Robe Size ${size} (${name}) confirmed!`, 'success');
  });
}


// ==============================================================================
// 10. GUEST PASSES & HTML5 DRAG-AND-DROP SEATING ALLOCATOR
// ==============================================================================

function renderGuestInputs(count, savedDetails = []) {
  const container = document.getElementById('guest-names-container');
  if (!container) return;

  container.innerHTML = '';

  const guestCards = document.querySelectorAll('.guest-option');
  guestCards.forEach((card, index) => {
    card.classList.toggle('active-guest', index < count);
    card.style.opacity = index < count ? '1' : '0.55';
  });

  // Enable/disable draggable badges based on guest count
  const badge1 = document.getElementById('drag-guest1');
  const badge2 = document.getElementById('drag-guest2');
  if (badge1) {
    badge1.classList.toggle('disabled-badge', count < 1);
    badge1.setAttribute('draggable', count >= 1 ? 'true' : 'false');
  }
  if (badge2) {
    badge2.classList.toggle('disabled-badge', count < 2);
    badge2.setAttribute('draggable', count >= 2 ? 'true' : 'false');
  }

  for (let i = 1; i <= count; i += 1) {
    const existing = savedDetails[i - 1] ?? {};
    const fieldWrap = document.createElement('div');
    fieldWrap.className = 'form-field';

    const label = document.createElement('label');
    label.setAttribute('for', `guest-name-${i}`);
    label.textContent = `Guest ${i} Full Name`;

    const input = document.createElement('input');
    input.type = 'text';
    input.id = `guest-name-${i}`;
    input.placeholder = `Enter Guest ${i} full name`;
    input.value = existing.name ?? '';
    input.maxLength = 50;

    input.addEventListener('input', (event) => {
      const badgeLabel = document.getElementById(`drag-label-guest${i}`);
      if (badgeLabel) {
        const typed = event.target.value.trim();
        badgeLabel.textContent = typed ? `🎟️ ${typed}` : `🎟️ Guest ${i}`;
      }
    });

    fieldWrap.appendChild(label);
    fieldWrap.appendChild(input);
    container.appendChild(fieldWrap);
  }
}

function initGuests() {
  const guestSelect = document.getElementById('guestcount');
  const continueGuestsBtn = document.getElementById('continueguests');
  if (!continueGuestsBtn) return;

  if (guestSelect) {
    guestSelect.addEventListener('change', (event) => {
      const count = parseInt(event.target.value, 10);
      renderGuestInputs(count, appState.guests.details);
    });
  }

  continueGuestsBtn.addEventListener('click', () => {
    const guestCount = guestSelect ? parseInt(guestSelect.value, 10) : 0;
    const details = [];

    for (let i = 1; i <= guestCount; i += 1) {
      const nameInput = document.getElementById(`guest-name-${i}`);
      const guestName = nameInput?.value.trim() || `Guest #${i}`;
      if (guestName.length < 2) {
        toastManager.show(`Please enter a valid name for Guest ${i}.`, 'error');
        nameInput?.focus();
        return;
      }
      details.push({ slot: i, name: guestName });
    }

    const guestRecord = {
      count: guestCount,
      details,
      maxAllowed: APP_CONFIG.maxGuests,
      confirmedAt: new Date().toISOString()
    };

    appState = {
      ...appState,
      guests: { completed: true, count: guestCount, details }
    };

    saveToStorage(APP_CONFIG.storageKeys.guests, guestRecord);
    updateProgressTracker();
    toastManager.show(`Guest passes updated: ${guestCount} issued.`, 'success');
  });
}

function moveBadgeToZone(badgeEl, targetZoneEl, notify = true) {
  if (!badgeEl || !targetZoneEl) return;

  const dropContainer = targetZoneEl.id === 'zone-pool'
    ? document.getElementById('drag-items') || targetZoneEl
    : targetZoneEl;

  dropContainer.appendChild(badgeEl);

  const guestId = badgeEl.dataset.guestId;
  const zoneId = targetZoneEl.dataset.zone ?? 'pool';
  appState.seats = { ...appState.seats, [guestId]: zoneId };
  saveToStorage(APP_CONFIG.storageKeys.seats, appState.seats);
  updateDigitalPass();

  if (notify) {
    const zoneName = targetZoneEl.dataset.zoneName ?? 'Selected Zone';
    toastManager.show(`Moved to ${zoneName}`, 'info', 2200);
  }
}

function initDragAndDrop() {
  const dragItems = document.querySelectorAll('.drag-item');
  const dropZones = document.querySelectorAll('.drop-zone');
  const resetBtn = document.getElementById('reset-seating-btn');
  const dndSection = document.getElementById('drag-drop-section');

  dragItems.forEach((item) => {
    item.addEventListener('dragstart', (event) => {
      if (item.classList.contains('disabled-badge')) {
        event.preventDefault();
        return;
      }
      const guestId = item.dataset.guestId || item.id;
      event.dataTransfer.setData('text/plain', guestId);
      event.dataTransfer.effectAllowed = 'move';
      item.classList.add('dragging');
    });

    item.addEventListener('dragend', () => {
      item.classList.remove('dragging');
    });
  });

  dropZones.forEach((zone) => {
    zone.addEventListener('dragover', (event) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      zone.classList.add('drag-over');
    });

    zone.addEventListener('dragenter', (event) => {
      event.preventDefault();
      zone.classList.add('drag-over');
    });

    zone.addEventListener('dragleave', (event) => {
      if (!zone.contains(event.relatedTarget)) {
        zone.classList.remove('drag-over');
      }
    });

    zone.addEventListener('drop', (event) => {
      event.preventDefault();
      zone.classList.remove('drag-over');

      const draggedId = event.dataTransfer.getData('text/plain');
      const draggedElement = document.querySelector(`.drag-item[data-guest-id="${draggedId}"]`) ||
        document.getElementById(draggedId);

      if (draggedElement) {
        moveBadgeToZone(draggedElement, zone, true);
      }
    });
  });

  // Keyboard-accessible quick move buttons (F / M / B) via Event Delegation
  if (dndSection) {
    dndSection.addEventListener('click', (event) => {
      const moveBtn = event.target.closest('.zone-move-btn');
      if (!moveBtn) return;
      const badgeEl = moveBtn.closest('.drag-item');
      const targetZoneKey = moveBtn.dataset.moveTo;
      const targetZone = document.querySelector(`.drop-zone[data-zone="${targetZoneKey}"]`);
      moveBadgeToZone(badgeEl, targetZone, true);
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      const poolZone = document.getElementById('zone-pool');
      dragItems.forEach((item) => moveBadgeToZone(item, poolZone, false));
      toastManager.show('All seating zones reset to waiting pool.', 'info', 2200);
    });
  }
}


// ==============================================================================
// 11. AUDIO & VIDEO MULTIMEDIA EVENTS (Unit V)
// ==============================================================================

function initAudioPlayer() {
  const audio = document.getElementById('audio-element');
  const playBtn = document.getElementById('audio-play-btn');
  const progressContainer = document.getElementById('audio-progress-container');
  const progressBar = document.getElementById('audio-progress-bar');
  const timeDisplay = document.getElementById('audio-time');
  const muteBtn = document.getElementById('audio-mute-btn');
  const volumeSlider = document.getElementById('audio-volume');
  const speedSelect = document.getElementById('audio-speed');
  const statusBadge = document.getElementById('audio-status-badge');

  if (!audio || !playBtn) return;

  audio.volume = volumeSlider ? parseFloat(volumeSlider.value) : 0.8;

  const setAudioStatus = (label, cls) => {
    if (!statusBadge) return;
    statusBadge.textContent = label;
    statusBadge.className = `status ${cls}`;
  };

  playBtn.addEventListener('click', () => {
    if (audio.paused || audio.ended) {
      audio.play().catch((err) => {
        console.warn('Audio play prevented or source unavailable:', err);
        setAudioStatus('Unavailable', 'status-review');
        toastManager.show('Audio stream unavailable offline or blocked by browser.', 'warning', 3200);
      });
    } else {
      audio.pause();
    }
  });

  audio.addEventListener('play', () => {
    playBtn.classList.add('playing');
    playBtn.setAttribute('aria-label', 'Pause audio');
    setAudioStatus('Playing', 'status-completed');
  });

  audio.addEventListener('pause', () => {
    playBtn.classList.remove('playing');
    playBtn.setAttribute('aria-label', 'Play audio');
    setAudioStatus('Paused', 'status-neutral');
  });

  audio.addEventListener('loadedmetadata', () => {
    if (timeDisplay) timeDisplay.textContent = `0:00 / ${formatTime(audio.duration)}`;
  });

  audio.addEventListener('timeupdate', () => {
    const duration = audio.duration || 1;
    const pct = Math.min((audio.currentTime / duration) * 100, 100);
    if (progressBar) progressBar.style.width = `${pct}%`;
    if (progressContainer) progressContainer.setAttribute('aria-valuenow', String(Math.round(pct)));
    if (timeDisplay) timeDisplay.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
  });

  audio.addEventListener('ended', () => {
    playBtn.classList.remove('playing');
    if (progressBar) progressBar.style.width = '0%';
    setAudioStatus('Completed', 'status-neutral');
  });

  audio.addEventListener('error', () => {
    setAudioStatus('Offline', 'status-pending');
  });

  if (progressContainer) {
    progressContainer.addEventListener('click', (event) => {
      const rect = progressContainer.getBoundingClientRect();
      const ratio = Math.max(0, Math.min((event.clientX - rect.left) / rect.width, 1));
      if (Number.isFinite(audio.duration)) audio.currentTime = ratio * audio.duration;
    });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener('input', (event) => {
      audio.volume = parseFloat(event.target.value);
      audio.muted = audio.volume === 0;
      if (muteBtn) muteBtn.textContent = audio.muted ? '🔇' : '🔊';
    });
  }

  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      audio.muted = !audio.muted;
      muteBtn.textContent = audio.muted ? '🔇' : '🔊';
    });
  }

  if (speedSelect) {
    speedSelect.addEventListener('change', (event) => {
      audio.playbackRate = parseFloat(event.target.value);
    });
  }
}

function initVideoPlayer() {
  const video = document.getElementById('campus-video');
  const statusBadge = document.getElementById('video-status-badge');
  if (!video || !statusBadge) return;

  video.addEventListener('play', () => {
    statusBadge.textContent = 'Playing';
    statusBadge.className = 'status status-completed';
  });

  video.addEventListener('pause', () => {
    statusBadge.textContent = 'Paused';
    statusBadge.className = 'status status-neutral';
  });

  video.addEventListener('ended', () => {
    statusBadge.textContent = 'Finished';
    statusBadge.className = 'status status-completed';
  });

  video.addEventListener('error', () => {
    statusBadge.textContent = 'Poster Preview';
    statusBadge.className = 'status status-review';
  });
}


// ==============================================================================
// 12. CEREMONY GUIDE, FAQ SEARCH & ACCORDION, GEOLOCATION
// ==============================================================================

function initCeremonyGuide() {
  const checkBox = document.getElementById('protocol-read-check');
  const ackButton = document.getElementById('btn-acknowledge-guide');
  if (!ackButton) return;

  ackButton.addEventListener('click', () => {
    if (checkBox && !checkBox.checked) {
      toastManager.show('Please check the agreement box before acknowledging.', 'warning');
      checkBox.focus();
      return;
    }

    appState = {
      ...appState,
      ceremony: { completed: true, acknowledgedAt: new Date().toISOString() }
    };

    saveToStorage(APP_CONFIG.storageKeys.ceremony, 'true');
    ackButton.textContent = '✓ Guidelines Acknowledged';
    ackButton.disabled = true;
    if (checkBox) checkBox.checked = true;

    updateProgressTracker();
    toastManager.show('Ceremony guidelines acknowledged.', 'success');
  });
}

function initFAQ() {
  const faqSection = document.getElementById('faq-section');
  const faqSearch = document.getElementById('faq-search');
  if (!faqSection) return;

  faqSection.addEventListener('click', (event) => {
    const questionBtn = event.target.closest('.faq-question');
    if (!questionBtn) return;

    const faqItem = questionBtn.closest('.faq-item');
    if (!faqItem) return;

    const isCurrentlyActive = faqItem.classList.contains('active');

    for (const item of faqSection.querySelectorAll('.faq-item')) {
      if (item !== faqItem && item.classList.contains('active')) {
        item.classList.remove('active');
        item.querySelector('.faq-question')?.setAttribute('aria-expanded', 'false');
      }
    }

    faqItem.classList.toggle('active', !isCurrentlyActive);
    questionBtn.setAttribute('aria-expanded', !isCurrentlyActive ? 'true' : 'false');
  });

  if (faqSearch) {
    const filterFAQs = debounce((query) => {
      const q = query.trim().toLowerCase();
      faqSection.querySelectorAll('.faq-item').forEach((item) => {
        const text = item.textContent.toLowerCase();
        item.hidden = q.length > 0 && !text.includes(q);
      });
    }, 180);

    faqSearch.addEventListener('input', (event) => filterFAQs(event.target.value));
  }
}

function renderGeolocationResult(latitude, longitude, accuracy, sourceLabel = 'Your Live GPS Location') {
  const geoResultContainer = document.getElementById('geo-result');
  if (!geoResultContainer) return;

  const distanceKm = calculateDistance(
    latitude,
    longitude,
    APP_CONFIG.venue.lat,
    APP_CONFIG.venue.lng
  );

  geoResultContainer.innerHTML = `
    <dl class="geo-details-list">
      <dt>${sourceLabel}:</dt>
      <dd>${latitude.toFixed(4)}° N, ${longitude.toFixed(4)}° E (±${Math.round(accuracy)}m accuracy)</dd>

      <dt>Convocation Venue:</dt>
      <dd>${APP_CONFIG.venue.name}, ${APP_CONFIG.venue.city}</dd>

      <dt>Auditorium Coordinates:</dt>
      <dd>${APP_CONFIG.venue.lat.toFixed(4)}° N, ${APP_CONFIG.venue.lng.toFixed(4)}° E</dd>

      <dt>Direct Distance:</dt>
      <dd><strong class="highlight-distance">${distanceKm.toFixed(2)} km</strong> away from venue</dd>

      <dt>Navigation Link:</dt>
      <dd>
        <a href="https://www.google.com/maps/dir/?api=1&destination=${APP_CONFIG.venue.lat},${APP_CONFIG.venue.lng}"
           target="_blank"
           rel="noopener noreferrer"
           class="geo-nav-link">
           Open Directions in Google Maps &rarr;
        </a>
      </dd>
    </dl>
  `;

  toastManager.show(`Distance to auditorium: ${distanceKm.toFixed(2)} km`, 'success');
}

function initGeolocation() {
  const geoBtn = document.getElementById('geolocation-btn');
  const sampleBtn = document.getElementById('geo-sample-btn');
  const geoResultContainer = document.getElementById('geo-result');

  if (sampleBtn) {
    sampleBtn.addEventListener('click', () => {
      const { latitude, longitude, accuracy } = APP_CONFIG.mainGateCoords;
      renderGeolocationResult(latitude, longitude, accuracy, 'Simulated Main Gate');
    });
  }

  if (!geoBtn) return;

  geoBtn.addEventListener('click', () => {
    if (!('geolocation' in navigator)) {
      if (geoResultContainer) {
        geoResultContainer.innerHTML = '<p class="geo-error">Geolocation is not supported by your browser.</p>';
      }
      toastManager.show('Geolocation not supported.', 'error');
      return;
    }

    geoBtn.disabled = true;
    const btnSpan = geoBtn.querySelector('span');
    if (btnSpan) btnSpan.textContent = 'Locating...';

    navigator.geolocation.getCurrentPosition(
      (position) => {
        geoBtn.disabled = false;
        if (btnSpan) btnSpan.textContent = 'Recalculate Distance';
        const { latitude, longitude, accuracy } = position.coords;
        appState.userCoordinates = { latitude, longitude, accuracy };
        renderGeolocationResult(latitude, longitude, accuracy);
      },
      (error) => {
        geoBtn.disabled = false;
        if (btnSpan) btnSpan.textContent = 'Get My Location & Distance';

        let errorMessage = 'Unable to retrieve your location.';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location permission denied. You can click "Simulate Campus Gate" to test distance calculation.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location unavailable. Try "Simulate Campus Gate" to test.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out.';
            break;
          default:
            errorMessage = `Geolocation error: ${error.message}`;
            break;
        }

        if (geoResultContainer) {
          geoResultContainer.innerHTML = `<p class="geo-error">⚠️ ${errorMessage}</p>`;
        }
        toastManager.show(errorMessage, 'warning', 4500);
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
    );
  });
}


// ==============================================================================
// 13. PROGRESS TRACKER, DIGITAL CONVOCATION PASS & SUBMISSION
// ==============================================================================

function updateDigitalPass() {
  const reg = appState.registration.data;
  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  if (appState.registration.completed && reg) {
    setText('pass-name', reg.name);
    setText('pass-regno', reg.regNo);
    setText('pass-programme', reg.programme);
    setText('pass-cgpa', `${reg.cgpa.toFixed(2)} (${getHonoursLabel(reg.cgpa).replace(/^[^\w]+/, '')})`);
    setText('pass-id-code', `ID: CONVOCA-${reg.regNo}`);
  } else {
    setText('pass-name', 'Not Registered Yet');
    setText('pass-regno', '—');
    setText('pass-programme', '—');
    setText('pass-cgpa', '—');
    setText('pass-id-code', 'ID: CONVOCA-PENDING');
  }

  setText(
    'pass-robe',
    appState.robe.completed
      ? `Size ${appState.robe.size} · ${appState.robe.trimName}`
      : 'Pending'
  );

  setText(
    'pass-guests',
    appState.guests.completed
      ? `${appState.guests.count} Pass${appState.guests.count === 1 ? '' : 'es'} Issued`
      : 'Pending'
  );

  const seatLabels = { pool: 'Pool', front: 'Front', middle: 'Middle', back: 'Back' };
  const activeSeatSummary = [`You: ${seatLabels[appState.seats.self] ?? 'Pool'}`];
  if (appState.guests.count >= 1) activeSeatSummary.push(`G1: ${seatLabels[appState.seats.guest1] ?? 'Pool'}`);
  if (appState.guests.count >= 2) activeSeatSummary.push(`G2: ${seatLabels[appState.seats.guest2] ?? 'Pool'}`);
  setText('pass-seating', activeSeatSummary.join(' · '));

  if (appState.submitted) {
    setText('pass-status', '✓ Verified & Submitted');
  } else if (appState.completedSteps === appState.totalSteps) {
    setText('pass-status', 'Ready to Submit');
  } else {
    setText('pass-status', `In Progress (${appState.completedSteps}/4)`);
  }
}

function updateProgressTracker() {
  const stepMap = {
    registration: appState.registration.completed,
    robe: appState.robe.completed,
    guests: appState.guests.completed,
    ceremony: appState.ceremony.completed
  };

  const completedCount = Object.values(stepMap).reduce((acc, curr) => acc + (curr ? 1 : 0), 0);
  appState.completedSteps = completedCount;
  const percentage = Math.round((completedCount / appState.totalSteps) * 100);

  // Circular SVG Ring
  const circumference = 2 * Math.PI * 52; // ~326.73
  const ringFill = document.getElementById('progress-ring-fill');
  if (ringFill) {
    ringFill.style.strokeDashoffset = String(circumference * (1 - percentage / 100));
  }

  const pctEl = document.getElementById('progress-percentage-display');
  if (pctEl) pctEl.textContent = `${percentage}%`;

  const barFill = document.getElementById('dashboard-progress-fill');
  if (barFill) barFill.style.width = `${percentage}%`;

  const track = document.getElementById('progress-track');
  if (track) track.setAttribute('aria-valuenow', String(percentage));

  const stepsLabel = document.getElementById('steps-completed-label');
  if (stepsLabel) stepsLabel.textContent = `${completedCount} of ${appState.totalSteps} steps completed`;

  const appStatus = document.getElementById('dashboard-app-status');
  const appMsg = document.getElementById('dashboard-app-message');
  if (appStatus) {
    if (appState.submitted) {
      appStatus.textContent = 'Submitted';
      appStatus.className = 'status status-completed';
      if (appMsg) appMsg.textContent = 'Your application is officially recorded! Print your Digital Pass below.';
    } else if (percentage === 100) {
      appStatus.textContent = 'Ready for Submission';
      appStatus.className = 'status status-completed';
      if (appMsg) appMsg.textContent = 'All 4 steps completed! Head to My Application to submit.';
    } else if (percentage > 0) {
      appStatus.textContent = 'In Progress';
      appStatus.className = 'status status-review';
      if (appMsg) appMsg.textContent = `Complete ${appState.totalSteps - completedCount} more step(s) to unlock final submission.`;
    } else {
      appStatus.textContent = 'Not Started';
      appStatus.className = 'status status-pending';
    }
  }

  // Update Application Checklist Badges
  const regBadge = document.getElementById('registrationstatus');
  if (regBadge) {
    regBadge.textContent = appState.registration.completed ? 'Completed' : 'Pending';
    regBadge.className = `status ${appState.registration.completed ? 'status-completed' : 'status-pending'}`;
  }

  const robeBadge = document.getElementById('robestatus');
  if (robeBadge) {
    robeBadge.textContent = appState.robe.completed ? `Size ${appState.robe.size}` : 'Pending';
    robeBadge.className = `status ${appState.robe.completed ? 'status-completed' : 'status-pending'}`;
  }

  const guestBadge = document.getElementById('gueststatus');
  if (guestBadge) {
    guestBadge.textContent = appState.guests.completed
      ? `${appState.guests.count} Pass${appState.guests.count === 1 ? '' : 'es'} Issued`
      : 'Pending';
    guestBadge.className = `status ${appState.guests.completed ? 'status-completed' : 'status-pending'}`;
  }

  const ceremonyBadge = document.getElementById('ceremonystatus');
  if (ceremonyBadge) {
    ceremonyBadge.textContent = appState.ceremony.completed ? 'Acknowledged' : 'Pending';
    ceremonyBadge.className = `status ${appState.ceremony.completed ? 'status-completed' : 'status-pending'}`;
  }

  // Update Top Overview Cards
  const cardReg = document.getElementById('card-status-reg');
  if (cardReg) {
    cardReg.textContent = appState.registration.completed ? 'Completed' : 'Not Started';
    cardReg.className = `status ${appState.registration.completed ? 'status-completed' : 'status-pending'}`;
  }

  const cardRobe = document.getElementById('card-status-robe');
  if (cardRobe) {
    cardRobe.textContent = appState.robe.completed ? `Size ${appState.robe.size}` : 'Pending';
    cardRobe.className = `status ${appState.robe.completed ? 'status-completed' : 'status-review'}`;
  }

  const cardGuests = document.getElementById('card-status-guests');
  if (cardGuests) {
    cardGuests.textContent = appState.guests.completed
      ? `${appState.guests.count} / ${APP_CONFIG.maxGuests} Requested`
      : '0 / 2 Requested';
    cardGuests.className = `status ${appState.guests.completed ? 'status-completed' : 'status-neutral'}`;
  }

  const sidebarNote = document.getElementById('sidebar-progress-text');
  if (sidebarNote) {
    sidebarNote.textContent = `${completedCount}/4 steps done (${percentage}%). ${appState.submitted ? 'Application verified!' : 'Keep going!'}`;
  }

  updateDigitalPass();
}

function triggerConfettiCelebration() {
  const particleCount = 45;
  const symbols = ['🎓', '⭐', '✨', '📜', '🎉'];

  for (let i = 0; i < particleCount; i += 1) {
    const particle = document.createElement('div');
    particle.className = 'celebration-particle';
    particle.textContent = symbols[i % symbols.length];
    particle.style.left = `${Math.random() * 100}vw`;
    particle.style.top = '-24px';
    particle.style.fontSize = `${Math.random() * 18 + 16}px`;
    particle.style.animationDuration = `${Math.random() * 2 + 2}s`;
    particle.style.animationDelay = `${Math.random() * 0.6}s`;

    document.body.appendChild(particle);
    setTimeout(() => particle.remove(), 4600);
  }
}

function initApplicationSubmit() {
  const submitBtn = document.getElementById('submitapplication');
  const printBtn = document.getElementById('print-pass-btn');
  const resetBtn = document.getElementById('reset-portal-btn');

  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      Object.values(APP_CONFIG.storageKeys).forEach((key) => localStorage.removeItem(key));
      toastManager.show('Portal data cleared. Reloading fresh state...', 'info', 1800);
      setTimeout(() => window.location.reload(), 900);
    });
  }

  if (!submitBtn) return;

  submitBtn.addEventListener('click', () => {
    const checklist = [
      { name: 'Graduate Registration', done: appState.registration.completed },
      { name: 'Robe Size Selection', done: appState.robe.completed },
      { name: 'Guest Pass Request', done: appState.guests.completed },
      { name: 'Ceremony Guidelines', done: appState.ceremony.completed }
    ];

    const incomplete = checklist.filter((s) => !s.done).map((s) => s.name);

    if (incomplete.length > 0) {
      toastManager.show(
        `Complete pending steps first: ${incomplete.join(', ')}`,
        'warning',
        4500
      );
      return;
    }

    appState.submitted = true;
    saveToStorage(APP_CONFIG.storageKeys.submitted, 'true');
    submitBtn.disabled = true;
    submitBtn.textContent = '✓ Application Submitted';
    submitBtn.classList.add('submitted');

    updateProgressTracker();
    toastManager.show('🎉 Congratulations! Your Convocation Application is officially submitted!', 'success', 5500);
    triggerConfettiCelebration();
  });
}


// ==============================================================================
// 14. RESTORE PERSISTED WEB STORAGE STATE
// ==============================================================================

function restoreFromStorage() {
  // 1. Registration
  const regData = readFromStorage(APP_CONFIG.storageKeys.registration);
  if (regData && typeof regData === 'object') {
    appState.registration = { completed: true, data: regData };

    const fieldMap = {
      studentname: regData.name,
      registrationnumber: regData.regNo,
      programme: regData.programme,
      Section: regData.section,
      graduationyear: regData.graduationYear,
      email: regData.email,
      phone: regData.phone,
      degree: regData.degree,
      cgpa: regData.cgpa,
      birthdate: regData.birthdate
    };

    for (const id in fieldMap) {
      if (Object.prototype.hasOwnProperty.call(fieldMap, id)) {
        const el = document.getElementById(id);
        if (el && fieldMap[id] !== undefined) {
          el.value = fieldMap[id];
          el.classList.add('valid');
        }
      }
    }

    const att = document.getElementById('attendance');
    if (att && regData.attendanceConfirmed) att.checked = true;

    const msg = document.getElementById('registrationmessage');
    if (msg) msg.textContent = `✓ Saved registration loaded for ${regData.name}.`;

    updateHonoursBadge(regData.cgpa);
    updateProfileHeader(regData);
  }

  // 2. Robe
  const robeData = readFromStorage(APP_CONFIG.storageKeys.robe);
  if (robeData?.size) {
    appState.robe = {
      completed: true,
      size: robeData.size,
      trimColor: robeData.trimColor ?? '#D5AA63',
      trimName: robeData.trimName ?? 'Engineering Gold',
      depositPaid: true
    };

    const robeSelect = document.getElementById('robesize');
    if (robeSelect) robeSelect.value = robeData.size;

    const matchingRadio = document.querySelector(`input[name="robetrim"][value="${appState.robe.trimColor}"]`);
    if (matchingRadio) matchingRadio.checked = true;

    updateRobePreview(appState.robe.size, appState.robe.trimColor, appState.robe.trimName);
  }

  // 3. Guests
  const guestData = readFromStorage(APP_CONFIG.storageKeys.guests);
  if (guestData && typeof guestData.count === 'number') {
    appState.guests = {
      completed: true,
      count: guestData.count,
      details: Array.isArray(guestData.details) ? guestData.details : []
    };

    const guestSelect = document.getElementById('guestcount');
    if (guestSelect) guestSelect.value = String(guestData.count);
    renderGuestInputs(guestData.count, appState.guests.details);

    appState.guests.details.forEach((g) => {
      const label = document.getElementById(`drag-label-guest${g.slot}`);
      if (label && g.name) label.textContent = `🎟️ ${g.name}`;
    });
  } else {
    renderGuestInputs(0);
  }

  // 4. Drag & Drop Seating
  const seatData = readFromStorage(APP_CONFIG.storageKeys.seats);
  if (seatData && typeof seatData === 'object') {
    appState.seats = { ...appState.seats, ...seatData };
    for (const guestId in appState.seats) {
      if (Object.prototype.hasOwnProperty.call(appState.seats, guestId)) {
        const badgeEl = document.querySelector(`.drag-item[data-guest-id="${guestId}"]`);
        const targetZone = document.querySelector(`.drop-zone[data-zone="${appState.seats[guestId]}"]`);
        if (badgeEl && targetZone) moveBadgeToZone(badgeEl, targetZone, false);
      }
    }
  }

  // 5. Ceremony Guide
  if (localStorage.getItem(APP_CONFIG.storageKeys.ceremony) === 'true') {
    appState.ceremony.completed = true;
    const checkBox = document.getElementById('protocol-read-check');
    const ackBtn = document.getElementById('btn-acknowledge-guide');
    if (checkBox) checkBox.checked = true;
    if (ackBtn) {
      ackBtn.textContent = '✓ Guidelines Acknowledged';
      ackBtn.disabled = true;
    }
  }

  // 6. Final Submission
  if (localStorage.getItem(APP_CONFIG.storageKeys.submitted) === 'true') {
    appState.submitted = true;
    const submitBtn = document.getElementById('submitapplication');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '✓ Application Submitted';
      submitBtn.classList.add('submitted');
    }
  }

  updateProgressTracker();
}


// ==============================================================================
// 15. KEYBOARD SHORTCUTS & ACCESSIBILITY MODAL
// ==============================================================================

function initKeyboardNav() {
  const modal = document.getElementById('shortcuts-modal');
  const openBtn = document.getElementById('shortcuts-btn');
  const closeBtn = document.getElementById('close-shortcuts-btn');

  const toggleModal = (forceState) => {
    if (!modal) return;
    const shouldShow = typeof forceState === 'boolean' ? forceState : modal.hidden;
    modal.hidden = !shouldShow;
    if (shouldShow) closeBtn?.focus();
  };

  if (openBtn) openBtn.addEventListener('click', () => toggleModal(true));
  if (closeBtn) closeBtn.addEventListener('click', () => toggleModal(false));
  if (modal) {
    modal.addEventListener('click', (event) => {
      if (event.target === modal) toggleModal(false);
    });
  }

  const sectionJumpMap = {
    '1': '#dashboard',
    '2': '#registration',
    '3': '#robecollection',
    '4': '#guestpasses',
    '5': '#ceremonyguide'
  };

  window.addEventListener('keydown', (event) => {
    const activeTag = document.activeElement?.tagName?.toLowerCase();
    const isTyping = ['input', 'textarea', 'select'].includes(activeTag);

    if (event.key === 'Escape') {
      toggleModal(false);
      const sidebar = document.getElementById('sidebar');
      const overlay = document.getElementById('sidebar-overlay');
      const hamburger = document.getElementById('hamburger-btn');
      if (sidebar?.classList.contains('sidebar-open')) {
        sidebar.classList.remove('sidebar-open');
        overlay?.classList.remove('active');
        hamburger?.setAttribute('aria-expanded', 'false');
      }
      document.querySelectorAll('.toast.visible .toast-close').forEach((btn) => btn.click());
      return;
    }

    if (event.altKey && event.key.toLowerCase() === 't') {
      event.preventDefault();
      toggleTheme();
      return;
    }

    if (isTyping) return;

    if (event.key === '?') {
      event.preventDefault();
      toggleModal();
      return;
    }

    if (sectionJumpMap[event.key]) {
      const target = document.querySelector(sectionJumpMap[event.key]);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
}


// ==============================================================================
// 16. SYLLABUS COMPLIANCE VERIFICATION & BOOTSTRAP
// ==============================================================================

function demonstrateSyllabusCompliance() {
  console.group('CSE326 Unit IV & V Syllabus Compliance');
  const sampleArray = [10, 20, 30, 40];
  const doubled = sampleArray.map((n) => n * 2);
  const sum = sampleArray.reduce((acc, n) => acc + n, 0);
  const counter = createCounter(1);
  console.log('Closures, Arrays & Objects:', {
    doubled,
    sum,
    counterValue: counter.increment(),
    configKeys: Object.keys(APP_CONFIG)
  });
  console.groupEnd();
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initHamburger();
  initNavigation();

  initGreeting();
  initHeroTyping();
  initCountdown();

  initAnnouncementControls();
  fetchAnnouncements();
  initScheduleTable();

  initFormValidation();
  initRegistration();
  initRobe();
  initGuests();
  initDragAndDrop();

  initAudioPlayer();
  initVideoPlayer();
  initCeremonyGuide();
  initFAQ();
  initGeolocation();

  initApplicationSubmit();
  restoreFromStorage();
  initKeyboardNav();

  demonstrateSyllabusCompliance();
});
