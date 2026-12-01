/* Place details: info, offers, events, community posts, map, similar places nearby. */
(() => {
  const { api, esc, km, walk, price, icon, toast, CATEGORY } = LL;
  const $ = id => document.getElementById(id);
  const id = new URLSearchParams(location.search).get('id');
  const root = $('placeRoot');
  const loc = LL.place.get();
  let place;

  $('backBtn').onclick = () => (history.length > 1 ? history.back() : (location.href = 'home.html'));

  function render(p) {
    const cat = CATEGORY[p.category];
    document.title = `${p.name} | LocalLoop`;
    $('headerAddress').textContent = p.address || cat.label;
    $('bookmarkBtn').classList.toggle('ll-nav-active', p.saved);
    $('bookmarkBtn').querySelector('.material-symbols-outlined').style.fontVariationSettings = `'FILL' ${p.saved ? 1 : 0}`;

    root.innerHTML = `
      <section class="ll-card">
        <div class="ll-hero" style="height:14rem">${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}">`
          : `<span class="material-symbols-outlined ll-hero-icon">${cat.icon}</span>`}
          <div class="ll-badges"><span class="ll-badge">${cat.emoji} ${cat.label}</span><span class="ll-badge">${price(p.avg_price)}</span>
            <span class="ll-badge">${icon('near_me')} ${km(p.distance_m)} · ${walk(p.distance_m)}</span></div></div>
        <div class="ll-card-body">
          <div class="ll-between"><h1 class="ll-title" style="font-size:24px">${esc(p.name)}</h1>
            <div class="ll-sub" style="flex-direction:column;align-items:flex-end;gap:0"><b style="font-size:18px;color:var(--ll-text)">${p.saves}</b>saves</div></div>
          <p class="ll-sub">${icon('location_on')}${esc(p.address || '')}${p.opening_hours ? ` · ${icon('schedule')}${esc(p.opening_hours)}` : ''}</p>
          ${p.description ? `<p class="ll-text" style="font-size:14px">${esc(p.description)}</p>` : ''}
          ${p.tags.length ? `<div class="ll-tags">${p.tags.map(t => `<span class="ll-tag">${esc(t.replace(/-/g, ' '))}</span>`).join('')}</div>` : ''}
          <div class="ll-row">
            <a class="ll-btn" id="dirBtn" target="_blank" rel="noopener" href="${LL.directionsUrl(p.lat, p.lng)}">${icon('directions')} Directions</a>
            ${p.phone ? `<a class="ll-btn ll-btn-ghost" id="callBtn" href="tel:${esc(p.phone.replace(/\s/g, ''))}">${icon('call')} Call</a>` : ''}
            <button class="ll-btn ll-btn-ghost" id="saveBtn2">${icon('bookmark')} ${p.saved ? 'Saved' : 'Save'}</button>
            <a class="ll-btn ll-btn-ghost" href="community.html?place=${p.id}&name=${encodeURIComponent(p.name)}">${icon('edit_note')} Post about this place</a>
          </div>
          ${p.owner_name ? `<p class="ll-sub">${icon('verified')} Managed on LocalLoop by its owner</p>` : ''}
        </div>
      </section>

      ${p.offers.length ? `<section><div class="ll-section-title">${icon('local_offer')}Offers</div>
        <div class="space-y-3">${p.offers.map(o => `<div class="ll-card"><div class="ll-card-body" style="gap:.35rem">
          <div class="ll-between"><b>${esc(o.title)}</b>${o.valid_until ? `<span class="ll-sub">till ${new Date(o.valid_until).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>` : ''}</div>
          ${o.description ? `<span class="ll-text">${esc(o.description)}</span>` : ''}
          <button class="ll-btn" style="align-self:flex-start" data-claim="${o.id}">${icon('redeem')} Claim offer</button></div></div>`).join('')}</div></section>` : ''}

      ${p.events.length ? `<section><div class="ll-section-title">${icon('event')}Upcoming here</div>
        <div class="space-y-3">${p.events.map(e => `<div class="ll-card"><div class="ll-card-body" style="gap:.3rem">
          <span class="ll-flair event" style="align-self:flex-start">${LL.when(e.starts_at)}</span><b>${esc(e.title)}</b>
          ${e.description ? `<span class="ll-text">${esc(e.description)}</span>` : ''}</div></div>`).join('')}</div></section>` : ''}

      <section><div class="ll-section-title">${icon('forum')}What the neighbourhood says</div>
        ${p.posts.length ? `<div class="space-y-2">${p.posts.map(x => `<a class="ll-card" style="display:block;text-decoration:none" href="community.html?post=${x.id}">
          <div class="ll-card-body" style="gap:.2rem"><b style="font-size:14px">${esc(x.title)}</b>
          <span class="ll-sub">${esc(x.author)} · ${LL.ago(x.created_at)} · ▲ ${x.score}</span></div></a>`).join('')}</div>`
          : `<div class="ll-empty">No posts yet. Be the first to share something about ${esc(p.name)}.</div>`}
      </section>

      <section><div class="ll-section-title">${icon('map')}Location</div><div id="placeMap" class="ll-map" style="height:220px"></div></section>

      ${p.nearby.length ? `<section><div class="ll-section-title">${icon('travel_explore')}Similar places nearby</div>
        <div class="ll-scroll-x">${p.nearby.map(n => `<a class="ll-card" style="text-decoration:none" href="place-details.html?id=${n.id}">
          <div class="ll-card-body" style="gap:.25rem"><b>${esc(n.name)}</b><span class="ll-sub">${km(n.distance_m)} from here · ${price(n.avg_price)}</span></div></a>`).join('')}</div></section>` : ''}
    `;
    drawMap(p);
  }

  function drawMap(p) {
    const go = () => {
      const m = L.map('placeMap', { scrollWheelZoom: false }).setView([p.lat, p.lng], 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
      L.marker([p.lat, p.lng]).addTo(m).bindPopup(esc(p.name)).openPopup();
    };
    if (window.L) return go();
    const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css' });
    const js = Object.assign(document.createElement('script'), { src: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', onload: go });
    document.head.append(css, js);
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

  root.addEventListener('click', e => {
    if (e.target.closest('#saveBtn2')) toggleSave();
    if (e.target.closest('#dirBtn')) track('directions');
    if (e.target.closest('#callBtn')) track('call');
    const claim = e.target.closest('[data-claim]');
    if (claim) { track('offer_claim'); claim.disabled = true; claim.textContent = '✓ Claimed - show this screen at the counter'; }
  });
  $('bookmarkBtn').addEventListener('click', toggleSave);
  $('shareBtn').addEventListener('click', async () => {
    const data = { title: place?.name || 'LocalLoop', url: location.href };
    if (navigator.share) return navigator.share(data).catch(() => {});
    await navigator.clipboard?.writeText(location.href); toast('Link copied');
  });

  if (!id) { root.innerHTML = '<div class="ll-empty">No place selected. <a class="ll-link" href="home.html">Go to the feed</a></div>'; return; }
  api(`/places/${id}`, { params: { lat: loc.lat, lng: loc.lng } })
    .then(p => { place = p; render(p); })
    .catch(err => { root.innerHTML = `<div class="ll-empty">${esc(err.message)} · <a class="ll-link" href="home.html">Back to feed</a></div>`; });
})();
