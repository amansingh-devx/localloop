/* Post page: the full post, votes, and a threaded comment section (votes, replies, collapse). */
(() => {
  const { api, esc, km, ago, icon, toast } = LL;
  const C = Shell.COMMUNITIES;
  const $ = id => document.getElementById(id);
  const id = new URLSearchParams(location.search).get('id');
  const root = $('postRoot');
  let post, commentSort = 'best';
  const where = () => { const l = LL.place.get(); return { lat: l.lat, lng: l.lng, radius: Shell.radius.get() }; };

  Shell.mount({ active: 'feed', search: 'Search LoopSquare', onSearch: null });
  $('createBtn2').addEventListener('click', () => (location.href = `community.html?create=1`));

  const voteBox = (kind, o) => `<div class="rd-pill rd-vote ${o.my_vote === 1 ? 'voted-up' : o.my_vote === -1 ? 'voted-down' : ''}" data-rail="${kind}${o.id}">
      <button class="up ${o.my_vote === 1 ? 'on' : ''}" data-vote="1" data-kind="${kind}" data-id="${o.id}" aria-label="Upvote"><span class="material-symbols-outlined">arrow_upward</span></button>
      <b data-score>${o.score}</b>
      <button class="down ${o.my_vote === -1 ? 'on' : ''}" data-vote="-1" data-kind="${kind}" data-id="${o.id}" aria-label="Downvote"><span class="material-symbols-outlined">arrow_downward</span></button></div>`;

  function commentTree(list, parent = null) {
    const kids = list.filter(c => c.parent_id === parent);
    if (commentSort === 'new') kids.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return kids.map(c => {
      const replies = list.filter(x => x.parent_id === c.id).length;
      return `<div class="rd-comment" data-comment="${c.id}">
        ${Shell.avatar(c.author)}<button class="rd-thread-line" data-collapse="${c.id}" title="Collapse thread"></button>
        <div class="rd-meta"><b>u/${esc(c.author_username)}</b>${c.is_op ? '<span class="rd-op">OP</span>' : ''}<span>•</span><span>${ago(c.created_at)}</span>
          <button class="rd-expand" data-collapse="${c.id}" hidden>[+] ${replies ? `${replies + 1} comments` : 'show'}</button></div>
        <div class="rd-c-body">${esc(c.body)}</div>
        <div class="rd-c-actions">${voteBox('c', c)}
          <button class="rd-pill" data-reply="${c.id}" data-name="${esc(c.author_username)}">${icon('chat_bubble')} Reply</button></div>
        <div class="rd-children">${commentTree(list, c.id)}</div>
      </div>`;
    }).join('');
  }

  function render() {
    const p = post, c = C[p.category] || { name: p.category, icon: 'forum' };
    const img = p.image_url || p.place_image;
    document.title = `${p.title} : l/${c.name}`;
    $('aboutTitle').textContent = `l/${c.name}`;
    Shell.communities().then(list => {
      const info = list.find(x => x.key === p.category); if (!info) return;
      $('aboutText').textContent = info.about;
      $('aboutStats').innerHTML = `<div><b>${info.members}</b><span>members</span></div><div><b>${info.posts_this_week}</b><span>posts this week</span></div><div><b>${km(p.distance_m)}</b><span>from you</span></div>`;
      $('rules').hidden = false;
      $('rules').innerHTML = `<div class="rd-card-body"><div class="rd-side-title">l/${c.name} rules</div><ol class="rd-rules">${info.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ol></div>`;
    }).catch(() => {});
    root.innerHTML = `
      <div class="rd-meta" style="margin-bottom:.5rem">
        <button class="rd-icon" id="backBtn" title="Back"><span class="material-symbols-outlined">arrow_back</span></button>
        <span class="rd-avatar sm"><span class="material-symbols-outlined" style="font-size:14px">${c.icon}</span></span>
        <div><a class="rd-comm-link" href="community.html?c=${p.category}">l/${c.name}</a> <span>• ${ago(p.created_at)} •</span>
          <span class="rd-distance">${km(p.distance_m)} away</span><div>u/${esc(p.author_username)}${p.author_role === 'business' ? ' · 🏪 business' : ''}</div></div>
      </div>
      <h1 class="rd-title">${esc(p.title)}</h1>
      ${p.body ? `<p class="rd-body">${esc(p.body)}</p>` : ''}
      ${img ? `<div class="rd-media"><img src="${esc(img)}" alt="" onerror="this.parentElement.remove()"></div>` : ''}
      ${p.place_id ? `<a class="rd-attach" href="place.html?id=${p.place_id}"><span class="em">📍</span><div><b>${esc(p.place_name)}</b>
        <span>${km(p.distance_m)} from you · details & directions</span></div><span class="material-symbols-outlined go">chevron_right</span></a>` : ''}
      <div class="rd-actions">${voteBox('p', p)}
        <span class="rd-pill"><span class="material-symbols-outlined">chat_bubble</span>${p.comments.length}</span>
        <button class="rd-pill" id="shareBtn"><span class="material-symbols-outlined">ios_share</span>Share</button></div>
      <form class="rd-comment-box" id="commentForm">
        <div class="rd-muted" id="replyingTo" style="padding:0 .5rem" hidden></div>
        <textarea id="commentBody" placeholder="${LL.session.token ? 'Join the conversation' : 'Log in to join the conversation'}" required></textarea>
        <div class="bar"><button type="button" class="rd-pill" id="cancelReply" hidden>Cancel</button>
          <button class="rd-create" style="background:#790D16;color:#fff;height:34px">Comment</button></div>
      </form>
      <div class="rd-sortbar"><span class="rd-muted">Sort by:</span>
        <button class="rd-tab ${commentSort === 'best' ? 'on' : ''}" data-csort="best">Best</button>
        <button class="rd-tab ${commentSort === 'new' ? 'on' : ''}" data-csort="new">New</button></div>
      <div id="comments">${commentTree(p.comments) || '<p class="ll-empty">No comments yet. Start the conversation!</p>'}</div>`;
  }

  async function load() {
    try {
      post = await api(`/posts/${id}`, { params: where() });
      Shell.recent.add(post);
      render();
    } catch (err) { root.innerHTML = `<div class="ll-empty">${esc(err.message)} · <a class="ll-link" href="community.html">Back to the feed</a></div>`; }
  }

  let parentId = null;
  root.addEventListener('click', async e => {
    if (e.target.closest('#backBtn')) return history.length > 1 ? history.back() : (location.href = 'community.html');
    if (e.target.closest('#shareBtn')) { navigator.clipboard?.writeText(location.href); return toast('Link copied'); }
    const cs = e.target.closest('[data-csort]');
    if (cs) { commentSort = cs.dataset.csort; return render(); }
    const col = e.target.closest('[data-collapse]');
    if (col) {
      const box = root.querySelector(`[data-comment="${col.dataset.collapse}"]`);
      box.classList.toggle('collapsed');
      box.querySelector(':scope > .rd-meta .rd-expand').hidden = !box.classList.contains('collapsed');
      return;
    }
    const r = e.target.closest('[data-reply]');
    if (r) {
      if (!LL.requireLogin()) return;
      parentId = +r.dataset.reply;
      $('replyingTo').hidden = false; $('replyingTo').textContent = `Replying to u/${r.dataset.name}`;
      $('cancelReply').hidden = false;
      $('commentBody').focus(); $('commentForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (e.target.closest('#cancelReply')) { parentId = null; $('replyingTo').hidden = true; $('cancelReply').hidden = true; return; }
    const v = e.target.closest('[data-vote]');
    if (v) {
      if (!LL.requireLogin()) return;
      const value = v.classList.contains('on') ? 0 : +v.dataset.vote;
      const url = v.dataset.kind === 'p' ? `/posts/${v.dataset.id}/vote` : `/posts/comments/${v.dataset.id}/vote`;
      try {
        const res = await api(url, { method: 'POST', body: { value } });
        const rail = root.querySelector(`[data-rail="${v.dataset.kind}${v.dataset.id}"]`);
        rail.querySelector('[data-score]').textContent = res.score;
        rail.querySelector('.up').classList.toggle('on', res.my_vote === 1);
        rail.querySelector('.down').classList.toggle('on', res.my_vote === -1);
        rail.classList.toggle('voted-up', res.my_vote === 1);
        rail.classList.toggle('voted-down', res.my_vote === -1);
      } catch (err) { toast(err.message); }
    }
  });
  root.addEventListener('submit', async e => {
    if (e.target.id !== 'commentForm') return;
    e.preventDefault();
    if (!LL.requireLogin()) return;
    try {
      await api(`/posts/${id}/comments`, { method: 'POST', body: { body: $('commentBody').value.trim(), parent_id: parentId } });
      parentId = null; toast('Comment added'); load();
    } catch (err) { toast(err.message); }
  });
  window.addEventListener('ll:refresh', load);

  if (!id) root.innerHTML = '<div class="ll-empty">No post selected. <a class="ll-link" href="community.html">Go to the feed</a></div>';
  else load();
})();
