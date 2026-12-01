/* LoopSquare shell: top bar, left sidebar (your loop, communities, shared radius) and mobile bottom nav.
   Every page has <div id="shellTop">, <aside id="shellLeft"> and <div id="shellBottom"> placeholders,
   then calls Shell.mount({ active, search, onSearch }). When the user changes location or radius,
   the shell fires a "ll:refresh" event that pages listen to. */
const Shell = (() => {
  const { esc, km } = LL;
  const COMMUNITIES = {
    discussion: { name: 'AskNearby', icon: 'help', about: 'Questions and recommendations from people around you.' },
    campus: { name: 'BMSITCampus', icon: 'school', about: 'Campus guide: blocks, canteens, hangouts and tips for BMSIT&M students.' },
    event: { name: 'Events', icon: 'event', about: 'Meetups, tournaments, clean-ups and club events nearby.' },
    collab: { name: 'BuddyUp', icon: 'group_add', about: 'Find teammates, sports partners and study groups.' },
    issue: { name: 'LocalIssues', icon: 'report', about: 'Streetlights, water, garbage, roads: civic problems in your area.' },
    recommendation: { name: 'Reviews', icon: 'reviews', about: 'Honest reviews of local spots.' },
    marketplace: { name: 'Marketplace', icon: 'sell', about: 'Buy, sell and give away things to neighbours.' },
  };
  // Places you can 'stand' at during a demo: the feed and map change with your location
  const LOCATIONS = [
    { key: 'bmsit', label: 'BMSIT, Avalahalli', sub: 'College main gate', lat: 13.1331, lng: 77.5685 },
    { key: 'village', label: 'Village Market', sub: 'Avalahalli, ~1 km from college', lat: 13.1272, lng: 77.5751 },
    { key: 'nagenahalli', label: 'Nagenahalli Gate', sub: 'Doddaballapur Road', lat: 13.1228, lng: 77.5791 },
    { key: 'yelahanka', label: 'Yelahanka New Town', sub: 'RMZ Galleria, ~4.5 km away', lat: 13.1007, lng: 77.5963 },
  ];
  const PRESETS = [[500, 'Campus'], [1000, 'Walkable'], [2500, 'Avalahalli'], [10000, 'Yelahanka']];
  const radius = {
    get: () => +localStorage.getItem('ll_radius') || 2500,
    set: v => localStorage.setItem('ll_radius', v),
  };
  const initials = name => (name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const refresh = () => window.dispatchEvent(new Event('ll:refresh'));
  let commCache;
  const communities = (reload = false) => {
    if (!commCache || reload) {
      const l = LL.place.get();
      commCache = LL.api('/communities', { params: { lat: l.lat, lng: l.lng, radius: radius.get() } });
    }
    return commCache;
  };
  // Avatar colour from a name, so each user keeps the same colour everywhere
  const colour = name => 'c' + [...(name || '')].reduce((h, ch) => (h + ch.charCodeAt(0)) % 6, 0);
  const avatar = (name, cls = 'sm') => `<span class="rd-avatar ${cls} ${colour(name)}">${initials(name)}</span>`;
  // Recently opened posts (like Reddit's "Recent posts"), kept in this browser only
  const recent = {
    get: () => { try { return JSON.parse(localStorage.getItem('ll_recent')) || []; } catch { return []; } },
    add: p => {
      const list = recent.get().filter(x => x.id !== p.id);
      list.unshift({ id: p.id, title: p.title, img: p.image_url || p.place_image || null, community: p.category, score: p.score, comments: p.comment_count ?? p.comments?.length ?? 0 });
      localStorage.setItem('ll_recent', JSON.stringify(list.slice(0, 6)));
    },
  };
  const $ = id => document.getElementById(id);

  function navItem(href, icon, label, key, active, extra = '') {
    return `<a class="rd-nav-item ${key === active ? 'on' : ''}" href="${href}" ${extra}><span class="material-symbols-outlined">${icon}</span>${label}</a>`;
  }

  function renderLoc() {
    const loc = LL.place.get();
    $('locText').textContent = loc.label === 'Your location' ? 'Near you (GPS)' : loc.label;
    $('locRadius').textContent = `· ${km(radius.get())}`;
  }

  /** Shows what the current location + radius actually contains (the point of hyperlocal). */
  async function summary() {
    try {
      const l = LL.place.get();
      const st = await LL.api('/stats', { params: { lat: l.lat, lng: l.lng, radius: radius.get() } });
      LL.toast(`Within ${km(radius.get())} of ${l.label === 'Your location' ? 'you' : l.label}: ${st.places} places · ${st.posts_this_week} posts this week · ${st.upcoming_events} events`);
    } catch { /* ignore */ }
  }

  let lastActive;
  function renderCommNav(active = lastActive) {
    lastActive = active;
    communities().then(list => {          // joined communities first, with member counts
      list = [...list].sort((a, b) => b.joined - a.joined);
      $('commNav').innerHTML = list.map(c => navItem(`community.html?c=${c.key}`, c.icon, `l/${c.name}`, 'c-' + c.key, active,
        `data-community="${c.key}"`).replace('</a>', `<small title="${c.joined ? 'Joined' : c.members + ' members'}">${c.joined ? '✓' : c.members}</small></a>`)).join('');
    }).catch(() => {});
  }

  function mount({ active, search = 'Search LocalLoop', onSearch } = {}) {
    const user = LL.session.user;
    $('shellTop').outerHTML = `
      <header class="rd-top">
        <a class="rd-logo" href="community.html" aria-label="LocalLoop home"><span class="rd-logo-mark"></span><span class="rd-logo-text">local<b>loop</b></span></a>
        <label class="rd-search"><span class="material-symbols-outlined">search</span>
          <input id="topSearch" type="search" placeholder="${esc(search)}"></label>
        <div class="rd-top-actions">
          <div class="rd-loc-wrap"><button class="rd-loc" id="locBtn" title="Change where you are">
            <span class="material-symbols-outlined">my_location</span><span id="locText"></span><small id="locRadius"></small>
            <span class="material-symbols-outlined" style="font-size:16px;color:var(--rd-muted)">expand_more</span></button>
            <div class="rd-menu" id="locMenu" hidden></div></div>
          <button class="rd-create" id="createBtn"><span class="material-symbols-outlined">add</span><span>Create</span></button>
          <button class="rd-icon" id="themeBtn" title="Light / dark"><span class="material-symbols-outlined" id="themeIcon">light_mode</span></button>
          <a class="rd-avatar-btn ${user ? colour(user.name) : ''}" href="auth.html" title="${user ? esc(user.name) : 'Log in'}">${user ? initials(user.name) : '<span class="material-symbols-outlined">person</span>'}</a>
        </div>
      </header>`;

    $('shellLeft').innerHTML = `
      <nav class="rd-nav">
        ${navItem('community.html', 'home', 'Home', 'feed', active)}
        ${navItem('community.html?sort=top', 'trending_up', 'Popular nearby', 'popular', active)}
        ${navItem('community.html?sort=near', 'near_me', 'Closest to you', 'near', active)}
      </nav>
      <div class="rd-left-title">Around you</div>
      <nav class="rd-nav">
        ${navItem('places.html', 'explore', 'Discover places', 'places', active)}
        ${navItem('places.html?view=map', 'map', 'Map', 'map', active)}
        ${navItem('places.html?view=saved', 'bookmark', 'Saved places', 'saved', active)}
        ${navItem('business.html', 'storefront', 'For businesses', 'business', active)}
      </nav>
      <div class="rd-left-title">Local communities</div>
      <nav class="rd-nav rd-comm-nav" id="commNav">${Object.entries(COMMUNITIES).map(([k, c]) =>
        navItem(`community.html?c=${k}`, c.icon, `l/${c.name}`, 'c-' + k, active, `data-community="${k}"`)).join('')}</nav>
      <div class="rd-left-title">Your radius</div>
      <div class="rd-radius"><input type="range" id="radius" min="500" max="25000" step="500" value="${radius.get()}"><span id="radiusLabel">${km(radius.get())}</span></div>
      <div class="rd-presets" id="presets">${PRESETS.map(([m, l]) => `<button data-r="${m}" class="${m === radius.get() ? 'on' : ''}">${l} · ${km(m)}</button>`).join('')}</div>
      <p class="rd-left-foot">LocalLoop is hyperlocal: every post and place is pinned to a real spot around BMSIT &amp; Avalahalli.</p>`;
    renderCommNav(active);

    $('shellBottom').outerHTML = `<nav class="rd-bottom">
      <a href="community.html" class="${active === 'feed' ? 'll-nav-active' : ''}"><span class="material-symbols-outlined">dynamic_feed</span>Feed</a>
      <a href="places.html" class="${active === 'places' || active === 'map' ? 'll-nav-active' : ''}"><span class="material-symbols-outlined">explore</span>Discover</a>
      <a href="community.html?create=1"><span class="material-symbols-outlined">add_circle</span>Post</a>
      <a href="places.html?view=saved" class="${active === 'saved' ? 'll-nav-active' : ''}"><span class="material-symbols-outlined">bookmark</span>Saved</a>
      <a href="auth.html" class="${active === 'profile' ? 'll-nav-active' : ''}"><span class="material-symbols-outlined">person</span>Profile</a></nav>`;

    renderLoc();
    // Radius: updates live while dragging, then tells you what changed
    let rt;
    const applyRadius = m => {
      radius.set(m); renderLoc();
      $('radius').value = m; $('radiusLabel').textContent = km(m);
      document.querySelectorAll('#presets button').forEach(b => b.classList.toggle('on', +b.dataset.r === m));
      refresh(); summary();
    };
    $('radius').addEventListener('input', e => {
      $('radiusLabel').textContent = km(+e.target.value);
      clearTimeout(rt); rt = setTimeout(() => applyRadius(+e.target.value), 250);
    });
    $('presets').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) applyRadius(+b.dataset.r); });

    // Location menu: GPS or a preset spot, so a demo can show the feed changing with location
    const menu = $('locMenu');
    const renderMenu = () => {
      const cur = LL.place.get();
      menu.innerHTML = `<button data-gps><span class="material-symbols-outlined">gps_fixed</span><div>Use my GPS location<small>Ask the browser where you are</small></div></button>` +
        LOCATIONS.map(l => `<button data-loc="${l.key}" class="${cur.label === l.label ? 'on' : ''}"><span class="material-symbols-outlined">location_on</span>
          <div>${l.label}<small>${l.sub}</small></div></button>`).join('');
    };
    $('locBtn').addEventListener('click', e => { e.stopPropagation(); renderMenu(); menu.hidden = !menu.hidden; });
    document.addEventListener('click', e => { if (!e.target.closest('.rd-loc-wrap')) menu.hidden = true; });
    menu.addEventListener('click', async e => {
      const pick = e.target.closest('[data-loc]');
      if (pick) {
        const l = LOCATIONS.find(x => x.key === pick.dataset.loc);
        LL.place.set({ lat: l.lat, lng: l.lng, label: l.label });
      } else if (e.target.closest('[data-gps]')) {
        LL.toast('Finding your location…');
        try { await LL.place.detect(); } catch (err) { LL.toast(err.message); return; }
      } else return;
      menu.hidden = true; renderLoc(); commCache = null; refresh(); summary();
    });
    $('createBtn').addEventListener('click', () => {
      if (active === 'feed' && window.openCreatePost) window.openCreatePost(); else location.href = 'community.html?create=1';
    });
    const syncTheme = () => ($('themeIcon').textContent = document.documentElement.classList.contains('dark') ? 'light_mode' : 'dark_mode');
    $('themeBtn').addEventListener('click', () => { document.documentElement.classList.toggle('dark'); syncTheme(); refresh(); });
    syncTheme();
    if (onSearch) {
      let t;
      $('topSearch').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => onSearch(e.target.value.trim()), 300); });
    } else {
      $('topSearch').addEventListener('keydown', e => { if (e.key === 'Enter') location.href = `places.html?q=${encodeURIComponent(e.target.value)}`; });
    }
  }

  return { mount, COMMUNITIES, radius, initials, communities, avatar, recent, LOCATIONS, refreshNav: () => renderCommNav() };
})();
