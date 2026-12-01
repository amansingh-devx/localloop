/* Log in / sign up, and the profile card when already logged in. */
(() => {
  const $ = id => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  const next = qs.get('next');
  let mode = qs.get('mode') === 'signup' || (qs.get('role') === 'business' && !LL.session.token) ? 'signup' : 'login';
  Shell.mount({ active: 'profile' });

  $('interests').innerHTML = Object.entries(LL.CATEGORY).map(([k, c]) =>
    `<label class="rd-chip-btn"><input type="checkbox" value="${k}" hidden> ${c.emoji} ${c.label}</label>`).join('');
  $('interests').addEventListener('change', e => e.target.closest('label').classList.toggle('on', e.target.checked));
  if (qs.get('role') === 'business') document.querySelector('input[value="business"]').checked = true;
  document.querySelectorAll('input[name="role"]').forEach(r => r.addEventListener('change', () => {
    $('interestsBox').hidden = document.querySelector('input[name="role"]:checked').value === 'business';
  }));

  function showProfile() {
    const u = LL.session.user;
    $('profile').hidden = !u; $('authBox').hidden = !!u;
    if (!u) return;
    $('pAvatar').textContent = Shell.initials(u.name);
    $('pName').textContent = u.name; $('pEmail').textContent = u.email;
    $('pRole').textContent = u.role === 'business' ? '🏪 Business owner' : '🧭 Student / resident';
    $('ownerLink').hidden = u.role !== 'business';
    $('pEmail').textContent = `u/${u.username || ''} · ${u.email}`;
    const l = LL.place.get();
    if (u.username) LL.api('/posts', { params: { lat: l.lat, lng: l.lng, radius: 25000, sort: 'new', author: u.username } }).then(d => {
      $('myPosts').hidden = false;
      $('myPostsList').innerHTML = d.posts.map(p => `<a class="rd-attach" href="post.html?id=${p.id}"><span class="em">💬</span>
        <div><b>${LL.esc(p.title)}</b><span>l/${(Shell.COMMUNITIES[p.category] || {}).name || p.category} · ${p.score} points · ${p.comment_count} comments · ${LL.ago(p.created_at)}</span></div></a>`).join('')
        || '<div class="ll-empty">You have not posted yet. <a class="ll-link" href="community.html?create=1">Create your first post</a></div>';
    }).catch(() => {});
    if (qs.get('role') === 'business' && u.role !== 'business') {
      $('pRole').insertAdjacentHTML('afterend', '<p class="rd-muted">The business dashboard needs a business account. Log out and sign up as a business owner.</p>');
    }
  }

  function setMode(m) {
    mode = m;
    $('tabLogin').classList.toggle('on', m === 'login'); $('tabSignup').classList.toggle('on', m === 'signup');
    $('signupOnly').hidden = m !== 'signup';
    $('submitBtn').textContent = m === 'login' ? 'Log in' : 'Create account';
    $('err').textContent = '';
  }
  $('tabLogin').onclick = () => setMode('login');
  $('tabSignup').onclick = () => setMode('signup');

  $('form').addEventListener('submit', async e => {
    e.preventDefault();
    $('err').textContent = ''; $('submitBtn').disabled = true;
    const body = { email: $('email').value.trim(), password: $('password').value };
    try {
      if (mode === 'signup') Object.assign(body, {
        name: $('name').value.trim(), role: document.querySelector('input[name="role"]:checked').value,
        interests: [...document.querySelectorAll('#interests input:checked')].map(i => i.value) });
      const res = await LL.api(mode === 'login' ? '/auth/login' : '/auth/signup', { method: 'POST', body });
      LL.session.save(res);
      LL.toast(`Welcome, ${res.user.name.split(' ')[0]}!`);
      setTimeout(() => (location.href = next || (res.user.role === 'business' ? 'business.html' : 'community.html')), 500);
    } catch (err) { $('err').textContent = err.message; }
    finally { $('submitBtn').disabled = false; }
  });

  $('logoutBtn').onclick = () => { LL.session.clear(); location.reload(); };
  setMode(mode);
  showProfile();
  const u0 = LL.session.user;
  if (LL.session.token) LL.api('/auth/me').then(me => { localStorage.setItem('ll_user', JSON.stringify(me)); if (!u0?.username) showProfile(); }).catch(() => { LL.session.clear(); showProfile(); });
})();
