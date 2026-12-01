/* LoopSquare community: posts near you, votes, threaded comments, creating posts. */
(() => {
  const { api, esc, km, ago, icon, toast } = LL;
  const $ = id => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  const loc = LL.place.get();
  const state = { sort: 'hot', category: '', q: '', radius: 5000 };
  const FLAIR = { discussion: '❓ Q&A', event: '📅 Event', collab: '🤝 Collab', issue: '⚠️ Local issue', recommendation: '☕ Review', marketplace: '🛒 Marketplace' };
  let timer;

  LL.wireNav('post');

  const voteRail = p => `<div class="ll-score">
      <button class="ll-vote up ${p.my_vote === 1 ? 'on' : ''}" data-vote="1" data-id="${p.id}" aria-label="Upvote">${icon('arrow_upward')}</button>
      <b data-score="${p.id}" style="font-size:14px">${p.score}</b>
      <button class="ll-vote down ${p.my_vote === -1 ? 'on' : ''}" data-vote="-1" data-id="${p.id}" aria-label="Downvote">${icon('arrow_downward')}</button></div>`;

  const postCard = p => `<article class="ll-card" data-post="${p.id}"><div class="ll-card-body" style="flex-direction:row;gap:.75rem">
      ${voteRail(p)}
      <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:.4rem">
        <div class="ll-row"><span class="ll-flair ${p.category}">${FLAIR[p.category]}</span>
          <span class="ll-sub">${esc(p.author)}${p.author_role === 'business' ? ' · 🏪 business' : ''} · ${ago(p.created_at)} · ${km(p.distance_m)} away</span></div>
        <b class="ll-title" style="font-size:16px;cursor:pointer" data-open="${p.id}">${esc(p.title)}</b>
        ${p.body ? `<p class="ll-text" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(p.body)}</p>` : ''}
        <div class="ll-row">
          ${p.place_name ? `<a class="ll-tag" style="text-decoration:none" href="place-details.html?id=${p.place_id}">📍 ${esc(p.place_name)}</a>` : ''}
          <button class="ll-btn ll-btn-ghost" style="padding:.3rem .6rem" data-open="${p.id}">${icon('chat_bubble')} ${p.comment_count} comment${p.comment_count === 1 ? '' : 's'}</button>
          <button class="ll-btn ll-btn-ghost" style="padding:.3rem .6rem" data-share="${p.id}">${icon('share')} Share</button>
        </div>
      </div></div></article>`;

  async function loadPosts() {
    try {
      const data = await api('/posts', { params: { lat: loc.lat, lng: loc.lng, radius: state.radius, sort: state.sort, category: state.category, q: state.q } });
      $('postsList').innerHTML = data.posts.length ? data.posts.map(postCard).join('')
        : '<div class="ll-empty">No posts here yet. Start the conversation!</div>';
    } catch (err) { $('postsList').innerHTML = `<div class="ll-empty">${esc(err.message)}</div>`; }
  }

  async function loadSide() {
    try {
      const [stats, events] = await Promise.all([
        api('/stats', { params: { lat: loc.lat, lng: loc.lng, radius: state.radius } }),
        api('/events', { params: { lat: loc.lat, lng: loc.lng, radius: state.radius } }),
      ]);
      $('statPosts').textContent = stats.posts_this_week;
      $('statEvents').textContent = stats.upcoming_events;
      $('statPlaces').textContent = stats.places;
      $('sideEvents').innerHTML = events.map(e => `<div class="ll-card"><div class="ll-card-body" style="gap:.3rem">
        <span class="ll-flair event" style="align-self:flex-start">${LL.when(e.starts_at)}</span><b style="font-size:14px">${esc(e.title)}</b>
        <span class="ll-sub">${esc(e.place_name || 'Nearby')} · ${km(e.distance_m)}</span></div></div>`).join('') || '<div class="ll-empty">No upcoming events</div>';
    } catch (err) { console.warn(err); }
  }

  // ---------- Votes (optimistic update, then confirm with the server) ----------
  async function vote(btn) {
    if (!LL.requireLogin()) return;
    const id = btn.dataset.id, rail = btn.closest('.ll-score');
    const value = btn.classList.contains('on') ? 0 : +btn.dataset.vote;   // clicking an active arrow removes the vote
    try {
      const r = await api(`/posts/${id}/vote`, { method: 'POST', body: { value } });
      document.querySelectorAll(`[data-score="${id}"]`).forEach(el => (el.textContent = r.score));
      document.querySelectorAll(`.ll-score`).forEach(rl => {
        if (rl.querySelector(`[data-id="${id}"]`)) {
          rl.querySelector('.up').classList.toggle('on', r.my_vote === 1);
          rl.querySelector('.down').classList.toggle('on', r.my_vote === -1);
        }
      });
    } catch (err) { toast(err.message); }
  }

  // ---------- Post with threaded comments ----------
  function commentTree(comments, parent = null, depth = 0) {
    return comments.filter(c => c.parent_id === parent).map(c => `
      <div class="ll-comment" style="margin-left:${Math.min(depth, 4) * 0.75}rem">
        <span class="ll-sub"><b style="color:var(--ll-text)">${esc(c.author)}</b> · ${ago(c.created_at)}</span>
        <p class="ll-text">${esc(c.body)}</p>
        <button class="ll-link" style="background:none;border:0;padding:0;font-size:12px;cursor:pointer" data-reply="${c.id}" data-name="${esc(c.author)}">Reply</button>
        ${commentTree(comments, c.id, depth + 1)}
      </div>`).join('');
  }

  async function openPost(id) {
    let post;
    try { post = await api(`/posts/${id}`, { params: { lat: loc.lat, lng: loc.lng } }); } catch (err) { return toast(err.message); }
    LL.modal(`
      <div class="ll-between"><span class="ll-flair ${post.category}">${FLAIR[post.category]}</span><button class="ll-vote" data-close>${icon('close')}</button></div>
      <div style="display:flex;gap:.75rem;margin-top:.75rem">${voteRail(post)}
        <div style="flex:1;display:flex;flex-direction:column;gap:.5rem">
          <b class="ll-title" style="font-size:19px">${esc(post.title)}</b>
          <span class="ll-sub">${esc(post.author)} · ${ago(post.created_at)}${post.place_name ? ` · 📍 <a class="ll-link" href="place-details.html?id=${post.place_id}">${esc(post.place_name)}</a>` : ''}</span>
          ${post.body ? `<p class="ll-text" style="font-size:14px;white-space:pre-wrap">${esc(post.body)}</p>` : ''}
        </div></div>
      <div class="ll-section-title" style="margin-top:1rem">${icon('forum')}${post.comments.length} comments</div>
      <div id="commentList">${commentTree(post.comments) || '<p class="ll-sub">No comments yet.</p>'}</div>
      <form id="commentForm" class="ll-form" style="margin-top:1rem">
        <span class="ll-sub" id="replyingTo" hidden></span>
        <textarea class="ll-textarea" id="commentBody" rows="2" placeholder="${LL.session.token ? 'Add a comment…' : 'Log in to comment'}" required></textarea>
        <button class="ll-btn" style="align-self:flex-end">Comment</button>
      </form>`, (box, close) => {
      let parentId = null;
      box.addEventListener('click', e => {
        const r = e.target.closest('[data-reply]');
        if (r) { parentId = +r.dataset.reply; box.querySelector('#replyingTo').hidden = false;
          box.querySelector('#replyingTo').textContent = `Replying to ${r.dataset.name}`; box.querySelector('#commentBody').focus(); }
        const v = e.target.closest('[data-vote]'); if (v) vote(v);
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
  function newPost() {
    if (!LL.requireLogin()) return;
    const placeId = qs.get('place'), placeName = qs.get('name');
    LL.modal(`
      <div class="ll-between"><b class="ll-title">Create a post</b><button class="ll-vote" data-close>${icon('close')}</button></div>
      <form id="postForm" class="ll-form" style="margin-top:1rem">
        <div><label class="ll-label">Type</label><select class="ll-select" id="pCat">
          ${Object.entries(FLAIR).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
        <div><label class="ll-label">Title</label><input class="ll-input" id="pTitle" required minlength="3" maxlength="200" placeholder="What's happening nearby?"></div>
        <div><label class="ll-label">Details</label><textarea class="ll-textarea" id="pBody" rows="4" placeholder="Add details (optional)"></textarea></div>
        <p class="ll-sub">${icon('location_on')}${placeName ? `Pinned to <b>${esc(placeName)}</b>` : `Pinned to your area (${esc(loc.label)})`}</p>
        <button class="ll-btn" style="padding:.7rem">Post to LoopSquare</button>
      </form>`, (box, close) => {
      box.querySelector('#postForm').addEventListener('submit', async e => {
        e.preventDefault();
        try {
          await api('/posts', { method: 'POST', body: {
            title: box.querySelector('#pTitle').value.trim(), body: box.querySelector('#pBody').value.trim() || null,
            category: box.querySelector('#pCat').value, place_id: placeId ? +placeId : null, lat: loc.lat, lng: loc.lng } });
          close(); toast('Posted!'); state.sort = 'new'; markSort(); loadPosts(); loadSide();
          if (placeId) history.replaceState(null, '', 'community.html');
        } catch (err) { toast(err.message); }
      });
    });
  }

  // ---------- Controls ----------
  const sortBtns = [...document.querySelectorAll('[data-sort]')];
  const markSort = () => sortBtns.forEach(b => b.classList.toggle('ll-chip-on', b.dataset.sort === state.sort));
  sortBtns.forEach(b => b.addEventListener('click', () => { state.sort = b.dataset.sort; markSort(); loadPosts(); }));

  const flairs = [...document.querySelectorAll('[data-flair]')];
  const neutral = flairs[1]?.className;
  flairs.forEach(f => {
    f.className = neutral;
    f.addEventListener('click', () => {
      state.category = f.dataset.flair;
      flairs.forEach(x => x.classList.toggle('ll-chip-on', x === f)); loadPosts();
    });
  });
  flairs[0]?.classList.add('ll-chip-on');

  $('postSearch').addEventListener('input', e => { state.q = e.target.value.trim(); clearTimeout(timer); timer = setTimeout(loadPosts, 300); });
  $('searchHubBtn').addEventListener('click', () => $('postSearch').focus());
  $('newPostBtn').addEventListener('click', newPost);
  $('newPostPrompt').addEventListener('click', newPost);

  $('postsList').addEventListener('click', e => {
    const v = e.target.closest('[data-vote]'); if (v) return vote(v);
    const o = e.target.closest('[data-open]'); if (o) return openPost(o.dataset.open);
    const s = e.target.closest('[data-share]');
    if (s) { navigator.clipboard?.writeText(`${location.origin}${location.pathname}?post=${s.dataset.share}`); toast('Link copied'); }
  });

  markSort(); loadPosts(); loadSide();
  if (qs.get('post')) openPost(qs.get('post'));
  if (qs.get('place')) newPost();
})();
