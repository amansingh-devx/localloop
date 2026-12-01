/* LoopSquare: the hyperlocal community feed. Posts near you, Helpful votes, threaded comments, photo posts. */
(() => {
  const { api, esc, km, ago, icon, toast } = LL;
  const C = Shell.COMMUNITIES;
  const $ = id => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  const state = { sort: 'hot', category: qs.get('c') && C[qs.get('c')] ? qs.get('c') : '', q: '' };
  const where = () => { const l = LL.place.get(); return { lat: l.lat, lng: l.lng, radius: Shell.radius.get() }; };

  Shell.mount({ active: state.category ? 'c-' + state.category : 'feed', search: 'Search LoopSquare',
    onSearch: q => { state.q = q; loadPosts(); } });
  const u = LL.session.user;
  $('composeAvatar').textContent = u ? Shell.initials(u.name) : '?';

  function markActive() {
    document.querySelectorAll('[data-sort]').forEach(b => b.classList.toggle('on', b.dataset.sort === state.sort));
    document.querySelectorAll('#shellLeft .rd-nav-item').forEach(a => {
      const c = a.dataset.community;
      a.classList.toggle('on', c ? c === state.category : (!state.category && a.getAttribute('href') === 'community.html'));
    });
    const c = C[state.category];
    $('aboutTitle').textContent = c ? `l/${c.name}` : 'LoopSquare';
    $('aboutText').textContent = c ? c.about : 'The neighbourhood feed for students and residents around you. Every post is pinned to a real spot, so you only see what is actually nearby.';
    $('banner').hidden = !c;
    if (c) $('banner').innerHTML = `<div class="ll-row"><span class="rd-avatar"><span class="material-symbols-outlined">${c.icon}</span></span>
      <div><b style="font-size:20px">l/${c.name}</b><p class="rd-muted">${c.about}</p></div></div>`;
  }

  // ---------- Post card (LocalLoop style: distance first, pinned place, Helpful votes) ----------
  const vote = p => `<div class="rd-pill rd-vote ${p.my_vote === 1 ? 'voted-up' : p.my_vote === -1 ? 'voted-down' : ''}" data-rail="${p.id}">
      <button class="up ${p.my_vote === 1 ? 'on' : ''}" data-vote="1" data-id="${p.id}" title="Helpful"><span class="material-symbols-outlined">thumb_up</span></button>
      <b data-score="${p.id}">${p.score}</b>
      <button class="down ${p.my_vote === -1 ? 'on' : ''}" data-vote="-1" data-id="${p.id}" title="Not helpful"><span class="material-symbols-outlined">thumb_down</span></button></div>`;

  const attach = p => p.place_id ? `<a class="rd-attach" href="place.html?id=${p.place_id}">
      <span class="em">📍</span><div><b>${esc(p.place_name)}</b><span>${km(p.distance_m)} from you · tap for details & directions</span></div>
      <span class="material-symbols-outlined go">chevron_right</span></a>` : '';

  const photo = p => {
    const src = p.image_url || p.place_image;
    return src ? `<div class="rd-media"><img src="${esc(src)}" alt="" loading="lazy" onerror="this.parentElement.remove()"></div>` : '';
  };

  const postCard = p => {
    const c = C[p.category] || { name: p.category, icon: 'forum' };
    return `<article class="rd-post" data-open="${p.id}">
      <div class="rd-meta"><span class="rd-avatar sm"><span class="material-symbols-outlined" style="font-size:14px">${c.icon}</span></span>
        <b>l/${c.name}</b><span>•</span><span class="rd-distance"><span class="material-symbols-outlined" style="font-size:14px">near_me</span>${km(p.distance_m)}</span>
        <span>•</span><span>${ago(p.created_at)}</span><span>•</span><span>${esc(p.author)}${p.author_role === 'business' ? ' 🏪' : ''}</span></div>
      <h3 class="rd-title">${esc(p.title)}</h3>
      ${p.body ? `<p class="rd-body">${esc(p.body)}</p>` : ''}
      ${photo(p)}${attach(p)}
      <div class="rd-actions">
        ${vote(p)}
        <button class="rd-pill" data-open="${p.id}"><span class="material-symbols-outlined">chat_bubble</span>${p.comment_count}</button>
        <button class="rd-pill" data-share="${p.id}"><span class="material-symbols-outlined">share</span>Share</button>
      </div></article>`;
  };

  async function loadPosts() {
    markActive();
    try {
      const data = await api('/posts', { params: { ...where(), sort: state.sort, category: state.category, q: state.q } });
      $('postsList').innerHTML = data.posts.length ? data.posts.map(postCard).join('')
        : `<div class="ll-empty">${state.q ? `No posts match “${esc(state.q)}”.` : `Nothing posted within ${km(Shell.radius.get())} yet. Start the conversation!`}</div>`;
    } catch (err) { $('postsList').innerHTML = `<div class="ll-empty">${esc(err.message)}</div>`; }
  }

  async function loadSide() {
    try {
      const [stats, events, places] = await Promise.all([api('/stats', { params: where() }), api('/events', { params: where() }),
        api('/places', { params: { ...where(), limit: 5 } })]);
      $('statPosts').textContent = stats.posts_this_week;
      $('statPlaces').textContent = stats.places;
      $('statEvents').textContent = stats.upcoming_events;
      $('sideEvents').innerHTML = events.slice(0, 4).map(e => `<a class="rd-side-item" href="${e.place_id ? `place.html?id=${e.place_id}` : '#'}">
        <span>${LL.when(e.starts_at)}</span><b>${esc(e.title)}</b><span>${esc(e.place_name || 'Nearby')} · ${km(e.distance_m)}</span></a>`).join('')
        || '<p class="rd-muted">No upcoming events nearby.</p>';
      $('sidePlaces').innerHTML = places.places.map(x => `<a class="rd-side-item" href="place.html?id=${x.id}">
        <b>${LL.cat(x.category).emoji} ${esc(x.name)}</b><span>${km(x.distance_m)} · ${x.saves} saves</span></a>`).join('');
    } catch (err) { console.warn(err); }
  }

  // ---------- Voting ----------
  async function castVote(btn) {
    if (!LL.requireLogin()) return;
    const id = btn.dataset.id;
    const value = btn.classList.contains('on') ? 0 : +btn.dataset.vote;   // clicking an active button removes your vote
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

  // ---------- Post thread ----------
  function thread(comments, parent = null, depth = 0) {
    return comments.filter(c => c.parent_id === parent).map(c => `
      <div class="${depth ? 'rd-thread' : ''}" style="margin-top:.75rem">
        <div class="rd-meta"><span class="rd-avatar sm">${Shell.initials(c.author)}</span><b>${esc(c.author)}</b><span>•</span><span>${ago(c.created_at)}</span></div>
        <p style="margin:.35rem 0 .25rem 2rem;font-size:14px;line-height:1.5">${esc(c.body)}</p>
        <button class="rd-pill" style="margin-left:1.6rem;height:28px" data-reply="${c.id}" data-name="${esc(c.author)}"><span class="material-symbols-outlined">reply</span>Reply</button>
        <div style="margin-left:1rem">${thread(comments, c.id, depth + 1)}</div>
      </div>`).join('');
  }

  async function openPost(id) {
    let post;
    try { post = await api(`/posts/${id}`, { params: where() }); } catch (err) { return toast(err.message); }
    const c = C[post.category] || { name: post.category, icon: 'forum' };
    LL.modal(`
      <div class="ll-between"><div class="rd-meta"><span class="rd-avatar sm"><span class="material-symbols-outlined" style="font-size:14px">${c.icon}</span></span>
        <b>l/${c.name}</b><span>•</span><span class="rd-distance">${km(post.distance_m)}</span><span>•</span><span>${ago(post.created_at)}</span><span>•</span><span>${esc(post.author)}</span></div>
        <button class="rd-icon" data-close>${icon('close')}</button></div>
      <h2 class="rd-title" style="font-size:22px">${esc(post.title)}</h2>
      ${post.body ? `<p style="font-size:15px;line-height:1.6;white-space:pre-wrap;margin:.25rem 0 .75rem">${esc(post.body)}</p>` : ''}
      ${photo(post)}${attach(post)}
      <div class="rd-actions">${vote(post)}</div>
      <form id="commentForm" class="ll-form" style="margin-top:1rem">
        <span class="rd-muted" id="replyingTo" hidden></span>
        <textarea class="ll-textarea" id="commentBody" rows="2" placeholder="${LL.session.token ? 'Add to the conversation' : 'Log in to comment'}" required></textarea>
        <button class="rd-create" style="align-self:flex-end;background:#790D16;color:#fff">Comment</button>
      </form>
      <div class="rd-side-title" style="margin-top:1rem">${post.comments.length} comments</div>
      <div>${thread(post.comments) || '<p class="rd-muted" style="margin-top:.5rem">No comments yet. Be the first!</p>'}</div>`, (box, close) => {
      let parentId = null;
      box.addEventListener('click', e => {
        const r = e.target.closest('[data-reply]');
        if (r) { parentId = +r.dataset.reply; const lbl = box.querySelector('#replyingTo'); lbl.hidden = false;
          lbl.textContent = `Replying to ${r.dataset.name}`; box.querySelector('#commentBody').focus(); }
        const v = e.target.closest('[data-vote]'); if (v) castVote(v);
      });
      box.querySelector('#commentForm').addEventListener('submit', async e => {
        e.preventDefault();
        if (!LL.requireLogin()) return;
        try {
          await api(`/posts/${id}/comments`, { method: 'POST', body: { body: box.querySelector('#commentBody').value.trim(), parent_id: parentId } });
          close(); openPost(id); loadPosts();
        } catch (err) { toast(err.message); }
      });
    });
  }

  // ---------- Create post (with optional photo) ----------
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
        <textarea class="ll-textarea" id="pBody" rows="4" placeholder="Details (optional)"></textarea>
        <label class="rd-upload" id="pDrop"><span class="material-symbols-outlined">add_a_photo</span><span id="pHint">Add a photo (optional, max 5 MB)</span>
          <input type="file" id="pFile" accept="image/*" hidden></label>
        <p class="rd-muted">📍 ${placeName ? `Pinned to <b>${esc(placeName)}</b>` : `Pinned to your area (${esc(loc.label)})`}</p>
        <button class="rd-create" id="pSubmit" style="align-self:flex-end;background:#790D16;color:#fff">Post</button>
      </form>`, (box, close) => {
      box.querySelector('#pTitle').focus();
      box.querySelector('#pFile').addEventListener('change', async e => {
        const file = e.target.files[0]; if (!file) return;
        const hint = box.querySelector('#pHint'); hint.textContent = 'Uploading…';
        try {
          imageUrl = await LL.upload(file);
          box.querySelector('#pDrop').innerHTML = `<img src="${imageUrl}" alt="">` + '<span>Photo added ✓</span>';
        } catch (err) { hint.textContent = err.message; }
      });
      box.querySelector('#postForm').addEventListener('submit', async e => {
        e.preventDefault();
        box.querySelector('#pSubmit').disabled = true;
        try {
          await api('/posts', { method: 'POST', body: {
            title: box.querySelector('#pTitle').value.trim(), body: box.querySelector('#pBody').value.trim() || null,
            category: box.querySelector('#pCat').value, image_url: imageUrl, place_id: placeId ? +placeId : null, lat: loc.lat, lng: loc.lng } });
          close(); toast('Posted to LoopSquare!'); state.sort = 'new'; loadPosts(); loadSide();
          if (placeId || qs.get('create')) history.replaceState(null, '', 'community.html');
        } catch (err) { toast(err.message); box.querySelector('#pSubmit').disabled = false; }
      });
    });
  }
  window.openCreatePost = createPost;

  // ---------- Events ----------
  document.addEventListener('click', e => {
    const comm = e.target.closest('#shellLeft [data-community]');
    if (comm) { e.preventDefault(); state.category = comm.dataset.community; history.replaceState(null, '', `community.html?c=${state.category}`);
      loadPosts(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const home = e.target.closest('#shellLeft a[href="community.html"]');
    if (home) { e.preventDefault(); state.category = ''; history.replaceState(null, '', 'community.html'); loadPosts(); return; }
    const s = e.target.closest('[data-sort]');
    if (s) { state.sort = s.dataset.sort; loadPosts(); return; }
    const v = e.target.closest('#postsList [data-vote]');
    if (v) { castVote(v); return; }
    const sh = e.target.closest('[data-share]');
    if (sh) { navigator.clipboard?.writeText(`${location.origin}${location.pathname}?post=${sh.dataset.share}`); toast('Link copied'); return; }
    if (e.target.closest('#postsList a')) return;
    const o = e.target.closest('#postsList [data-open]');
    if (o) openPost(o.dataset.open);
  });
  ['createBtn2', 'compose'].forEach(id => $(id).addEventListener('click', createPost));
  window.addEventListener('ll:refresh', () => { loadPosts(); loadSide(); });

  loadPosts(); loadSide();
  if (qs.get('post')) openPost(qs.get('post'));
  if (qs.get('place') || qs.get('create')) createPost();
})();
