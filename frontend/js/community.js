/* LoopSquare feed: Reddit-style, but everything is pinned to a place near you. */
(() => {
  const { api, esc, km, ago, icon, toast } = LL;
  const C = Shell.COMMUNITIES;
  const $ = id => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  const state = {
    category: qs.get('c') && C[qs.get('c')] ? qs.get('c') : '',
    sort: ['best', 'hot', 'new', 'top', 'near'].includes(qs.get('sort')) ? qs.get('sort') : 'best',
    q: '',
  };
  const where = () => { const l = LL.place.get(); return { lat: l.lat, lng: l.lng, radius: Shell.radius.get() }; };
  let joined = {};   // community key -> joined?

  const activeNav = () => state.category ? 'c-' + state.category : state.sort === 'top' ? 'popular' : state.sort === 'near' ? 'near' : 'feed';
  Shell.mount({ active: activeNav(), search: 'Search LoopSquare', onSearch: q => { state.q = q; loadPosts(); } });
  const u = LL.session.user;
  if (u) $('composeAvatar').outerHTML = Shell.avatar(u.name, '');

  // ---------- Community header + about card ----------
  async function renderCommunity() {
    const list = await Shell.communities().catch(() => []);
    joined = Object.fromEntries(list.map(c => [c.key, c.joined]));
    const c = list.find(x => x.key === state.category);
    $('commHead').hidden = !c;
    if (c) {
      $('commHead').innerHTML = `<div class="cover"></div><div class="row">
        <span class="rd-comm-icon"><span class="material-symbols-outlined">${c.icon}</span></span>
        <div class="grow"><h1>l/${c.name}</h1><p class="rd-muted">${c.members} members · ${c.posts_this_week} posts this week near you</p></div>
        <button class="rd-create" data-create style="background:var(--rd-pill)"><span class="material-symbols-outlined">add</span>Create post</button>
        <button class="rd-join ${c.joined ? 'joined' : ''}" data-join="${c.key}">${c.joined ? 'Joined' : 'Join'}</button></div>`;
      $('aboutTitle').textContent = `l/${c.name}`;
      $('aboutText').textContent = c.about;
      $('aboutStats').innerHTML = `<div><b>${c.members}</b><span>members</span></div><div><b>${c.posts_this_week}</b><span>posts this week</span></div><div><b>${km(Shell.radius.get())}</b><span>your radius</span></div>`;
      $('rules').innerHTML = `<div class="rd-card-body"><div class="rd-side-title">l/${c.name} rules</div><ol class="rd-rules">${c.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ol></div>`;
      $('rules').hidden = false;
      document.title = `l/${c.name} · LocalLoop`;
    } else {
      $('rules').hidden = true;
    }
    document.querySelectorAll('.rd-post [data-join]').forEach(b => { b.hidden = !!joined[b.dataset.join] || !!state.category; });
  }

  // ---------- Post card ----------
  const voteBox = p => `<div class="rd-pill rd-vote ${p.my_vote === 1 ? 'voted-up' : p.my_vote === -1 ? 'voted-down' : ''}" data-rail="${p.id}">
      <button class="up ${p.my_vote === 1 ? 'on' : ''}" data-vote="1" data-id="${p.id}" aria-label="Upvote"><span class="material-symbols-outlined">arrow_upward</span></button>
      <b data-score="${p.id}">${p.score}</b>
      <button class="down ${p.my_vote === -1 ? 'on' : ''}" data-vote="-1" data-id="${p.id}" aria-label="Downvote"><span class="material-symbols-outlined">arrow_downward</span></button></div>`;

  const postCard = p => {
    const c = C[p.category] || { name: p.category, icon: 'forum' };
    const img = p.image_url || p.place_image;
    return `<article class="rd-post" data-open="${p.id}">
      <div class="rd-post-head">
        <div class="rd-meta"><span class="rd-avatar sm"><span class="material-symbols-outlined" style="font-size:14px">${c.icon}</span></span>
          <a class="rd-comm-link" href="community.html?c=${p.category}" data-community-link="${p.category}">l/${c.name}</a><span>•</span><span>${ago(p.created_at)}</span>
          <span>•</span><span class="rd-distance"><span class="material-symbols-outlined" style="font-size:14px">near_me</span>${km(p.distance_m)}</span></div>
        <button class="rd-join" data-join="${p.category}" ${joined[p.category] || state.category ? 'hidden' : ''}>Join</button>
      </div>
      <div class="rd-meta" style="margin-top:.15rem">u/${esc(p.author_username)}${p.author_role === 'business' ? ' · 🏪 business' : ''}</div>
      <h3 class="rd-title">${esc(p.title)}</h3>
      ${p.body ? `<p class="rd-body">${esc(p.body)}</p>` : ''}
      ${img ? `<div class="rd-media"><img src="${esc(img)}" alt="" loading="lazy" onerror="this.parentElement.remove()"></div>` : ''}
      ${p.place_id ? `<a class="rd-attach" href="place.html?id=${p.place_id}"><span class="em">📍</span><div><b>${esc(p.place_name)}</b>
        <span>${km(p.distance_m)} from you · details & directions</span></div><span class="material-symbols-outlined go">chevron_right</span></a>` : ''}
      <div class="rd-actions">
        ${voteBox(p)}
        <a class="rd-pill" href="post.html?id=${p.id}"><span class="material-symbols-outlined">chat_bubble</span>${p.comment_count}</a>
        <button class="rd-pill" data-share="${p.id}"><span class="material-symbols-outlined">ios_share</span>Share</button>
      </div></article>`;
  };

  async function loadPosts() {
    document.querySelectorAll('[data-sort]').forEach(b => b.classList.toggle('on', b.dataset.sort === state.sort));
    try {
      const feed = !state.category && state.sort === 'best' && LL.session.token ? 'home' : 'all';
      const data = await api('/posts', { params: { ...where(), sort: state.sort, category: state.category, q: state.q, feed } });
      await renderCommunity();
      const l = LL.place.get(), others = data.posts.length;
      $('scopeLine').innerHTML = `<span class="material-symbols-outlined">radar</span>Showing <b>${others} post${others === 1 ? '' : 's'}</b> within
        <b>${km(Shell.radius.get())}</b> of <b>${esc(l.label === 'Your location' ? 'you' : l.label)}</b>${feed === 'home' ? ' from communities you joined' : ''}.
        <span>Change the radius or location to see the feed change.</span>`;
      $('postsList').innerHTML = data.posts.length ? data.posts.map(postCard).join('')
        : `<div class="ll-empty">${state.q ? `No posts match “${esc(state.q)}”.` : `Nothing here within ${km(Shell.radius.get())} yet. Be the first to post!`}</div>`;
    } catch (err) { $('postsList').innerHTML = `<div class="ll-empty">${esc(err.message)}</div>`; }
  }

  async function loadSide() {
    try {
      const [stats, events, places] = await Promise.all([api('/stats', { params: where() }), api('/events', { params: where() }),
        api('/places', { params: { ...where(), limit: 5 } })]);
      if (!state.category) $('aboutStats').innerHTML = `<div><b>${stats.posts_this_week}</b><span>posts this week</span></div>
        <div><b>${stats.places}</b><span>places nearby</span></div><div><b>${stats.upcoming_events}</b><span>upcoming events</span></div>`;
      $('sideEvents').innerHTML = events.slice(0, 4).map(e => `<a class="rd-side-item" href="${e.place_id ? `place.html?id=${e.place_id}` : 'community.html?c=event'}">
        <span>${LL.when(e.starts_at)}</span><b>${esc(e.title)}</b><span>${esc(e.place_name || 'Nearby')} · ${km(e.distance_m)}</span></a>`).join('')
        || '<p class="rd-muted">No upcoming events nearby.</p>';
      $('sidePlaces').innerHTML = places.places.map(x => `<a class="rd-side-item" href="place.html?id=${x.id}">
        <b>${LL.cat(x.category).emoji} ${esc(x.name)}</b><span>${km(x.distance_m)} · ${x.saves} saves</span></a>`).join('');
    } catch (err) { console.warn(err); }
    const rec = Shell.recent.get();
    $('recentBox').hidden = !rec.length;
    $('recentList').innerHTML = rec.map(r => `<a class="rd-recent" href="post.html?id=${r.id}">
      ${r.img ? `<img src="${esc(r.img)}" alt="" onerror="this.outerHTML='<span class=ph>📍</span>'">` : `<span class="ph"><span class="material-symbols-outlined">forum</span></span>`}
      <div><span>l/${esc((C[r.community] || {}).name || r.community)}</span><b>${esc(r.title)}</b><span>${r.score} points · ${r.comments} comments</span></div></a>`).join('');
  }

  // ---------- Actions ----------
  async function castVote(btn) {
    if (!LL.requireLogin()) return;
    const id = btn.dataset.id;
    const value = btn.classList.contains('on') ? 0 : +btn.dataset.vote;
    try {
      const r = await api(`/posts/${id}/vote`, { method: 'POST', body: { value } });
      document.querySelectorAll(`[data-rail="${id}"]`).forEach(rail => {
        rail.querySelector('[data-score]').textContent = r.score;
        rail.querySelector('.up').classList.toggle('on', r.my_vote === 1);
        rail.querySelector('.down').classList.toggle('on', r.my_vote === -1);
        rail.classList.toggle('voted-up', r.my_vote === 1);
        rail.classList.toggle('voted-down', r.my_vote === -1);
      });
    } catch (err) { toast(err.message); }
  }

  async function toggleJoin(key) {
    if (!LL.requireLogin()) return;
    try {
      const r = await api(`/communities/${key}/join`, { method: 'POST' });
      toast(r.joined ? `Joined l/${C[key].name}` : `Left l/${C[key].name}`);
      await Shell.communities(true);
      Shell.refreshNav();
      renderCommunity();
    } catch (err) { toast(err.message); }
  }

  function createPost() {
    if (!LL.requireLogin()) return;
    const placeId = qs.get('place'), placeName = qs.get('name'), loc = LL.place.get();
    let imageUrl = null;
    LL.modal(`
      <div class="ll-between"><b style="font-size:20px">Create post</b><button class="rd-icon" data-close>${icon('close')}</button></div>
      <form id="postForm" class="ll-form" style="margin-top:1rem">
        <select class="ll-select" id="pCat">${Object.entries(C).map(([k, c]) =>
          `<option value="${k}" ${k === (state.category || 'discussion') ? 'selected' : ''}>l/${c.name}</option>`).join('')}</select>
        <input class="ll-input" id="pTitle" required minlength="3" maxlength="200" placeholder="Title">
        <textarea class="ll-textarea" id="pBody" rows="5" placeholder="Body text (optional)"></textarea>
        <label class="rd-upload" id="pDrop"><span class="material-symbols-outlined">add_a_photo</span><span id="pHint">Add a photo (optional, max 5 MB)</span>
          <input type="file" id="pFile" accept="image/*" hidden></label>
        <p class="rd-muted">📍 ${placeName ? `Pinned to <b>${esc(placeName)}</b>` : `Pinned to your area (${esc(loc.label)})`}</p>
        <button class="rd-create" id="pSubmit" style="align-self:flex-end;background:#790D16;color:#fff">Post</button>
      </form>`, (box, close) => {
      box.querySelector('#pTitle').focus();
      box.querySelector('#pFile').addEventListener('change', async e => {
        const file = e.target.files[0]; if (!file) return;
        box.querySelector('#pHint').textContent = 'Uploading…';
        try { imageUrl = await LL.upload(file); box.querySelector('#pDrop').innerHTML = `<img src="${imageUrl}" alt=""><span>Photo added ✓</span>`; }
        catch (err) { box.querySelector('#pHint').textContent = err.message; }
      });
      box.querySelector('#postForm').addEventListener('submit', async e => {
        e.preventDefault();
        box.querySelector('#pSubmit').disabled = true;
        try {
          const r = await api('/posts', { method: 'POST', body: {
            title: box.querySelector('#pTitle').value.trim(), body: box.querySelector('#pBody').value.trim() || null,
            category: box.querySelector('#pCat').value, image_url: imageUrl, place_id: placeId ? +placeId : null, lat: loc.lat, lng: loc.lng } });
          close(); location.href = `post.html?id=${r.id}`;
        } catch (err) { toast(err.message); box.querySelector('#pSubmit').disabled = false; }
      });
    });
  }
  window.openCreatePost = createPost;

  document.addEventListener('click', e => {
    const join = e.target.closest('[data-join]');
    if (join) { e.stopPropagation(); toggleJoin(join.dataset.join); return; }
    if (e.target.closest('[data-create]')) { createPost(); return; }
    const comm = e.target.closest('#shellLeft [data-community], [data-community-link]');
    if (comm) {
      e.preventDefault();
      state.category = comm.dataset.community || comm.dataset.communityLink;
      history.replaceState(null, '', `community.html?c=${state.category}`);
      document.querySelectorAll('#shellLeft .rd-nav-item').forEach(a => a.classList.toggle('on', a.dataset.community === state.category));
      loadPosts(); window.scrollTo({ top: 0, behavior: 'smooth' }); return;
    }
    const s = e.target.closest('[data-sort]');
    if (s) { state.sort = s.dataset.sort; loadPosts(); return; }
    const v = e.target.closest('#postsList [data-vote]');
    if (v) { castVote(v); return; }
    const sh = e.target.closest('[data-share]');
    if (sh) { navigator.clipboard?.writeText(`${location.origin}/pages/post.html?id=${sh.dataset.share}`); toast('Link copied'); return; }
    if (e.target.closest('#postsList a')) return;
    const o = e.target.closest('#postsList [data-open]');
    if (o) location.href = `post.html?id=${o.dataset.open}`;
  });
  $('compose').addEventListener('click', createPost);
  $('createBtn2').addEventListener('click', createPost);
  window.addEventListener('ll:refresh', () => { Shell.communities(true); loadPosts(); loadSide(); });

  if (qs.get('post')) location.replace(`post.html?id=${qs.get('post')}`);   // old share links
  loadPosts(); loadSide();
  if (qs.get('place') || qs.get('create')) createPost();
})();
