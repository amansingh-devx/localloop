/* Discover: radius search, categories, map, recommendations, saved places. */
(() => {
  const { api, esc, km, walk, price, icon, toast } = LL;
  const $ = id => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  const view = qs.get('view') || 'list';                       // list | map | saved
  const state = { q: qs.get('q') || '', category: null };
  const where = () => { const l = LL.place.get(); return { lat: l.lat, lng: l.lng, radius: Shell.radius.get() }; };
  let map, layer, markers = {};

  Shell.mount({ active: view === 'saved' ? 'saved' : view === 'map' ? 'map' : 'places', search: 'Search places: “quiet place to study”',
    onSearch: q => { state.q = q; loadPlaces(); } });
  if (state.q) document.getElementById('topSearch').value = state.q;

  // ---------- Cards ----------
  function placeCard(p) {
    const cat = LL.cat(p.category);
    const why = p.score_parts ? `Why you're seeing this: <b>${km(p.distance_m)} away</b>` +
      (p.score_parts.relevance > 0 ? ` · matches “${esc(state.q)}”${p.match === 'semantic' ? ' (by meaning)' : ''}` : '') +
      (p.score_parts.popularity > 0.6 ? ' · popular nearby this month' : '') : '';
    return `<article class="ll-card rd-place-card">
      <a class="ll-hero" href="place.html?id=${p.id}" style="display:block">
        <span class="material-symbols-outlined ll-hero-icon">${cat.icon}</span>
        ${p.image_url ? `<img src="${esc(p.image_url)}" alt="" loading="lazy" style="position:absolute;inset:0" onerror="this.remove()">` : ''}
        <div class="ll-badges"><span class="ll-badge">${cat.emoji} ${cat.label}</span>${p.avg_price != null ? `<span class="ll-badge">${price(p.avg_price)}</span>` : ''}
          ${p.active_offers ? `<span class="ll-badge" style="background:#790D16">${p.active_offers} offer${p.active_offers > 1 ? 's' : ''}</span>` : ''}</div></a>
      <button class="ll-icon-btn ${p.saved ? 'on' : ''}" style="position:absolute;top:.75rem;right:.75rem" data-save="${p.id}" aria-label="Save">
        <span class="material-symbols-outlined" style="font-size:18px">bookmark</span></button>
      <div class="ll-card-body">
        <div class="ll-between"><div>
          <a class="ll-title" href="place.html?id=${p.id}" style="text-decoration:none">${esc(p.name)}</a>
          <p class="ll-sub"><span class="rd-distance">${km(p.distance_m)}</span> · ${walk(p.distance_m)}${p.address ? ` · ${esc(p.address)}` : ''}</p></div>
          <div class="ll-sub" style="flex-direction:column;align-items:flex-end;gap:0"><b style="font-size:15px;color:var(--ll-text)">${p.saves}</b><span>saves</span></div></div>
        ${p.description ? `<p class="ll-text" style="color:var(--rd-muted)">${esc(p.description)}</p>` : ''}
        ${p.tags?.length ? `<div class="ll-tags">${p.tags.slice(0, 5).map(t => `<span class="ll-tag">${esc(t.replace(/-/g, ' '))}</span>`).join('')}</div>` : ''}
        ${why ? `<div class="ll-why">${why}</div>` : ''}
        <div class="ll-row">
          <a class="rd-pill" href="place.html?id=${p.id}">${icon('info')} Details</a>
          <a class="rd-pill" target="_blank" rel="noopener" data-track="${p.id}" href="${LL.directionsUrl(p.lat, p.lng)}">${icon('directions')} Directions</a>
          <button class="rd-pill" data-map="${p.id}">${icon('map')} Show on map</button>
          <a class="rd-pill" href="community.html?place=${p.id}&name=${encodeURIComponent(p.name)}">${icon('edit')} Post here</a>
        </div>
      </div></article>`;
  }

  const miniCard = p => `<a class="ll-card" href="place.html?id=${p.id}" style="text-decoration:none">
      <div class="ll-card-body" style="gap:.35rem"><span class="ll-sub">${LL.cat(p.category).emoji} ${LL.cat(p.category).label}</span>
        <b style="font-size:14px">${esc(p.name)}</b><span class="ll-sub"><span class="rd-distance">${km(p.distance_m)}</span></span>
        <span class="ll-why">${esc(p.reason)}</span></div></a>`;

  // ---------- Map ----------
  function drawMap(places) {
    if (!window.L || $('mapWrap').hidden) return;
    const here = LL.place.get();
    if (!map) {
      map = L.map('map', { scrollWheelZoom: false });
      map.setView([here.lat, here.lng], 14);              // a view must exist before fitting the radius circle
      layer = L.layerGroup().addTo(map);
    }
    if (map._ll_tiles) map.removeLayer(map._ll_tiles);
    map._ll_tiles = LL.tiles(map);
    layer.clearLayers();
    const ring = L.circle([here.lat, here.lng], { radius: Shell.radius.get(), color: '#E85D67', weight: 1, fillOpacity: 0.06 }).addTo(layer);
    L.circleMarker([here.lat, here.lng], { radius: 7, color: '#fff', fillColor: '#790D16', fillOpacity: 1, weight: 2 }).bindTooltip('You').addTo(layer);
    markers = {};
    places.forEach(p => { markers[p.id] = L.circleMarker([p.lat, p.lng], { radius: 7, color: '#fff', weight: 1.5, fillColor: '#E85D67', fillOpacity: 0.95 })
      .bindPopup(`<b>${esc(p.name)}</b><br>${LL.cat(p.category).emoji} ${LL.cat(p.category).label} · ${km(p.distance_m)}<br><a href="place.html?id=${p.id}">Open details →</a>`)
      .bindTooltip(esc(p.name)).addTo(layer); });
    map.fitBounds(ring.getBounds(), { padding: [10, 10] });
  }

  // ---------- Data ----------
  async function loadPlaces() {
    const list = $('placesList');
    try {
      let places;
      if (view === 'saved') {
        if (!LL.requireLogin()) return;
        places = await api('/me/saved', { params: where() });
        $('resultsTitle').textContent = `${places.length} saved place${places.length === 1 ? '' : 's'}`;
      } else {
        const d = await api('/places', { params: { ...where(), q: state.q, category: state.category } });
        places = d.places;
        $('resultsTitle').textContent = state.q
          ? `${d.count} result${d.count === 1 ? '' : 's'} for “${d.query}”${d.max_price ? ` under ₹${d.max_price}` : ''}${d.semantic ? ' · smart search' : ''}`
          : `${d.count} places within ${km(Shell.radius.get())}`;
      }
      list.innerHTML = places.length ? places.map(placeCard).join('')
        : `<div class="ll-empty">${view === 'saved' ? 'Nothing saved yet. Tap the bookmark on any place.' : 'Nothing here yet. Try a bigger radius or another search.'}</div>`;
      drawMap(places);
    } catch (err) { list.innerHTML = `<div class="ll-empty">${esc(err.message)}</div>`; }
  }

  async function loadSide() {
    try {
      const [reco, events, stats] = await Promise.all([
        view === 'saved' ? null : api('/recommendations', { params: { ...where(), radius: Math.max(Shell.radius.get(), 5000) } }),
        api('/events', { params: { ...where(), radius: Math.max(Shell.radius.get(), 5000) } }),
        api('/stats', { params: where() })]);
      $('pageSub').textContent = `${stats.places} places · ${stats.upcoming_events} upcoming events · ${stats.posts_this_week} posts this week within ${km(Shell.radius.get())}`;
      if (reco) {
        $('recoTitle').textContent = reco.personalised ? 'Recommended for you' : 'Popular near you';
        $('recoList').innerHTML = reco.places.map(miniCard).join('') || '<div class="ll-empty">No suggestions yet</div>';
      }
      $('sideEvents').innerHTML = events.slice(0, 5).map(e => `<a class="rd-side-item" href="${e.place_id ? `place.html?id=${e.place_id}` : 'community.html?c=event'}">
        <span>${LL.when(e.starts_at)}</span><b>${esc(e.title)}</b><span>${esc(e.place_name || 'Nearby')} · ${km(e.distance_m)}</span></a>`).join('')
        || '<p class="rd-muted">No upcoming events nearby.</p>';
    } catch (err) { console.warn(err); }
  }

  // ---------- Controls ----------
  $('chips').innerHTML = `<button class="rd-chip-btn on" data-cat="">All</button>` +
    Object.entries(LL.CATEGORY).map(([k, c]) => `<button class="rd-chip-btn" data-cat="${k}">${c.emoji} ${c.label}</button>`).join('');
  $('chips').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    state.category = b.dataset.cat || null;
    $('chips').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    loadPlaces();
  });

  $('mapToggle').addEventListener('click', () => {
    $('mapWrap').hidden = !$('mapWrap').hidden;
    $('mapToggle').lastElementChild.textContent = $('mapWrap').hidden ? 'Show map' : 'Hide map';
    if (!$('mapWrap').hidden) { if (map) map.invalidateSize(); loadPlaces(); }
  });

  document.addEventListener('click', async e => {
    const save = e.target.closest('[data-save]');
    if (save) {
      if (!LL.requireLogin()) return;
      try {
        const r = await api(`/places/${save.dataset.save}/save`, { method: 'POST' });
        save.classList.toggle('on', r.saved);
        toast(r.saved ? 'Saved to your list' : 'Removed from saved');
        if (view === 'saved') loadPlaces();
      } catch (err) { toast(err.message); }
    }
    const show = e.target.closest('[data-map]');
    if (show) {
      if ($('mapWrap').hidden) $('mapToggle').click();
      $('mapWrap').scrollIntoView({ behavior: 'smooth', block: 'center' });
      const m = markers[show.dataset.map];
      if (m) setTimeout(() => { map.setView(m.getLatLng(), 17); m.openPopup(); }, 350);
      return;
    }
    const dir = e.target.closest('[data-track]');
    if (dir) api(`/places/${dir.dataset.track}/track`, { method: 'POST', body: { action: 'directions' } }).catch(() => {});
  });
  window.addEventListener('ll:refresh', () => { loadPlaces(); loadSide(); });

  // ---------- Start ----------
  if (view === 'saved') { $('pageTitle').textContent = 'Saved places'; $('recoSection').hidden = true; $('chips').hidden = true; }
  if (view === 'map') { $('pageTitle').textContent = 'Map around you'; $('map').style.height = '480px'; }
  loadPlaces(); loadSide();
})();
