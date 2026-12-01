/* Place details: info, offers, events, what LoopSquare says about it, map, similar places. */
(() => {
  const { api, esc, km, walk, price, icon, toast } = LL;
  const $ = id => document.getElementById(id);
  const id = new URLSearchParams(location.search).get('id');
  const root = $('placeRoot');
  let place, map;

  Shell.mount({ active: 'places', search: 'Search places' });
  $('backBtn').onclick = () => (history.length > 1 ? history.back() : (location.href = 'places.html'));

  function render(p) {
    const cat = LL.cat(p.category);
    document.title = `${p.name} · LocalLoop`;
    root.innerHTML = `
      <section class="ll-card">
        <div class="ll-hero" style="height:15rem"><span class="material-symbols-outlined ll-hero-icon">${cat.icon}</span>
          ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}" style="position:absolute;inset:0" onerror="this.remove()">` : ''}
          <div class="ll-badges"><span class="ll-badge">${cat.emoji} ${cat.label}</span>${p.avg_price != null ? `<span class="ll-badge">${price(p.avg_price)}</span>` : ''}</div></div>
        <div class="ll-card-body">
          <div class="ll-between"><h1 class="rd-title" style="font-size:26px;margin:0">${esc(p.name)}</h1>
            <div class="ll-sub" style="flex-direction:column;align-items:flex-end;gap:0"><b style="font-size:18px;color:var(--ll-text)">${p.saves}</b>saves</div></div>
          <p class="ll-sub"><span class="rd-distance">${icon('near_me')}${km(p.distance_m)}</span> · ${walk(p.distance_m)}${p.address ? ` · ${esc(p.address)}` : ''}</p>
          ${p.opening_hours ? `<p class="ll-sub">${icon('schedule')}${esc(p.opening_hours)}</p>` : ''}
          ${p.description ? `<p style="font-size:15px;line-height:1.6;margin:0">${esc(p.description)}</p>` : ''}
          ${p.tags.length ? `<div class="ll-tags">${p.tags.map(t => `<span class="ll-tag">${esc(t.replace(/-/g, ' '))}</span>`).join('')}</div>` : ''}
          <div class="rd-actions">
            <a class="rd-pill" id="dirBtn" target="_blank" rel="noopener" href="${LL.directionsUrl(p.lat, p.lng)}">${icon('directions')} Directions</a>
            ${p.phone ? `<a class="rd-pill" id="callBtn" href="tel:${esc(p.phone.replace(/\s/g, ''))}">${icon('call')} Call</a>` : ''}
            <button class="rd-pill" id="saveBtn">${icon('bookmark')} ${p.saved ? 'Saved' : 'Save'}</button>
            <label class="rd-pill" style="cursor:pointer">${icon('add_a_photo')} ${p.image_url && p.image_url.startsWith('/uploads/') ? 'Change photo' : 'Add photo'}
              <input type="file" id="photoInput" accept="image/*" hidden></label>
            <button class="rd-pill" id="shareBtn">${icon('share')} Share</button>
            <a class="rd-pill" href="community.html?place=${p.id}&name=${encodeURIComponent(p.name)}">${icon('edit')} Post about it</a>
          </div>
          ${p.owner_name ? `<p class="ll-sub">${icon('verified')} Managed on LocalLoop by its owner</p>` : ''}
        </div>
      </section>

      ${p.offers.length ? `<div class="rd-side-title rd-section">Offers</div>${p.offers.map(o => `<div class="ll-card"><div class="ll-card-body" style="gap:.35rem">
          <div class="ll-between"><b>${esc(o.title)}</b>${o.valid_until ? `<span class="ll-sub">till ${new Date(o.valid_until).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>` : ''}</div>
          ${o.description ? `<span class="ll-sub">${esc(o.description)}</span>` : ''}
          <button class="rd-pill" style="align-self:flex-start" data-claim="${o.id}">${icon('redeem')} Claim offer</button></div></div>`).join('')}` : ''}

      ${p.events.length ? `<div class="rd-side-title rd-section">Upcoming here</div>${p.events.map(e => `<div class="ll-card"><div class="ll-card-body" style="gap:.3rem">
          <span class="ll-sub">${LL.when(e.starts_at)}</span><b>${esc(e.title)}</b>${e.description ? `<span class="ll-sub">${esc(e.description)}</span>` : ''}</div></div>`).join('')}` : ''}

      <div class="rd-side-title rd-section">What LoopSquare says</div>
      ${p.posts.length ? p.posts.map(x => `<a class="rd-attach" href="community.html?post=${x.id}"><span class="em">💬</span>
          <div><b>${esc(x.title)}</b><span>${esc(x.author)} · ${LL.ago(x.created_at)} · ${x.score} points</span></div><span class="material-symbols-outlined go">chevron_right</span></a>`).join('')
        : `<div class="ll-empty">No posts yet. Be the first to share something about ${esc(p.name)}.</div>`}`;
    $('dirBtnSide').href = LL.directionsUrl(p.lat, p.lng);
    $('similar').innerHTML = p.nearby.map(n => `<a class="rd-side-item" href="place.html?id=${n.id}"><b>${LL.cat(n.category).emoji} ${esc(n.name)}</b>
      <span>${km(n.distance_m)} from here</span></a>`).join('') || '<p class="rd-muted">Nothing similar nearby.</p>';
    drawMap(p);
  }

  function drawMap(p) {
    if (!window.L) return;
    if (map) map.remove();
    map = L.map('placeMap', { scrollWheelZoom: false }).setView([p.lat, p.lng], 16);
    LL.tiles(map);
    L.circleMarker([p.lat, p.lng], { radius: 9, color: '#fff', weight: 2, fillColor: '#790D16', fillOpacity: 1 }).addTo(map).bindPopup(esc(p.name));
  }

  async function toggleSave() {
    if (!LL.requireLogin()) return;
    try {
      const r = await api(`/places/${id}/save`, { method: 'POST' });
      place.saved = r.saved; place.saves += r.saved ? 1 : -1;
      render(place); toast(r.saved ? 'Saved to your list' : 'Removed from saved');
    } catch (err) { toast(err.message); }
  }
  const track = action => api(`/places/${id}/track`, { method: 'POST', body: { action } }).catch(() => {});

  root.addEventListener('click', async e => {
    if (e.target.closest('#saveBtn')) toggleSave();
    if (e.target.closest('#dirBtn')) track('directions');
    if (e.target.closest('#callBtn')) track('call');
    if (e.target.closest('#shareBtn')) {
      if (navigator.share) navigator.share({ title: place.name, url: location.href }).catch(() => {});
      else { await navigator.clipboard?.writeText(location.href); toast('Link copied'); }
    }
    const claim = e.target.closest('[data-claim]');
    if (claim) { track('offer_claim'); claim.disabled = true; claim.textContent = '✓ Claimed: show this screen at the counter'; }
  });
  $('dirBtnSide').addEventListener('click', () => track('directions'));
  root.addEventListener('change', async e => {
    if (e.target.id !== 'photoInput' || !e.target.files[0]) return;
    if (!LL.requireLogin()) return;
    try {
      toast('Uploading photo…');
      const url = await LL.upload(e.target.files[0]);
      await api(`/places/${id}/photo`, { method: 'POST', body: { image_url: url } });
      toast('Photo added. Thanks for helping locals!'); load();
    } catch (err) { toast(err.message); }
  });
  window.addEventListener('ll:refresh', () => load());

  function load() {
    const loc = LL.place.get();
    api(`/places/${id}`, { params: { lat: loc.lat, lng: loc.lng } })
      .then(p => { place = p; render(p); })
      .catch(err => { root.innerHTML = `<div class="ll-empty">${esc(err.message)} · <a class="ll-link" href="places.html">Back to Discover</a></div>`; });
  }
  if (!id) root.innerHTML = '<div class="ll-empty">No place selected. <a class="ll-link" href="places.html">Go to Discover</a></div>';
  else load();
})();
