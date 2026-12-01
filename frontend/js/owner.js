/* Business owner dashboard: real analytics from place_interactions, offers, events, new listings. */
(() => {
  const { api, esc, icon, toast, CATEGORY } = LL;
  const $ = id => document.getElementById(id);
  const root = $('ownerRoot');
  let places = [], current = null, days = 7, data = null;

  LL.wireNav('profile');
  if (!LL.requireLogin('business')) return;
  $('ownerName').textContent = LL.session.user.name;

  const METRICS = [
    ['view', 'Profile views', 'visibility'], ['directions', 'Direction taps', 'directions'],
    ['save', 'New saves', 'bookmark'], ['offer_claim', 'Offer claims', 'redeem'], ['call', 'Calls', 'call'],
  ];
  const change = c => (c == null ? '<span class="ll-sub">new</span>'
    : `<span class="${c >= 0 ? 'll-up' : 'll-down'}">${c >= 0 ? '▲' : '▼'} ${Math.abs(c)}%</span>`);

  function render() {
    const a = data.actions, maxV = Math.max(1, ...data.daily_views.map(d => d.views));
    const peak = data.hourly.reduce((best, h) => (h.n > (best?.n || 0) ? h : best), null);
    const hourLabel = h => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
    root.innerHTML = `
      <div class="ll-between" style="align-items:center">
        <div><h2 class="ll-title" style="font-size:24px">${esc(current.name)}</h2>
          <span class="ll-sub">${CATEGORY[current.category].emoji} ${CATEGORY[current.category].label} · saved by ${data.saved_by} people ·
          <a class="ll-link" href="place-details.html?id=${current.id}">View public page →</a></span></div>
        <div class="ll-row">
          ${places.length > 1 ? `<select class="ll-select" id="placeSelect" style="width:auto">${places.map(p => `<option value="${p.id}" ${p.id === current.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>` : ''}
          <select class="ll-select" id="daysSelect" style="width:auto">
            ${[7, 14, 30].map(d => `<option value="${d}" ${d === days ? 'selected' : ''}>Last ${d} days</option>`).join('')}</select>
          <button class="ll-btn ll-btn-ghost" id="addPlaceBtn">${icon('add_business')} Add a place</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));gap:.75rem">
        ${METRICS.map(([k, label, ic]) => `<div class="ll-card ll-stat"><div class="ll-sub">${icon(ic)} ${label}</div>
          <div class="n">${a[k].current}</div>${change(a[k].change_pct)} <span class="ll-sub">vs previous ${days} days</span></div>`).join('')}
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:.75rem">
        <div class="ll-card"><div class="ll-card-body">
          <div class="ll-section-title">${icon('bar_chart')}Daily profile views</div>
          <div class="ll-bars">${data.daily_views.map((d, i) => `<div title="${d.views} views">
            <small>${d.views}</small><div class="bar ${i === data.daily_views.length - 1 ? 'today' : ''}" style="height:${(d.views / maxV) * 100}%"></div>
            <small>${new Date(d.day).toLocaleDateString('en-IN', { day: 'numeric', month: days > 7 ? undefined : 'short' })}</small></div>`).join('')}</div>
          ${peak ? `<div class="ll-why">Busiest hour: <b>${hourLabel(peak.hour)} – ${hourLabel((peak.hour + 1) % 24)}</b>. Post offers just before it.</div>` : ''}
        </div></div>

        <div class="ll-card"><div class="ll-card-body">
          <div class="ll-between"><div class="ll-section-title">${icon('local_offer')}Your offers</div>
            <button class="ll-btn" id="newOfferBtn" style="padding:.35rem .7rem">${icon('add')} New offer</button></div>
          ${data.offers.length ? data.offers.map(o => `<div class="ll-between" style="border-top:1px solid var(--ll-border);padding-top:.5rem">
            <div><b style="font-size:14px">${esc(o.title)}</b><div class="ll-sub">${o.active ? '🟢 Active' : '⚪ Expired'}${o.valid_until ? ` · till ${new Date(o.valid_until).toLocaleDateString('en-IN')}` : ''}</div></div>
            <button class="ll-vote" data-del-offer="${o.id}" title="Delete offer">${icon('delete')}</button></div>`).join('')
            : '<p class="ll-sub">No offers yet. Offers show up on your place page and boost your listing.</p>'}
          <button class="ll-btn ll-btn-ghost" id="newEventBtn" style="align-self:flex-start">${icon('event')} Host an event here</button>
        </div></div>
      </div>`;
  }

  async function load() {
    try {
      data = await api(`/business/places/${current.id}/analytics`, { params: { days } });
      $('switchName').textContent = current.name; $('switchAddr').textContent = current.address || '';
      render();
    } catch (err) { root.innerHTML = `<div class="ll-empty">${esc(err.message)}</div>`; }
  }

  function formModal(title, fields, submit) {
    LL.modal(`<div class="ll-between"><b class="ll-title">${title}</b><button class="ll-vote" data-close>${icon('close')}</button></div>
      <form class="ll-form" style="margin-top:1rem">${fields}<button class="ll-btn" style="padding:.7rem">Save</button></form>`, (box, close) => {
      box.querySelector('form').addEventListener('submit', async e => {
        e.preventDefault();
        const val = id => box.querySelector('#' + id)?.value.trim() || null;
        try { await submit(val); close(); } catch (err) { toast(err.message); }
      });
    });
  }
  const field = (id, label, attrs = '') => `<div><label class="ll-label" for="${id}">${label}</label><input class="ll-input" id="${id}" ${attrs}></div>`;

  function newOffer() {
    formModal('New offer', field('oTitle', 'Title', 'required minlength="3" placeholder="e.g. 20% off for students"') +
      `<div><label class="ll-label" for="oDesc">Details</label><textarea class="ll-textarea" id="oDesc" rows="3"></textarea></div>` +
      field('oUntil', 'Valid until', 'type="date"'),
      async val => { await api(`/business/places/${current.id}/offers`, { method: 'POST', body: { title: val('oTitle'), description: val('oDesc'), valid_until: val('oUntil') } });
        toast('Offer published'); load(); });
  }

  function newEvent() {
    formModal('Host an event', field('eTitle', 'Title', 'required minlength="3"') +
      `<div><label class="ll-label" for="eDesc">Details</label><textarea class="ll-textarea" id="eDesc" rows="3"></textarea></div>` +
      field('eStart', 'Starts', 'type="datetime-local" required') + field('eEnd', 'Ends', 'type="datetime-local"'),
      async val => {
        const iso = v => (v ? new Date(v).toISOString() : null);
        await api('/events', { method: 'POST', body: { title: val('eTitle'), description: val('eDesc'), starts_at: iso(val('eStart')), ends_at: iso(val('eEnd')), place_id: current.id } });
        toast('Event published - it now shows up for people nearby');
      });
  }

  function newPlace() {
    const here = LL.place.get();
    formModal('Add a place', field('nName', 'Business name', 'required minlength="2"') +
      `<div><label class="ll-label" for="nCat">Category</label><select class="ll-select" id="nCat">${Object.entries(CATEGORY).map(([k, c]) => `<option value="${k}">${c.emoji} ${c.label}</option>`).join('')}</select></div>` +
      `<div><label class="ll-label" for="nDesc">Description</label><textarea class="ll-textarea" id="nDesc" rows="3" placeholder="What makes it special? This text also powers smart search."></textarea></div>` +
      field('nAddr', 'Address') + field('nPrice', 'Average spend per person (₹)', 'type="number" min="0"') +
      field('nTags', 'Tags (comma separated)', 'placeholder="wifi, student discount, late night"') +
      field('nHours', 'Opening hours', 'placeholder="9:00 AM - 10:00 PM"') + field('nPhone', 'Phone') +
      `<div class="ll-row">${field('nLat', 'Latitude', `type="number" step="any" required value="${here.lat}"`)}${field('nLng', 'Longitude', `type="number" step="any" required value="${here.lng}"`)}</div>
       <button type="button" class="ll-btn ll-btn-ghost" id="useGps">${icon('my_location')} Use my current location</button>`,
      async val => {
        const r = await api('/places', { method: 'POST', body: {
          name: val('nName'), category: val('nCat'), description: val('nDesc'), address: val('nAddr'),
          avg_price: val('nPrice') ? +val('nPrice') : null, tags: (val('nTags') || '').split(',').filter(Boolean),
          opening_hours: val('nHours'), phone: val('nPhone'), lat: +val('nLat'), lng: +val('nLng') } });
        toast('Place listed!'); await init(r.id);
      });
    document.getElementById('useGps').onclick = async () => {
      try { const p = await LL.place.detect(); document.getElementById('nLat').value = p.lat; document.getElementById('nLng').value = p.lng; }
      catch (err) { toast(err.message); }
    };
  }

  function exportCsv() {
    if (!data) return;
    const rows = [['day', 'views'], ...data.daily_views.map(d => [d.day, d.views]), [],
      ['action', `last_${days}_days`, `previous_${days}_days`], ...Object.entries(data.actions).map(([k, v]) => [k, v.current, v.previous])];
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' })),
      download: `${current.name.replace(/\W+/g, '-')}-analytics.csv` });
    a.click();
  }

  root.addEventListener('change', e => {
    if (e.target.id === 'daysSelect') { days = +e.target.value; load(); }
    if (e.target.id === 'placeSelect') { current = places.find(p => p.id === +e.target.value); load(); }
  });
  root.addEventListener('click', async e => {
    if (e.target.closest('#newOfferBtn')) newOffer();
    if (e.target.closest('#newEventBtn')) newEvent();
    if (e.target.closest('#addPlaceBtn')) newPlace();
    const del = e.target.closest('[data-del-offer]');
    if (del && confirm('Delete this offer?')) { await api(`/business/offers/${del.dataset.delOffer}`, { method: 'DELETE' }).catch(err => toast(err.message)); load(); }
  });
  $('exportBtn').addEventListener('click', exportCsv);

  async function init(selectId) {
    try {
      places = await api('/business/places');
      if (!places.length) {
        root.innerHTML = `<div class="ll-card"><div class="ll-card-body" style="align-items:flex-start">
          <b class="ll-title">Welcome, ${esc(LL.session.user.name)}!</b>
          <p class="ll-text">List your business so people nearby can discover it, save it and claim your offers.</p>
          <button class="ll-btn" id="addPlaceBtn">${icon('add_business')} Add your first place</button></div></div>`;
        return;
      }
      current = places.find(p => p.id === selectId) || places[0];
      load();
    } catch (err) { root.innerHTML = `<div class="ll-empty">${esc(err.message)}</div>`; }
  }
  init();
})();
