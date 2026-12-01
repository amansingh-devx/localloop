/* LoopSquare: Reddit-style community feed. Posts near you, votes, threaded comments, creating posts. */
(() => {
  const { api, esc, km, ago, icon, toast } = LL;
  const $ = id => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  let loc = LL.place.get();
  const state = { sort: 'hot', category: '', q: '', radius: 5000 };
  // Post categories shown as local communities ("l/" = LocalLoop, like "r/" on Reddit)
  const COMMUNITIES = {
    discussion: { name: 'AskNearby', icon: 'help', about: 'Questions and recommendations from people around you.' },
    event: { name: 'Events', icon: 'event', about: 'Meetups, tournaments, clean-ups and club events nearby.' },
    collab: { name: 'BuddyUp', icon: 'group_add', about: 'Find teammates, sports partners and study groups.' },
    issue: { name: 'LocalIssues', icon: 'report', about: 'Streetlights, water, garbage, roads: civic problems in your area.' },
    recommendation: { name: 'Reviews', icon: 'reviews', about: 'Honest reviews of local spots.' },
    marketplace: { name: 'Marketplace', icon: 'sell', about: 'Buy, sell and give away things to neighbours.' },
    campus: { name: 'BMSITCampus', icon: 'school', about: 'Campus guide: blocks, canteens, hangouts and tips for BMSIT&M students.' },
  };
  let timer;

  LL.wireNav('feed');
  const initials = name => (name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();

  // ---------- Header / sidebar ----------
  function renderUser() {
    const u = LL.session.user;
    $('avatarBtn').textContent = u ? initials(u.name) : '';
    $('avatarBtn').innerHTML = u ? initials(u.name) : '<span class="material-symbols-outlined">person</span>';
    $('composeAvatar').textContent = u ? initials(u.name) : '?';
    $('locLabel').textContent = loc.label === 'Your location' ? 'Near you' : 'BMSIT';
  }

  $('communityNav').innerHTML = `<button class="rd-nav-item" data-community=""><span class="material-symbols-outlined">forum</span>All of LoopSquare</button>` +
    Object.entries(COMMUNITIES).map(([k, c]) =>
      `<button class="rd-nav-item" data-community="${k}"><span class="material-symbols-outlined">${c.icon}</span>l/${c.name}</button>`).join('');

  function markActive() {
    document.querySelectorAll('[data-sort]').forEach(b => b.classList.toggle('on', b.dataset.sort === state.sort));
    document.querySelectorAll('[data-community]').forEach(b => b.classList.toggle('on', b.dataset.community === state.category));
    const c = COMMUNITIES[state.category];
    $('aboutTitle').textContent = c ? `l/${c.name}` : 'LoopSquare';
    $('aboutText').textContent = c ? c.about : 'The neighbourhood feed for students and residents around you. Every post is pinned to a place on the map.';
    $('banner').hidden = !c;
    if (c) $('banner').innerHTML = `<div class="ll-row"><span class="rd-avatar"><span class="material-symbols-outlined">${c.icon}</span></span>
      <div><b style="font-size:20px">l/${c.name}</b><p class="rd-muted">${c.about}</p></div></div>`;
  }

  // ---------- Post cards ----------
  const vote = p => `<div class="rd-pill rd-vote ${p.my_vote === 1 ? 'voted-up' : p.my_vote === -1 ? 'voted-down' : ''}" data-rail="${p.id}">
      <button class="up ${p.my_vote === 1 ? 'on' : ''}" data-vote="1" data-id="${p.id}" aria-label="Upvote"><span class="material-symbols-outlined">arrow_upward</span></button>
      <b data-score="${p.id}">${p.score}</b>
      <button class="down ${p.my_vote === -1 ? 'on' : ''}" data-vote="-1" data-id="${p.id}" aria-label="Downvote"><span class="material-symbols-outlined">arrow_downward</span></button></div>`;

  const postCard = p => {
    const c = COMMUNITIES[p.category];
    return `<article class="rd-post" data-open="${p.id}">
      <div class="rd-meta"><span class="rd-avatar sm"><span class="material-symbols-outlined" style="font-size:14px">${c.icon}</span></span>
        <b>l/${c.name}</b><span>•</span><span>${ago(p.created_at)}</span><span>•</span><span>${km(p.distance_m)} away</span>
        <span>•</span><span>u/${esc(p.author.split(' ')[0].toLowerCase())}${p.author_role === 'business' ? ' 🏪' : ''}</span></div>
      <h3 class="rd-title">${esc(p.title)}</h3>
      ${p.body ? `<p class="rd-body">${esc(p.body)}</p>` : ''}
      ${p.place_image ? `<div class="rd-media"><img src="${esc(p.place_image)}" alt="${esc(p.place_name)}" loading="lazy" onerror="this.parentElement.remove()"></div>` : ''}
      <div class="rd-actions">
        ${vote(p)}
        <button class="rd-pill" data-open="${p.id}"><span class="material-symbols-outlined">chat_bubble</span>${p.comment_count}</button>
        <button class="rd-pill" data-share="${p.id}"><span class="material-symbols-outlined">share</span>Share</button>
        ${p.place_name ? `<a class="rd-pill" href="place-details.html?id=${p.place_id}"><span class="material-symbols-outlined">location_on</span>${esc(p.place_name)}</a>` : ''}
      </div></article>`;
  };

  async function loadPosts() {
    markActive();
    try {
      const data = await api('/posts', { params: { lat: loc.lat, lng: loc.lng, radius: state.radius, sort: state.sort, category: state.category, q: state.q } });
      $('postsList').innerHTML = data.posts.length ? data.posts.map(postCard).join('')
        : `<div class="ll-empty">${state.q ? `No posts match “${esc(state.q)}”.` : 'No posts here yet. Start the conversation!'}</div>`;
    } catch (err) { $('postsList').innerHTML = `<div class="ll-empty">${esc(err.message)}</div>`; }
  }

  async function loadSide() {
    const p = { lat: loc.lat, lng: loc.lng, radius: state.radius };
    try {
      const [stats, events, places] = await Promise.all([api('/stats', { params: p }), api('/events', { params: p }), api('/places', { params: { ...p, limit: 5 } })]);
      $('statPosts').textContent = stats.posts_this_week;
      $('statPlaces').textContent = stats.places;
      $('statEvents').textContent = stats.upcoming_events;
      $('sideEvents').innerHTML = events.slice(0, 4).map(e => `<a class="rd-side-item" href="${e.place_id ? `place-details.html?id=${e.place_id}` : '#'}">
        <span>${LL.when(e.starts_at)}</span><b>${esc(e.title)}</b><span>${esc(e.place_name || 'Nearby')} · ${km(e.distance_m)}</span></a>`).join('')
        || '<p class="rd-muted">No upcoming events nearby.</p>';
      $('sidePlaces').innerHTML = places.places.map(x => `<a class="rd-side-item" href="place-details.html?id=${x.id}">
        <b>${LL.CATEGORY[x.category].emoji} ${esc(x.name)}</b><span>${km(x.distance_m)} · ${x.saves} saves</span></a>`).join('');
    } catch (err) { console.warn(err); }
  }

  // ---------- Voting ----------
  async function castVote(btn) {
    if (!LL.requireLogin()) return;
    const id = btn.dataset.id;
    const value = btn.classList.contains('on') ? 0 : +btn.dataset.vote;   // clicking an active arrow removes your vote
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
        <div class="rd-meta"><span class="rd-avatar sm">${initials(c.author)}</span><b>${esc(c.author)}</b><span>•</span><span>${ago(c.created_at)}</span></div>
        <p style="margin:.35rem 0 .25rem 2rem;font-size:14px;line-height:1.5">${esc(c.body)}</p>
        <button class="rd-pill" style="margin-left:1.6rem;height:28px" data-reply="${c.id}" data-name="${esc(c.author)}"><span class="material-symbols-outlined">reply</span>Reply</button>
        <div style="margin-left:1rem">${thread(comments, c.id, depth + 1)}</div>
      </div>`).join('');
  }

  async function openPost(id) {
    let post;
    try { post = await api(`/posts/${id}`, { params: { lat: loc.lat, lng: loc.lng } }); } catch (err) { return toast(err.message); }
    const c = COMMUNITIES[post.category];
    LL.modal(`
      <div class="ll-between"><div class="rd-meta"><span class="rd-avatar sm"><span class="material-symbols-outlined" style="font-size:14px">${c.icon}</span></span>
        <b>l/${c.name}</b><span>•</span><span>${ago(post.created_at)}</span><span>•</span><span>${esc(post.author)}</span></div>
        <button class="rd-icon" data-close>${icon('close')}</button></div>
      <h2 class="rd-title" style="font-size:22px">${esc(post.title)}</h2>
      ${post.body ? `<p style="font-size:15px;line-height:1.6;white-space:pre-wrap;margin:.25rem 0 .75rem">${esc(post.body)}</p>` : ''}
      ${post.place_image ? `<div class="rd-media"><img src="${esc(post.place_image)}" alt="" onerror="this.parentElement.remove()"></div>` : ''}
      <div class="rd-actions">${vote(post)}
        ${post.place_name ? `<a class="rd-pill" href="place-details.html?id=${post.place_id}"><span class="material-symbols-outlined">location_on</span>${esc(post.place_name)}</a>` : ''}</div>
      <form id="commentForm" class="ll-form" style="margin-top:1rem">
        <span class="rd-muted" id="replyingTo" hidden></span>
        <textarea class="ll-textarea" id="commentBody" rows="2" placeholder="${LL.session.token ? 'Join the conversation' : 'Log in to comment'}" required></textarea>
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

  // ---------- Create post ----------
  function createPost() {
    if (!LL.requireLogin()) return;
    const placeId = qs.get('place'), placeName = qs.get('name');
    LL.modal(`
      <div class="ll-between"><b style="font-size:20px">Create post</b><button class="rd-icon" data-close>${icon('close')}</button></div>
      <form id="postForm" class="ll-form" style="margin-top:1rem">
        <select class="ll-select" id="pCat">${Object.entries(COMMUNITIES).map(([k, c]) =>
          `<option value="${k}" ${k === (state.category || 'discussion') ? 'selected' : ''}>l/${c.name}</option>`).join('')}</select>
        <input class="ll-input" id="pTitle" required minlength="3" maxlength="200" placeholder="Title">
        <textarea class="ll-textarea" id="pBody" rows="5" placeholder="Body text (optional)"></textarea>
        <p class="rd-muted">📍 ${placeName ? `Pinned to <b>${esc(placeName)}</b>` : `Pinned to your area (${esc(loc.label)})`}</p>
        <button class="rd-create" style="align-self:flex-end;background:#790D16;color:#fff">Post</button>
      </form>`, (box, close) => {
      box.querySelector('#pTitle').focus();
      box.querySelector('#postForm').addEventListener('submit', async e => {
        e.preventDefault();
        try {
          await api('/posts', { method: 'POST', body: {
            title: box.querySelector('#pTitle').value.trim(), body: box.querySelector('#pBody').value.trim() || null,
            category: box.querySelector('#pCat').value, place_id: placeId ? +placeId : null, lat: loc.lat, lng: loc.lng } });
          close(); toast('Posted!'); state.sort = 'new'; loadPosts(); loadSide();
          if (placeId || qs.get('create')) history.replaceState(null, '', 'community.html');
        } catch (err) { toast(err.message); }
      });
    });
  }

  // ---------- Events ----------
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-sort]');
    if (s) { state.sort = s.dataset.sort; loadPosts(); return; }
    const c = e.target.closest('[data-community]');
    if (c) { state.category = c.dataset.community; loadPosts(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const v = e.target.closest('#postsList [data-vote]');
    if (v) { castVote(v); return; }
    const sh = e.target.closest('[data-share]');
    if (sh) { navigator.clipboard?.writeText(`${location.origin}${location.pathname}?post=${sh.dataset.share}`); toast('Link copied'); return; }
    if (e.target.closest('#postsList a')) return;
    const o = e.target.closest('#postsList [data-open]');
    if (o) openPost(o.dataset.open);
  });

  $('postSearch').addEventListener('input', e => { state.q = e.target.value.trim(); clearTimeout(timer); timer = setTimeout(loadPosts, 300); });
  ['createBtn', 'createBtn2', 'compose'].forEach(id => $(id).addEventListener('click', createPost));
  $('radius').addEventListener('input', e => { state.radius = +e.target.value; $('radiusLabel').textContent = km(state.radius); });
  $('radius').addEventListener('change', () => { loadPosts(); loadSide(); });

  const syncTheme = () => ($('themeIcon').textContent = document.documentElement.classList.contains('dark') ? 'light_mode' : 'dark_mode');
  $('themeBtn').addEventListener('click', () => { document.documentElement.classList.toggle('dark'); syncTheme(); });

  $('locBtn').addEventListener('click', async () => {
    toast('Finding your location…');
    try { loc = await LL.place.detect(); toast('Showing posts around you'); }
    catch (err) { LL.place.reset(); loc = LL.place.get(); toast(err.message); }
    renderUser(); loadPosts(); loadSide();
  });

  // ---------- Start ----------
  syncTheme(); renderUser(); loadPosts(); loadSide();
  if (qs.get('post')) openPost(qs.get('post'));
  if (qs.get('place') || qs.get('create')) createPost();
})();
