/* LocalLoop shared browser code: API calls, login session, location, small UI helpers.
   Every page loads this first:  <script src="../js/api.js"></script>  */
const LL = (() => {
  const API = '/api';
  const BMSIT = { lat: 13.1336, lng: 77.5688, label: 'BMSIT, Avalahalli' };

  // ---------- Theme (remembered across pages) ----------
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme) {
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    document.documentElement.classList.toggle('light', savedTheme !== 'dark');
  }
  new MutationObserver(() => {
    localStorage.setItem('theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // ---------- Session ----------
  const session = {
    get token() { return localStorage.getItem('ll_token'); },
    get user() { try { return JSON.parse(localStorage.getItem('ll_user')); } catch { return null; } },
    save({ token, user }) { localStorage.setItem('ll_token', token); localStorage.setItem('ll_user', JSON.stringify(user)); },
    clear() { localStorage.removeItem('ll_token'); localStorage.removeItem('ll_user'); },
  };

  // ---------- API ----------
  async function api(path, { method = 'GET', body, params } = {}) {
    const url = new URL(API + path, location.origin);
    Object.entries(params || {}).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v); });
    const headers = { 'Content-Type': 'application/json' };
    if (session.token) headers.Authorization = 'Bearer ' + session.token;
    let res;
    try {
      res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    } catch {
      throw new Error('Cannot reach the LocalLoop server. Is uvicorn running?');
    }
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (res.status === 401 && session.token) session.clear();  // expired token
    if (!res.ok) {
      const d = data && data.detail;
      throw Object.assign(new Error(Array.isArray(d) ? d.map(e => e.msg).join(', ') : d || 'Something went wrong'), { status: res.status });
    }
    return data;
  }

  /** Sends the user to log in, then brings them back here. */
  function requireLogin(role) {
    if (session.token && (!role || (session.user && session.user.role === role))) return true;
    const next = encodeURIComponent(location.pathname.split('/').pop() + location.search);
    location.href = `auth.html?next=${next}${role ? '&role=' + role : ''}`;
    return false;
  }

  // ---------- Location ----------
  const place = {
    get() { try { return JSON.parse(localStorage.getItem('ll_loc')) || BMSIT; } catch { return BMSIT; } },
    set(loc) { localStorage.setItem('ll_loc', JSON.stringify(loc)); },
    reset() { localStorage.removeItem('ll_loc'); },
    /** Ask the browser for real GPS coordinates. */
    detect() {
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error('Location is not supported in this browser'));
        navigator.geolocation.getCurrentPosition(
          p => { const loc = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), label: 'Your location' }; place.set(loc); resolve(loc); },
          err => reject(new Error(err.code === 1
            ? 'Location blocked. Allow it in the address-bar 🔒 icon, and on Mac: System Settings → Privacy & Security → Location Services → turn on your browser.'
            : 'Your Mac did not share a location. Turn on System Settings → Privacy & Security → Location Services → Google Chrome, then restart Chrome. Using BMSIT for now.')),
          { enableHighAccuracy: false, timeout: 20000, maximumAge: 300000 });
      });
    },
  };

  // ---------- UI helpers ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const km = m => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);
  const walk = m => `${Math.max(1, Math.round(m / 80))} min walk`;
  const ago = iso => {
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
  };
  const when = iso => new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const price = p => (p == null ? 'Free' : `₹${p} avg`);
  const icon = (name, extra = '') => `<span class="material-symbols-outlined ${extra}" style="font-size:18px">${name}</span>`;
  const CATEGORY = {
    cafe: { label: 'Cafe', icon: 'local_cafe', emoji: '☕' }, food: { label: 'Food', icon: 'restaurant', emoji: '🍛' },
    sports: { label: 'Sports', icon: 'sports_tennis', emoji: '🏸' }, outdoors: { label: 'Outdoors', icon: 'park', emoji: '🌊' },
    shopping: { label: 'Shopping', icon: 'shopping_bag', emoji: '🛒' }, study: { label: 'Study spot', icon: 'menu_book', emoji: '📚' },
    services: { label: 'Services', icon: 'build', emoji: '🛠️' },
    stay: { label: 'PG & Flats', icon: 'apartment', emoji: '🏠' }, campus: { label: 'BMSIT Campus', icon: 'school', emoji: '🏫' },
  };

  /** Category info with a safe fallback, so a new category never breaks a page. */
  const cat = key => CATEGORY[key] || { label: key, icon: 'place', emoji: '📍' };

  function toast(msg) {
    let t = document.getElementById('ll-toast');
    if (!t) { t = Object.assign(document.createElement('div'), { id: 'll-toast', className: 'll-toast' }); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false;
    clearTimeout(t._timer); t._timer = setTimeout(() => (t.hidden = true), 2800);
  }

  function modal(html, onMount) {
    const back = document.createElement('div');
    back.className = 'll-modal-back';
    back.innerHTML = `<div class="ll-modal" role="dialog">${html}</div>`;
    back.addEventListener('click', e => { if (e.target === back || e.target.closest('[data-close]')) back.remove(); });
    document.body.appendChild(back);
    if (onMount) onMount(back.querySelector('.ll-modal'), () => back.remove());
    return back;
  }

  /** Map tiles from OpenStreetMap: free, no API key. Dark mode is done with a CSS filter (see feed.css). */
  function tiles(map) {
    return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
  }

  /** Upload a photo the user picked; resolves to its URL (/uploads/...). */
  function upload(file) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) return reject(new Error('Please pick a photo'));
      if (file.size > 5 * 1024 * 1024) return reject(new Error('Photo is too large (max 5 MB)'));
      const reader = new FileReader();
      reader.onload = () => api('/uploads', { method: 'POST', body: { data: reader.result } }).then(r => resolve(r.url), reject);
      reader.onerror = () => reject(new Error('Could not read that file'));
      reader.readAsDataURL(file);
    });
  }

  function directionsUrl(lat, lng) { return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`; }

  /** Wires the bottom navigation bar (same five tabs on every page). */
  function wireNav(active) {
    const routes = { feed: 'community.html', discover: 'places.html', post: 'community.html?create=1', saved: 'places.html?view=saved', profile: 'auth.html' };
    document.querySelectorAll('nav a').forEach(a => {
      const key = (a.textContent || '').trim().toLowerCase().split(/\s+/).pop();
      if (routes[key]) {
        a.href = routes[key];
        if (key === active && !/bg-primary/.test(a.outerHTML)) a.classList.add('ll-nav-active');
      }
    });
  }

  return { api, session, place, requireLogin, esc, km, walk, ago, when, price, icon, toast, modal, directionsUrl, tiles, wireNav, upload, CATEGORY, cat, BMSIT };
})();
