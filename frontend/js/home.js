/* Home feed: radius search, category chips, map, recommendations, events, saved view. */
(() => {
  const { api, esc, km, walk, price, icon, toast, CATEGORY } = LL;
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const state = { loc: LL.place.get(), radius: 2500, q: '', category: null, view: params.get('view') || 'nearby' };
  let map, markers, meMarker, searchTimer;

  LL.wireNav(state.view === 'saved' ? 'saved' : 'feed');

  // ---------- Cards ----------
  function placeCard(p) {
    const cat = LL.cat(p.category);
    const hero = p.image_url
      ? `<span class="material-symbols-outlined ll-hero-icon">${cat.icon}</span><img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" style="position:absolute;inset:0" onerror="this.remove()">`
      : `<span class="material-symbols-outlined ll-hero-icon">${cat.icon}</span>`;
    const why = p.score_parts
      ? `Why am I seeing this? <b>${km(p.distance_m)} away</b>` +
        (p.score_parts.relevance > 0 ? ` · matches “${esc(state.q)}”${p.match === 'semantic' ? ' (by meaning)' : ''}` : '') +
        (p.score_parts.popularity > 0.6 ? ' · popular this month' : '') +
        (p.reason ? ` · ${esc(p.reason)}` : '')
      : '';
    return `<article class="ll-card">
      <div class="ll-hero" style="height:9rem">${hero}
        <div class="ll-badges"><span class="ll-badge">${cat.emoji} ${cat.label}</span><span class="ll-badge">${price(p.avg_price)}</span>
          ${p.active_offers ? `<span class="ll-badge" style="background:#790D16;color:#fff">${p.active_offers} offer${p.active_offers > 1 ? 's' : ''}</span>` : ''}</div>
        <button class="ll-icon-btn ${p.saved ? 'on' : ''}" style="position:absolute;top:.75rem;right:.75rem" data-save="${p.id}" aria-label="Save">
          <span class="material-symbols-outlined" style="font-size:18px">bookmark</span></button>
      </div>
      <div class="ll-card-body">
        <div class="ll-between"><div>
          <a class="ll-title" href="place-details.html?id=${p.id}" style="text-decoration:none">${esc(p.name)}</a>
          <p class="ll-sub">${icon('near_me')}${esc(p.address || '')} · ${km(p.distance_m)} · ${walk(p.distance_m)}</p>
        </div>
        <div class="ll-sub" title="Saved by people nearby" style="flex-direction:column;align-items:flex-end;gap:0">
          <b style="font-size:15px;color:var(--ll-text)">${p.saves}</b><span>saves</span></div></div>
        ${p.description ? `<p class="ll-text">${esc(p.description)}</p>` : ''}
        ${p.tags?.length ? `<div class="ll-tags">${p.tags.slice(0, 5).map(t => `<span class="ll-tag">${esc(t.replace(/-/g, ' '))}</span>`).join('')}</div>` : ''}
        ${why ? `<div class="ll-why">${why}</div>` : ''}
        <div class="ll-row">
          <a class="ll-btn" href="place-details.html?id=${p.id}">${icon('storefront')} View details</a>
          <a class="ll-btn ll-btn-ghost" target="_blank" rel="noopener" data-track="${p.id}" href="${LL.directionsUrl(p.lat, p.lng)}">${icon('directions')} Directions</a>
          ${p.opening_hours ? `<span class="ll-sub">${icon('schedule')}${esc(p.opening_hours)}</span>` : ''}
        </div>
      </div></article>`;
  }

  const miniCard = p => `<a class="ll-card" href="place-details.html?id=${p.id}" style="text-decoration:none">
      <div class="ll-card-body" style="gap:.35rem">
        <span class="ll-flair">${LL.cat(p.category).emoji} ${LL.cat(p.category).label}</span>
        <b style="font-size:14px">${esc(p.name)}</b>
        <span class="ll-sub">${km(p.distance_m)} · ${price(p.avg_price)}</span>
        <span class="ll-why">${esc(p.reason)}</span></div></a>`;

  const eventCard = e => `<div class="ll-card"><div class="ll-card-body" style="gap:.35rem">
      <span class="ll-flair event">${LL.when(e.starts_at)}</span>
      <b style="font-size:14px">${esc(e.title)}</b>
      <span class="ll-sub">${icon('location_on')}${esc(e.place_name || 'Nearby')} · ${km(e.distance_m)}</span>
      ${e.place_id ? `<a class="ll-link" style="font-size:12px" href="place-details.html?id=${e.place_id}">See place →</a>` : ''}</div></div>`;

  // ---------- Loading data ----------
  const coords = () => ({ lat: state.loc.lat, lng: state.loc.lng, radius: state.radius });

  async function loadPlaces() {
    const list = $('placesList');
    try {
      let places;
      if (state.view === 'saved') {
        if (!LL.requireLogin()) return;
        places = await api('/me/saved', { params: coords() });
        $('resultsTitle').textContent = `Your saved places (${places.length})`;
      } else {
        const data = await api('/places', { params: { ...coords(), q: state.q, category: state.category } });
        places = data.places;
        $('resultsTitle').textContent = state.q
          ? `${data.count} result${data.count === 1 ? '' : 's'} for “${data.query}”${data.max_price ? ` under ₹${data.max_price}` : ''}${data.semantic ? ' · smart search' : ''}`
          : `${data.count} places within ${km(state.radius)}`;
      }
      list.innerHTML = places.length ? places.map(placeCard).join('')
        : `<div class="ll-empty">${state.view === 'saved' ? 'Nothing saved yet. Tap the bookmark on any place.' : 'Nothing here yet. Try a bigger radius or another search.'}</div>`;
      drawMap(places);
    } catch (err) { list.innerHTML = `<div class="ll-empty">${esc(err.message)}</div>`; }
  }

  async function loadSide() {
    try {
      const [reco, events, stats] = await Promise.all([
        api('/recommendations', { params: { ...coords(), radius: Math.max(state.radius, 5000) } }),
        api('/events', { params: { ...coords(), radius: Math.max(state.radius, 5000) } }),
        api('/stats', { params: coords() }),
      ]);
      $('recoTitle').textContent = reco.personalised ? 'Recommended for you' : 'Popular near you';
      $('recoList').innerHTML = reco.places.map(miniCard).join('') || '<div class="ll-empty">No suggestions yet</div>';
      $('eventsSection').hidden = !events.length;
      $('eventsList').innerHTML = events.map(eventCard).join('');
      $('statsLabel').lastChild.textContent = ` ${stats.places} places · ${stats.upcoming_events} events nearby`;
    } catch (err) { console.warn(err); }
  }

  // ---------- Map (Leaflet + OpenStreetMap tiles, no API key needed) ----------
  function drawMap(places) {
    if (!window.L) return;
    if (!map) {
      map = L.map('map', { zoomControl: true, attributionControl: true });
      LL.tiles(map);
      markers = L.layerGroup().addTo(map);
      map.setView([state.loc.lat, state.loc.lng], 14);   // a circle needs a map view before we can fit to it
    }
    markers.clearLayers();
    if (meMarker) meMarker.remove();
    meMarker = L.circle([state.loc.lat, state.loc.lng], { radius: state.radius, color: '#790D16', weight: 1, fillOpacity: 0.06 }).addTo(map);
    L.circleMarker([state.loc.lat, state.loc.lng], { radius: 6, color: '#fff', fillColor: '#790D16', fillOpacity: 1, weight: 2 })
      .bindTooltip(state.loc.label || 'You').addTo(markers);
    places.forEach(p => L.marker([p.lat, p.lng]).bindPopup(
      `<b>${esc(p.name)}</b><br>${LL.cat(p.category).label} · ${km(p.distance_m)}<br><a href="place-details.html?id=${p.id}">Open</a>`).addTo(markers));
    map.fitBounds(meMarker.getBounds(), { padding: [10, 10] });
  }

  // ---------- Controls ----------
  function setRadiusLabel() { $('radiusLabel').textContent = km(state.radius); }

  $('radiusSlider').addEventListener('input', e => { state.radius = +e.target.value; setRadiusLabel(); });
  $('radiusSlider').addEventListener('change', () => { loadPlaces(); loadSide(); });

  $('searchInput').addEventListener('input', e => {
    state.q = e.target.value.trim();
    clearTimeout(searchTimer); searchTimer = setTimeout(loadPlaces, 350);   // wait until typing pauses
  });

  // Category chips: the first chip is styled "selected" in the Stitch design, so copy a neutral style onto it.
  const chips = [...document.querySelectorAll('[data-category]')];
  if (chips[1]) chips[0].className = chips[1].className;
  chips.forEach(chip => chip.addEventListener('click', () => {
    state.category = state.category === chip.dataset.category ? null : chip.dataset.category;
    chips.forEach(c => c.classList.toggle('ll-chip-on', c.dataset.category === state.category));
    loadPlaces();
  }));

  // Save / directions taps inside the list (event delegation: one listener for all cards)
  document.addEventListener('click', async e => {
    const save = e.target.closest('[data-save]');
    if (save) {
      e.preventDefault();
      if (!LL.requireLogin()) return;
      try {
        const r = await api(`/places/${save.dataset.save}/save`, { method: 'POST' });
        save.classList.toggle('on', r.saved);
        toast(r.saved ? 'Saved to your list' : 'Removed from saved');
        if (state.view === 'saved') loadPlaces();
      } catch (err) { toast(err.message); }
    }
    const dir = e.target.closest('[data-track]');
    if (dir) api(`/places/${dir.dataset.track}/track`, { method: 'POST', body: { action: 'directions' } }).catch(() => {});
  });

  $('locSwitch').addEventListener('click', async () => {
    toast('Finding your location…');
    try { state.loc = await LL.place.detect(); toast('Showing places around you'); }
    catch (err) { LL.place.reset(); state.loc = LL.place.get(); toast(err.message); }
    $('locLabel').textContent = state.loc.label;
    loadPlaces(); loadSide();
  });

  $('mapToggle').addEventListener('click', () => {
    const m = $('map'); m.hidden = !m.hidden;
    $('mapToggle').textContent = m.hidden ? 'Show map' : 'Hide map';
    if (!m.hidden && map) map.invalidateSize();
  });

  const toOwner = () => { location.href = 'owner-dashboard.html'; };
  $('businessModeBtn').addEventListener('click', toOwner);
  $('postBusinessBtn').addEventListener('click', toOwner);

  // Voice search with the browser's built-in speech recognition (Chrome/Edge)
  $('micBtn').addEventListener('click', () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return toast('Voice search works in Chrome or Edge');
    const rec = new SR(); rec.lang = 'en-IN';
    rec.onresult = ev => { $('searchInput').value = ev.results[0][0].transcript; $('searchInput').dispatchEvent(new Event('input')); };
    rec.onerror = () => toast('Could not hear that, try again');
    rec.start(); toast('Listening…');
  });

  // ---------- Start ----------
  $('locLabel').textContent = state.loc.label;
  setRadiusLabel();
  if (state.view === 'saved') { $('recoSection').hidden = true; $('eventsSection').hidden = true; }
  else loadSide();
  loadPlaces();
  if (location.hash === '#discover') setTimeout(() => $('searchInput').focus(), 300);
})();
