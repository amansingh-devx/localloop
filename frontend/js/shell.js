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
    $('locText').textContent = loc.label === 'Your location' ? 'Near you' : 'BMSIT, Avalahalli';
    $('locRadius').textContent = `· ${km(radius.get())}`;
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
          <button class="rd-loc" id="locBtn" title="Tap to use your current location">
            <span class="material-symbols-outlined">my_location</span><span id="locText"></span><small id="locRadius"></small></button>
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
      <p class="rd-left-foot">LocalLoop is hyperlocal: every post and place is pinned to a real spot around BMSIT &amp; Avalahalli.</p>`;
    renderCommNav(active);

    $('shellBottom').outerHTML = `<nav class="rd-bottom">
      <a href="community.html" class="${active === 'feed' ? 'll-nav-active' : ''}"><span class="material-symbols-outlined">dynamic_feed</span>Feed</a>
      <a href="places.html" class="${active === 'places' || active === 'map' ? 'll-nav-active' : ''}"><span class="material-symbols-outlined">explore</span>Discover</a>
      <a href="community.html?create=1"><span class="material-symbols-outlined">add_circle</span>Post</a>
      <a href="places.html?view=saved" class="${active === 'saved' ? 'll-nav-active' : ''}"><span class="material-symbols-outlined">bookmark</span>Saved</a>
      <a href="auth.html" class="${active === 'profile' ? 'll-nav-active' : ''}"><span class="material-symbols-outlined">person</span>Profile</a></nav>`;

    renderLoc();
    $('radius').addEventListener('input', e => { $('radiusLabel').textContent = km(+e.target.value); });
    $('radius').addEventListener('change', e => { radius.set(+e.target.value); renderLoc(); refresh(); });
    $('locBtn').addEventListener('click', async () => {
      LL.toast('Finding your location…');
      try { await LL.place.detect(); LL.toast('Showing what is around you'); }
      catch (err) { LL.place.reset(); LL.toast(err.message); }
      renderLoc(); refresh();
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

  return { mount, COMMUNITIES, radius, initials, communities, avatar, recent, refreshNav: () => renderCommNav() };
})();
