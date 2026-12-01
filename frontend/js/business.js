/* For businesses: real analytics from place_interactions, photo, offers, events, new listings. */
(() => {
  const { api, esc, icon, toast } = LL;
  const $ = id => document.getElementById(id);
  const root = $('ownerRoot');
  let places = [], current = null, days = 7, data = null;

  Shell.mount({ active: 'business' });
  const me = LL.session.user;
  if (!me || me.role !== 'business') {
    root.innerHTML = `
      <section class="rd-comm-head"><div class="cover"></div><div class="row">
        <span class="rd-comm-icon"><span class="material-symbols-outlined">storefront</span></span>
        <div class="grow"><h1>LocalLoop for businesses</h1><p class="rd-muted">Cafes, PGs, shops and print shops around BMSIT: get found by people within walking distance.</p></div></div></section>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:.75rem">
        ${[['visibility', 'Real analytics', 'See profile views, direction taps, saves and offer claims, with week-on-week change and your busiest hour.'],
           ['local_offer', 'Offers & events', 'Publish student offers and host events that show up for everyone inside their radius.'],
           ['add_a_photo', 'Your listing', 'Add real photos, hours and prices. Your description also powers LocalLoop smart search.']]
          .map(([ic, t, d]) => `<div class="ll-card"><div class="ll-card-body"><span class="material-symbols-outlined" style="color:var(--rd-brand)">${ic}</span><b>${t}</b><span class="rd-muted">${d}</span></div></div>`).join('')}
      </div>
      <div class="ll-card"><div class="ll-card-body">
        <b>${me ? `You're logged in as a student (u/${esc(me.username || me.name)}).` : 'You are not logged in.'}</b>
        <span class="rd-muted">Business dashboards need a business account. For a live demo, open the demo owner account of "The Chai & Code Cafe" with one click.</span>
        <div class="rd-actions">
          <button class="rd-create" id="demoOwner" style="background:#790D16;color:#fff">${icon('play_arrow')} Open demo business dashboard</button>
          <a class="rd-pill" href="auth.html?role=business&mode=signup&next=business.html">${icon('person_add')} Create a business account</a>
        </div></div></div>`;
    $('demoOwner').onclick = async () => {
      try {
        // Demo account from database/seed.sql (password documented in the README)
        LL.session.save(await api('/auth/login', { method: 'POST', body: { email: 'owner@localloop.dev', password: 'password123' } }));
        toast('Logged in as the demo business owner'); setTimeout(() => location.reload(), 500);
      } catch (err) { toast(err.message); }
    };
    return;
  }

  const METRICS = [['view', 'Profile views', 'visibility'], ['directions', 'Direction taps', 'directions'],
    ['save', 'New saves', 'bookmark'], ['offer_claim', 'Offer claims', 'redeem'], ['call', 'Calls', 'call']];
  const change = c => (c == null ? '<span class="ll-sub">new</span>'
    : `<span class="${c >= 0 ? 'll-up' : 'll-down'}">${c >= 0 ? '▲' : '▼'} ${Math.abs(c)}%</span>`);
  const hourLabel = h => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;

  function render() {
    const a = data.actions, maxV = Math.max(1, ...data.daily_views.map(d => d.views));
    const peak = data.hourly.reduce((best, h) => (h.n > (best?.n || 0) ? h : best), null);
    const cat = LL.cat(current.category);
    root.innerHTML = `
      <div class="rd-page-head">
        <div><h1>${esc(current.name)}</h1><p class="rd-muted">${cat.emoji} ${cat.label} · saved by ${data.saved_by} people ·
          <a class="ll-link" href="place.html?id=${current.id}">View public page →</a></p></div>
        <div class="ll-row">
          ${places.length > 1 ? `<select class="ll-select" id="placeSelect" style="width:auto">${places.map(p => `<option value="${p.id}" ${p.id === current.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>` : ''}
          <select class="ll-select" id="daysSelect" style="width:auto">${[7, 14, 30].map(d => `<option value="${d}" ${d === days ? 'selected' : ''}>Last ${d} days</option>`).join('')}</select>
          <button class="rd-pill" id="exportBtn">${icon('download')} CSV</button>
          <button class="rd-pill" id="addPlaceBtn">${icon('add_business')} Add a place</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));gap:.75rem">
        ${METRICS.map(([k, label, ic]) => `<div class="ll-card ll-stat"><div class="ll-sub">${icon(ic)} ${label}</div>
          <div class="n">${a[k].current}</div>${change(a[k].change_pct)} <span class="ll-sub">vs previous ${days} days</span></div>`).join('')}
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:.75rem">
        <div class="ll-card"><div class="ll-card-body">
          <div class="rd-side-title">Daily profile views</div>
          <div class="ll-bars">${data.daily_views.map((d, i) => `<div title="${d.views} views"><small>${d.views}</small>
            <div class="bar ${i === data.daily_views.length - 1 ? 'today' : ''}" style="height:${(d.views / maxV) * 100}%"></div>
            <small>${new Date(d.day).toLocaleDateString('en-IN', { day: 'numeric', month: days > 7 ? undefined : 'short' })}</small></div>`).join('')}</div>
          ${peak ? `<div class="ll-why">Busiest hour: <b>${hourLabel(peak.hour)} – ${hourLabel((peak.hour + 1) % 24)}</b>. Post offers just before it.</div>` : ''}
        </div></div>

        <div class="ll-card"><div class="ll-card-body">
          <div class="ll-between"><div class="rd-side-title">Your offers</div>
            <button class="rd-pill" id="newOfferBtn">${icon('add')} New offer</button></div>
          ${data.offers.length ? data.offers.map(o => `<div class="ll-between" style="border-top:1px solid var(--rd-line);padding-top:.5rem">
            <div><b style="font-size:14px">${esc(o.title)}</b><div class="ll-sub">${o.active ? '🟢 Active' : '⚪ Expired'}${o.valid_until ? ` · till ${new Date(o.valid_until).toLocaleDateString('en-IN')}` : ''}</div></div>
            <button class="rd-icon" data-del-offer="${o.id}" title="Delete offer">${icon('delete')}</button></div>`).join('')
            : '<p class="rd-muted">No offers yet. Offers appear on your place page and boost your listing.</p>'}
          <button class="rd-pill" id="newEventBtn" style="align-self:flex-start">${icon('event')} Host an event here</button>
        </div></div>

        <div class="ll-card"><div class="ll-card-body">
          <div class="rd-side-title">Listing photo</div>
          ${current.image_url ? `<img src="${esc(current.image_url)}" alt="" style="width:100%;max-height:180px;object-fit:cover;border-radius:.6rem" onerror="this.remove()">` : '<p class="rd-muted">No photo yet. Places with a real photo get more taps.</p>'}
          <label class="rd-upload"><span class="material-symbols-outlined">add_a_photo</span><span id="photoHint">Upload a photo of your place (max 5 MB)</span>
            <input type="file" id="photoFile" accept="image/*" hidden></label>
        </div></div>
      </div>`;
  }

  async function load() {
    try { data = await api(`/business/places/${current.id}/analytics`, { params: { days } }); render(); }
    catch (err) { root.innerHTML = `<div class="ll-empty">${esc(err.message)}</div>`; }
  }

  function formModal(title, fields, submit, onMount) {
    LL.modal(`<div class="ll-between"><b style="font-size:20px">${title}</b><button class="rd-icon" data-close>${icon('close')}</button></div>
      <form class="ll-form" style="margin-top:1rem">${fields}<button class="rd-create" type="submit" style="align-self:flex-end;background:#790D16;color:#fff">Save</button></form>`, (box, close) => {
      box.querySelector('form').addEventListener('submit', async e => {
        e.preventDefault();
        const val = id => box.querySelector('#' + id)?.value.trim() || null;
        try { await submit(val); close(); } catch (err) { toast(err.message); }
      });
      if (onMount) onMount(box);
    });
  }
  const field = (id, label, attrs = '') => `<div><label class="ll-label" for="${id}">${label}</label><input class="ll-input" id="${id}" ${attrs}></div>`;
  const area = (id, label, ph = '') => `<div><label class="ll-label" for="${id}">${label}</label><textarea class="ll-textarea" id="${id}" rows="3" placeholder="${ph}"></textarea></div>`;

  const newOffer = () => formModal('New offer', field('oTitle', 'Title', 'required minlength="3" placeholder="e.g. 20% off for students"') +
    area('oDesc', 'Details') + field('oUntil', 'Valid until', 'type="date"'),
    async val => { await api(`/business/places/${current.id}/offers`, { method: 'POST', body: { title: val('oTitle'), description: val('oDesc'), valid_until: val('oUntil') } });
      toast('Offer published'); load(); });

  const newEvent = () => formModal('Host an event', field('eTitle', 'Title', 'required minlength="3"') + area('eDesc', 'Details') +
    field('eStart', 'Starts', 'type="datetime-local" required') + field('eEnd', 'Ends', 'type="datetime-local"'),
    async val => {
      const iso = v => (v ? new Date(v).toISOString() : null);
      await api('/events', { method: 'POST', body: { title: val('eTitle'), description: val('eDesc'), starts_at: iso(val('eStart')), ends_at: iso(val('eEnd')), place_id: current.id } });
      toast('Event published: people nearby can see it now');
    });

  function newPlace() {
    const here = LL.place.get();
    let imageUrl = null;
    formModal('Add a place', field('nName', 'Business name', 'required minlength="2"') +
      `<div><label class="ll-label" for="nCat">Category</label><select class="ll-select" id="nCat">${Object.entries(LL.CATEGORY).map(([k, c]) => `<option value="${k}">${c.emoji} ${c.label}</option>`).join('')}</select></div>` +
      area('nDesc', 'Description', 'What makes it special? This text also powers smart search.') +
      field('nAddr', 'Address') + field('nPrice', 'Average spend per person (₹)', 'type="number" min="0"') +
      field('nTags', 'Tags (comma separated)', 'placeholder="wifi, student discount, late night"') + field('nHours', 'Opening hours') + field('nPhone', 'Phone') +
      `<label class="rd-upload" id="nDrop"><span class="material-symbols-outlined">add_a_photo</span><span id="nHint">Add a real photo (optional)</span><input type="file" id="nFile" accept="image/*" hidden></label>` +
      `<div class="ll-row">${field('nLat', 'Latitude', `type="number" step="any" required value="${here.lat}"`)}${field('nLng', 'Longitude', `type="number" step="any" required value="${here.lng}"`)}</div>
       <button type="button" class="rd-pill" id="useGps">${icon('my_location')} Use my current location</button>`,
      async val => {
        const r = await api('/places', { method: 'POST', body: {
          name: val('nName'), category: val('nCat'), description: val('nDesc'), address: val('nAddr'), image_url: imageUrl,
          avg_price: val('nPrice') ? +val('nPrice') : null, tags: (val('nTags') || '').split(',').filter(Boolean),
          opening_hours: val('nHours'), phone: val('nPhone'), lat: +val('nLat'), lng: +val('nLng') } });
        toast('Place listed!'); await init(r.id);
      },
      box => {
        box.querySelector('#useGps').onclick = async () => {
          try { const p = await LL.place.detect(); box.querySelector('#nLat').value = p.lat; box.querySelector('#nLng').value = p.lng; }
          catch (err) { toast(err.message); }
        };
        box.querySelector('#nFile').addEventListener('change', async e => {
          const f = e.target.files[0]; if (!f) return;
          box.querySelector('#nHint').textContent = 'Uploading…';
          try { imageUrl = await LL.upload(f); box.querySelector('#nDrop').innerHTML = `<img src="${imageUrl}" alt=""><span>Photo added ✓</span>`; }
          catch (err) { box.querySelector('#nHint').textContent = err.message; }
        });
      });
  }

  function exportCsv() {
    const rows = [['day', 'views'], ...data.daily_views.map(d => [d.day, d.views]), [],
      ['action', `last_${days}_days`, `previous_${days}_days`], ...Object.entries(data.actions).map(([k, v]) => [k, v.current, v.previous])];
    Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' })),
      download: `${current.name.replace(/\W+/g, '-')}-analytics.csv` }).click();
  }

  root.addEventListener('change', async e => {
    if (e.target.id === 'daysSelect') { days = +e.target.value; load(); }
    if (e.target.id === 'placeSelect') { current = places.find(p => p.id === +e.target.value); load(); }
    if (e.target.id === 'photoFile' && e.target.files[0]) {
      $('photoHint').textContent = 'Uploading…';
      try {
        const url = await LL.upload(e.target.files[0]);
        await api(`/business/places/${current.id}`, { method: 'PATCH', body: { image_url: url } });
        current.image_url = url; toast('Photo updated'); render();
      } catch (err) { $('photoHint').textContent = err.message; }
    }
  });
  root.addEventListener('click', async e => {
    if (e.target.closest('#newOfferBtn')) newOffer();
    if (e.target.closest('#newEventBtn')) newEvent();
    if (e.target.closest('#addPlaceBtn')) newPlace();
    if (e.target.closest('#exportBtn')) exportCsv();
    const del = e.target.closest('[data-del-offer]');
    if (del && confirm('Delete this offer?')) { await api(`/business/offers/${del.dataset.delOffer}`, { method: 'DELETE' }).catch(err => toast(err.message)); load(); }
  });

  async function init(selectId) {
    try {
      places = await api('/business/places');
      if (!places.length) {
        root.innerHTML = `<div class="ll-card"><div class="ll-card-body" style="align-items:flex-start">
          <h1 class="rd-title" style="font-size:24px">Welcome, ${esc(LL.session.user.name)}!</h1>
          <p class="rd-muted">List your business so people nearby can discover it, save it and claim your offers.</p>
          <button class="rd-create" id="addPlaceBtn" style="background:#790D16;color:#fff">${icon('add_business')} Add your first place</button></div></div>`;
        return;
      }
      current = places.find(p => p.id === selectId) || places[0];
      load();
    } catch (err) { root.innerHTML = `<div class="ll-empty">${esc(err.message)}</div>`; }
  }
  init();
})();
