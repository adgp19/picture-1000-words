/* =====================================================================
   community.js  -  accounts, likes, ratings, comments, profile page,
   and gallery search / sort for "A Picture Is Worth 1000 Words".
   Needs: vendor/supabase.js loaded first, and index.html's own script.
   ===================================================================== */
(function () {
  'use strict';
  if (!window.supabase) { console.warn('Supabase library not loaded; community features are off.'); return; }

  /* ---------------- SETTINGS ---------------- */
  var CONFIG = window.SITE_CONFIG || {
    url: 'https://ecdrkijvbxeqcciinpwm.supabase.co',
    key: 'sb_publishable_bqYKYJcpZZvL5_jHyHbs1Q_c_Oh3so2',   // public (publishable) key: safe in website code
    emailSignIn: false   // set to true only after you have set up custom SMTP in Supabase (see notes)
  };
  var SUPPORT_EMAIL = 'support@pictureonethousandwords.com';

  var sb = window.supabase.createClient(CONFIG.url, CONFIG.key, {
    auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true }
  });

  /* ---------------- helpers ---------------- */
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, props) {
    var e = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.indexOf('on') === 0) e[k] = v;
      else e.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var kids = [].concat(arguments[i]);
      kids.forEach(function (c) { if (c !== null && c !== undefined && c !== false) e.append(c); });
    }
    return e;
  }
  var toastTimer;
  function toast(msg, isErr) {
    var t = $('ctoast');
    if (!t) { t = el('div', { id: 'ctoast', class: 'ctoast', role: 'status' }); document.body.append(t); }
    t.textContent = msg; t.className = 'ctoast show' + (isErr ? ' err' : '');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.className = 'ctoast'; }, 4000);
  }
  function fmtDate(s) { try { return new Date(s).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return ''; } }
  function entryBySlug(slug) { for (var i = 0; i < ENTRIES.length; i++) if (ENTRIES[i].file === slug) return { e: ENTRIES[i], idx: i }; return null; }
  function starsText(n) { return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }

  /* ---------------- state ---------------- */
  var S = { user: null, profile: null, isAdmin: false, stats: {}, likes: new Set(), likedAt: {}, ratings: {}, comments: [], draft: '', slug: null, replyTo: null, replyTop: null, replyDraft: '' };
  var refreshEpoch = 0, busy = {};
  function stat(slug) { return S.stats[slug] || { likes: 0, avg: null, n: 0, comments: 0 }; }

  /* ---------------- data loading ---------------- */
  async function loadStats() {
    var r = await sb.rpc('story_stats');
    if (r.error) { console.warn(r.error); return; }
    S.stats = {};
    (r.data || []).forEach(function (x) {
      S.stats[x.story] = { likes: +x.likes, avg: x.rating_avg === null ? null : +x.rating_avg, n: +x.rating_count, comments: +x.comments };
    });
  }
  async function loadMine(epoch) {
    var likes = new Set(), likedAt = {}, ratings = {};
    if (S.user) {
      var res = await Promise.all([
        sb.from('likes').select('story,created_at').order('created_at', { ascending: false }),
        sb.from('ratings').select('story,stars')
      ]);
      if (res[0].error) console.warn(res[0].error);
      if (res[1].error) console.warn(res[1].error);
      (res[0].data || []).forEach(function (x) { likes.add(x.story); likedAt[x.story] = x.created_at; });
      (res[1].data || []).forEach(function (x) { ratings[x.story] = x.stars; });
    }
    if (epoch !== undefined && epoch !== refreshEpoch) return;   // a newer refresh is running; let it win
    S.likes = likes; S.likedAt = likedAt; S.ratings = ratings;
  }
  async function loadProfile(epoch) {
    var profile = null, admin = false;
    if (S.user) {
      var res = await Promise.all([
        sb.from('profiles').select('display_name').eq('id', S.user.id).maybeSingle(),
        sb.rpc('is_admin')
      ]);
      profile = res[0].data || null;
      admin = res[1].data === true;
    }
    if (epoch !== undefined && epoch !== refreshEpoch) return;
    S.profile = profile; S.isAdmin = admin;
  }
  async function loadComments(slug) {
    var r = await sb.from('comments')
      .select('id,body,created_at,user_id,parent_id,profiles(display_name)')
      .eq('story', slug).order('created_at', { ascending: false }).limit(300);
    if (slug !== S.slug) return;               // reader moved on
    if (r.error) { console.warn(r.error); S.comments = []; } else S.comments = r.data || [];
    renderComments();
  }
  async function refreshAll() {
    var my = ++refreshEpoch;
    await Promise.all([loadStats(), loadProfile(my), loadMine(my)]);
    if (my !== refreshEpoch) return;
    renderAuthBar();
    renderCurrent();
  }

  /* ---------------- styles ---------------- */
  var CSS = [
    ".authbar{position:absolute;top:12px;right:16px;display:flex;gap:8px;align-items:center;font-family:'Special Elite','Courier New',monospace;font-size:.8rem}",
    ".authbar a,.authbar button{color:#f2f2f2;border:1px solid #888;background:none;padding:5px 12px;border-radius:2px;text-decoration:none;font:inherit;letter-spacing:1px;cursor:pointer}",
    ".authbar a:hover,.authbar button:hover:not(:disabled),.authbar a.on{background:#f2f2f2;color:#1c1c1c;border-color:#f2f2f2}",
    "button.linkbtn{background:none;border:0;padding:0;margin:0;color:inherit;text-decoration:underline;letter-spacing:0;font-size:inherit;cursor:pointer}",
        "button.linkbtn:hover:not(:disabled){background:none;color:var(--brass)}",
    ".gtools{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:0 0 18px}",
    ".gtools input,.gtools select{font:inherit;font-size:.9rem;padding:8px 10px;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:2px}",
    ".gtools input{flex:1 1 220px;max-width:340px}",
    ".cstats{margin-top:8px;color:var(--muted);font-size:.8rem}",
    ".chidden{display:none!important}",
    ".cnomatch{grid-column:1/-1;color:var(--muted);text-align:center;font-style:italic}",
    "#reactions{margin-top:36px;border-top:1px dashed var(--line);padding-top:24px}",
    ".rx-actions{display:flex;flex-wrap:wrap;gap:12px 28px;align-items:center}",
    "button.react{padding:8px 16px}",
    "button.react.on{background:var(--accent);color:var(--bg)}",
    ".stars{display:inline-flex;align-items:center}",
    "button.starbtn{background:none;border:0;padding:0 2px;font-size:1.7rem;line-height:1;color:var(--line);letter-spacing:0}",
    "button.starbtn.on{color:var(--accent)}",
    "button.starbtn:hover:not(:disabled){background:none;color:var(--accent)}",
    ".rx-note{color:var(--muted);font-size:.85rem;margin:6px 0 0}",
    "#rx-comments h3{font-family:'Playfair Display',Georgia,serif;font-size:1.4rem;margin:30px 0 12px}",
    ".composer textarea{width:100%;box-sizing:border-box;min-height:90px;font:inherit;background:var(--card);color:var(--ink);border:1px solid var(--line);padding:10px;border-radius:2px}",
    ".composer .crow{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:8px}",
    ".comment{border-top:1px dashed var(--line);padding:14px 0}",
    ".comment .chead{display:flex;gap:6px 12px;flex-wrap:wrap;align-items:baseline;font-size:.85rem;color:var(--muted)}",
    ".comment .cname{font-weight:700;color:var(--ink)}",
    ".comment .cbody{white-space:pre-wrap;margin:6px 0 0;overflow-wrap:anywhere}",
    ".comment.reply{border-top:0;padding:10px 0 4px}",
    ".replies{margin:8px 0 0 10px;padding-left:14px;border-left:2px solid var(--line)}",
    ".replybox{margin:10px 0 4px}",
    ".replybox textarea{min-height:70px}",
    ".cmodal{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100;display:flex;align-items:center;justify-content:center;padding:16px}",
    ".cbox{background:var(--card);color:var(--ink);border:1px solid var(--line);padding:24px;max-width:380px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,.4);max-height:90vh;overflow:auto}",
    ".cbox h3{font-family:'Playfair Display',Georgia,serif;font-size:1.5rem;margin:0 0 8px}",
    ".cbox p{margin:0 0 12px;font-size:.9rem}",
    ".cbox input{width:100%;box-sizing:border-box;font:inherit;padding:8px;margin:6px 0;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:2px}",
    ".cbox button.wide{width:100%;margin-top:6px}",
    ".cbox .cstatus{min-height:1.2em;font-size:.85rem;color:var(--muted);margin-top:8px}",
    ".cbox .cstatus.err{color:#b3261e}",
    ".cbox .csep{text-align:center;color:var(--muted);font-size:.8rem;margin:12px 0 4px}",
    ".cbox .cx{float:right;font-size:1.3rem;line-height:1;padding:0 6px;border:0}",
    ".ctoast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:var(--leather);color:#f2f2f2;padding:10px 18px;z-index:120;border:1px solid #888;opacity:0;pointer-events:none;transition:opacity .2s;font-size:.9rem;max-width:90vw}",
    ".ctoast.show{opacity:1}.ctoast.err{border-color:#e57373}",
    "#profile h2{margin-bottom:6px}",
    "#profile h3{font-family:'Playfair Display',Georgia,serif;font-size:1.4rem;margin:30px 0 10px;padding-bottom:4px;border-bottom:1px dashed var(--line)}",
    ".pf-name{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0}",
    ".pf-name input{flex:1 1 200px;font:inherit;padding:8px;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:2px}",
    ".pf-list{list-style:none;padding:0;margin:0}",
    ".pf-list li{padding:8px 0;border-bottom:1px dashed var(--line)}",
    ".pf-list small{color:var(--muted)}"
  ].join('\n');

  /* ---------------- auth UI ---------------- */
  function renderAuthBar() {
    var bar = $('authbar'); if (!bar) return;
    bar.replaceChildren();
    if (S.user) {
      bar.append(
        el('a', { href: '#profile', id: 'authbar-profile', class: location.hash === '#profile' ? 'on' : '', title: S.profile ? S.profile.display_name : '', text: 'Profile' }),
        el('button', { onclick: signOut, text: 'Sign out' }));
    } else {
      bar.append(el('button', { onclick: function () { openSignIn(); }, text: 'Sign in' }));
    }
  }
  function closeModal() { var m = document.querySelector('.cmodal'); if (m) m.remove(); }
  function modal(contentNodes) {
    closeModal();
    var overlay = el('div', { class: 'cmodal', onclick: function (e) { if (e.target === overlay) closeModal(); } });
    var box = el('div', { class: 'cbox', role: 'dialog', 'aria-modal': 'true' },
      el('button', { class: 'cx', 'aria-label': 'Close', onclick: closeModal, text: '×' }), contentNodes);
    overlay.append(box); document.body.append(overlay);
    var first = box.querySelector('input'); if (first) first.focus();
    return box;
  }
  function openSignIn(message) {
    var status = el('div', { class: 'cstatus', role: 'status' });
    function say(msg, err) { status.textContent = msg; status.className = 'cstatus' + (err ? ' err' : ''); }
    var nodes = [
      el('h3', { text: 'Sign in' }),
      el('p', { text: message || 'Sign in to like and rate stories, comment, and keep a profile.' }),
      el('button', { class: 'wide', onclick: function () { googleSignIn(say); }, text: 'Continue with Google' })
    ];
    if (CONFIG.emailSignIn) {
      var email = el('input', { type: 'email', placeholder: 'Email address', autocomplete: 'email', 'aria-label': 'Email address' });
      var pass = el('input', { type: 'password', placeholder: 'Password (8+ characters)', autocomplete: 'current-password', 'aria-label': 'Password' });
      nodes.push(el('div', { class: 'csep', text: 'or use email' }), email, pass,
        el('button', { class: 'wide', text: 'Sign in with email', onclick: async function () {
          say('Signing in…');
          var r = await sb.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
          if (r.error) say(r.error.message, true); else closeModal();
        } }),
        el('button', { class: 'wide', text: 'Create account', onclick: async function () {
          if (pass.value.length < 8) return say('Please use a password of at least 8 characters.', true);
          say('Creating account…');
          var r = await sb.auth.signUp({ email: email.value.trim(), password: pass.value, options: { emailRedirectTo: location.origin + '/' } });
          if (r.error) return say(r.error.message, true);
          say('Almost done! If this address is new, check your inbox for a confirmation link.');
        } }),
        el('p', { class: 'cstatus' }, el('button', { class: 'linkbtn', text: 'Forgot your password?', onclick: async function () {
          if (!email.value.trim()) return say('Enter your email address first.', true);
          var r = await sb.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: location.origin + '/' });
          if (r.error) say(r.error.message, true); else say('If an account exists for that address, a reset link is on its way.');
        } })));
    }
    nodes.push(status,
      el('p', { class: 'cstatus' }, 'By signing in you agree to the ', el('a', { href: 'terms.html', text: 'Terms' }), ' and ', el('a', { href: 'privacy.html', text: 'Privacy Policy' }), '.'));
    modal(nodes);
  }
  async function googleSignIn(say) {
    try { sessionStorage.setItem('returnHash', location.hash); } catch (e) {}
    var r = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/' } });
    if (r.error) say(r.error.message, true);
  }
  function openNewPassword() {
    var status = el('div', { class: 'cstatus', role: 'status' });
    var pass = el('input', { type: 'password', placeholder: 'New password (8+ characters)', autocomplete: 'new-password', 'aria-label': 'New password' });
    modal([el('h3', { text: 'Choose a new password' }), pass,
      el('button', { class: 'wide', text: 'Save password', onclick: async function () {
        if (pass.value.length < 8) { status.textContent = 'Please use at least 8 characters.'; status.className = 'cstatus err'; return; }
        var r = await sb.auth.updateUser({ password: pass.value });
        if (r.error) { status.textContent = r.error.message; status.className = 'cstatus err'; } else { closeModal(); toast('Password updated.'); }
      } }), status]);
  }
  async function signOut() { await sb.auth.signOut(); }
  function requireSignIn(msg) { if (S.user) return true; openSignIn(msg); return false; }

  /* ---------------- story page: likes, ratings, comments ---------------- */
  function ensureReactions() {
    var box = $('reactions');
    if (!box) {
      box = el('section', { id: 'reactions' }, el('div', { id: 'rx-actions' }), el('div', { id: 'rx-comments' }));
      $('story').after(box);
    }
    return box;
  }
  function openEntry(slug) {
    if (S.slug !== slug) { S.draft = ''; S.comments = []; cancelReply(); }
    S.slug = slug;
    ensureReactions(); renderActions(); renderComments(); loadComments(slug);
  }
  function renderActions() {
    var slug = S.slug, box = $('rx-actions'); if (!slug || !box) return;
    var st = stat(slug), liked = S.likes.has(slug), mine = S.ratings[slug] || 0;
    box.replaceChildren();
    var likeBtn = el('button', { class: 'react' + (liked ? ' on' : ''), 'aria-pressed': String(liked), onclick: function () { toggleLike(slug); },
      text: (liked ? '♥ Liked' : '♡ Like') + ' · ' + st.likes });
    var stars = el('span', { class: 'stars', role: 'group', 'aria-label': 'Your rating' });
    for (var k = 1; k <= 5; k++) (function (k) {
      stars.append(el('button', { class: 'starbtn' + (k <= mine ? ' on' : ''), 'aria-label': 'Rate ' + k + (k === 1 ? ' star' : ' stars'),
        onclick: function () { setRating(slug, k); }, text: '★' }));
    })(k);
    var note = st.n ? st.avg.toFixed(1) + ' average · ' + st.n + (st.n === 1 ? ' rating' : ' ratings') : 'No ratings yet';
    box.append(likeBtn, el('span', null, stars, el('div', { class: 'rx-note', text: (mine ? 'You rated this ' + mine + '. ' : '') + note })));
  }
  async function toggleLike(slug) {
    if (!requireSignIn('Sign in to like stories.')) return;
    var key = 'like:' + slug; if (busy[key]) return; busy[key] = true;
    try {
      var was = S.likes.has(slug);
      var r = was ? await sb.from('likes').delete().eq('story', slug) : await sb.from('likes').insert({ story: slug });
      if (r.error && !(r.error.code === '23505' && !was)) return toast(r.error.message, true);
      if (was) { S.likes.delete(slug); delete S.likedAt[slug]; }
      else { S.likes.add(slug); S.likedAt[slug] = new Date().toISOString(); }
      await loadStats(); renderActions(); applyGallery();
    } finally { busy[key] = false; }
  }
  async function setRating(slug, k) {
    if (!requireSignIn('Sign in to rate stories.')) return;
    var key = 'rate:' + slug; if (busy[key]) return; busy[key] = true;
    try {
      var same = S.ratings[slug] === k, r;
      if (same) r = await sb.from('ratings').delete().eq('story', slug);
      else r = await sb.from('ratings').upsert({ user_id: S.user.id, story: slug, stars: k }, { onConflict: 'user_id,story' });
      if (r.error) return toast(r.error.message, true);
      if (same) delete S.ratings[slug]; else S.ratings[slug] = k;
      await loadStats(); renderActions(); applyGallery();
    } finally { busy[key] = false; }
  }
  function startReply(c, name) {
    if (!requireSignIn('Sign in to reply to comments.')) return;
    S.replyTo = c.id; S.replyTop = c.parent_id || c.id;
    S.replyDraft = c.parent_id ? '@' + name + ' ' : '';
    renderComments();
    var ta = document.querySelector('#rx-comments .replybox textarea');
    if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
  }
  function cancelReply() { S.replyTo = null; S.replyTop = null; S.replyDraft = ''; }
  function replyBox() {
    var ta = el('textarea', { maxlength: '2000', placeholder: 'Write a reply…', 'aria-label': 'Write a reply' });
    ta.value = S.replyDraft;
    ta.oninput = function () { S.replyDraft = ta.value; };
    var post = el('button', { text: 'Post reply', onclick: async function () {
      var body = ta.value.trim(); if (!body) return toast('Write something first.', true);
      post.disabled = true;
      var r = await sb.from('comments').insert({ story: S.slug, body: body, parent_id: S.replyTop });
      post.disabled = false;
      if (r.error) return toast(r.error.message, true);
      cancelReply(); await Promise.all([loadStats(), loadComments(S.slug)]); applyGallery();
    } });
    return el('div', { class: 'composer replybox' }, ta, el('div', { class: 'crow' },
      el('button', { class: 'linkbtn', text: 'Cancel', onclick: function () { cancelReply(); renderComments(); } }), post));
  }
  function commentNode(c, isReply) {
    var name = c.profiles && c.profiles.display_name ? c.profiles.display_name : 'Reader';
    var mineC = S.user && c.user_id === S.user.id, actions = [];
    actions.push(el('button', { class: 'linkbtn', text: 'Reply', onclick: function () { startReply(c, name); } }));
    if (mineC || S.isAdmin) actions.push(el('button', { class: 'linkbtn', text: 'Delete', onclick: async function () {
      var hasKids = S.comments.some(function (x) { return x.parent_id === c.id; });
      if (!confirm(hasKids ? 'Delete this comment and its replies?' : 'Delete this comment?')) return;
      var r = await sb.from('comments').delete().eq('id', c.id);
      if (r.error) return toast(r.error.message, true);
      await Promise.all([loadStats(), loadComments(S.slug)]); applyGallery();
    } }));
    if (S.user && !mineC) actions.push(el('button', { class: 'linkbtn', text: 'Report', onclick: async function () {
      var r = await sb.from('comment_reports').insert({ comment_id: c.id });
      if (r.error) return toast(r.error.code === '23505' ? 'You have already reported this comment.' : r.error.message, true);
      toast('Thanks, we will review it.');
    } }));
    var node = el('div', { class: 'comment' + (isReply ? ' reply' : '') },
      el('div', { class: 'chead' }, el('span', { class: 'cname notranslate', translate: 'no', text: name }), el('span', { text: fmtDate(c.created_at) }), actions),
      el('p', { class: 'cbody', text: c.body }));
    if (S.replyTo === c.id) node.append(replyBox());
    return node;
  }
  function renderComments() {
    var box = $('rx-comments'); if (!box) return;
    box.replaceChildren();
    box.append(el('h3', { text: 'Comments (' + S.comments.length + ')' }));
    if (S.user) {
      var ta = el('textarea', { maxlength: '2000', placeholder: 'Share your thoughts on this story…', 'aria-label': 'Write a comment' });
      ta.value = S.draft;
      var count = el('span', { class: 'rx-note', text: S.draft.length + ' / 2000' });
      ta.oninput = function () { S.draft = ta.value; count.textContent = ta.value.length + ' / 2000'; };
      var post = el('button', { text: 'Post comment', onclick: async function () {
        var body = ta.value.trim(); if (!body) return toast('Write something first.', true);
        post.disabled = true;
        var r = await sb.from('comments').insert({ story: S.slug, body: body });
        post.disabled = false;
        if (r.error) return toast(r.error.message, true);
        S.draft = ''; await Promise.all([loadStats(), loadComments(S.slug)]); applyGallery();
      } });
      box.append(el('div', { class: 'composer' }, ta, el('div', { class: 'crow' }, count, post)));
    } else {
      box.append(el('p', null, el('button', { class: 'linkbtn', text: 'Sign in', onclick: function () { openSignIn('Sign in to comment on stories.'); } }), ' to join the conversation.'));
    }
    // group replies under their main comment (newest main comments first, replies oldest first)
    var present = {}, kids = {}, tops = [];
    S.comments.forEach(function (x) { present[x.id] = true; });
    S.comments.forEach(function (x) {
      if (x.parent_id && present[x.parent_id]) (kids[x.parent_id] = kids[x.parent_id] || []).push(x);
      else tops.push(x);
    });
    tops.forEach(function (t) {
      var node = commentNode(t, false);
      var rs = (kids[t.id] || []).slice().sort(function (a, b) { return String(a.created_at).localeCompare(String(b.created_at)); });
      if (rs.length) node.append(el('div', { class: 'replies' }, rs.map(function (r) { return commentNode(r, true); })));
      box.append(node);
    });
  }

  /* ---------------- profile page ---------------- */
  function ensureProfile() {
    var p = $('profile');
    if (!p) { p = el('section', { id: 'profile', class: 'hidden' }); $('entry').after(p); }
    return p;
  }
  function renderProfile() {
    var p = ensureProfile(); p.replaceChildren();
    if (!S.user) {
      p.append(el('h2', { text: 'Your profile' }), el('p', { text: 'Sign in to see your liked stories and manage your profile.' }),
        el('button', { text: 'Sign in', onclick: function () { openSignIn(); } }));
      return;
    }
    var name = S.profile ? S.profile.display_name : '';
    var input = el('input', { type: 'text', value: name, maxlength: '30', 'aria-label': 'Display name' });
    p.append(el('h2', { text: 'Your profile' }),
      el('p', { class: 'rx-note', text: 'Your display name is the only thing other readers see. Your email, likes and ratings stay private.' }),
      el('div', { class: 'pf-name' }, input, el('button', { text: 'Save name', onclick: async function () {
        var v = input.value.trim();
        if (v.length < 2 || v.length > 30) return toast('Your name should be 2 to 30 characters.', true);
        var r = await sb.from('profiles').update({ display_name: v }).eq('id', S.user.id);
        if (r.error) return toast(r.error.message, true);
        await loadProfile(); renderAuthBar(); toast('Name updated.');
      } })),
      el('p', { class: 'rx-note', text: 'Signed in as ' + (S.user.email || 'your account') + '.' }));

    p.append(el('h3', { text: 'Stories you liked' }));
    var liked = Array.from(S.likes).sort(function (a, b) { return String(S.likedAt[b]).localeCompare(String(S.likedAt[a])); }).map(entryBySlug).filter(Boolean);
    if (!liked.length) p.append(el('p', { text: "You haven't liked any stories yet. Open a story and tap the heart." }));
    else p.append(el('ul', { class: 'pf-list' }, liked.map(function (x) {
      return el('li', null, el('a', { href: '#entry-' + (x.idx + 1), text: x.e.title }), ' ', el('small', { text: 'by ' + x.e.author }));
    })));

    var rated = Object.keys(S.ratings).map(entryBySlug).filter(Boolean);
    if (rated.length) {
      p.append(el('h3', { text: 'Your ratings' }), el('ul', { class: 'pf-list' }, rated.map(function (x) {
        return el('li', null, el('a', { href: '#entry-' + (x.idx + 1), text: x.e.title }), ' ', el('small', { text: starsText(S.ratings[x.e.file]) }));
      })));
    }
    p.append(el('h3', { text: 'Your account' }),
      el('p', null, 'To delete your account and everything attached to it, email ', el('a', { href: 'mailto:' + SUPPORT_EMAIL + '?subject=Delete%20my%20account', text: SUPPORT_EMAIL }), ' from the address on your account.'));
  }

  /* ---------------- gallery: search, sort, stats on cards ---------------- */
  function injectToolbar() {
    if ($('gtools') || !$('count')) return;
    var sort = el('select', { id: 'gsort', 'aria-label': 'Sort stories', onchange: applyGallery });
    [['new', 'Newest first'], ['old', 'Oldest first'], ['rated', 'Highest rated'], ['liked', 'Most liked'], ['title', 'Title A to Z']]
      .forEach(function (o) { sort.append(el('option', { value: o[0], text: o[1] })); });
    $('count').after(el('div', { id: 'gtools', class: 'gtools' },
      el('input', { id: 'gsearch', type: 'search', placeholder: 'Search by title or author', 'aria-label': 'Search stories', oninput: applyGallery }), sort));
  }
  function ratingScore(st) { var m = 3, prior = 3.5; return st.n ? (st.n * st.avg + m * prior) / (st.n + m) : -1; }
  function dateKey(e, idx) { var t = e.date ? Date.parse(e.date) : NaN; return isNaN(t) ? idx * 86400000 : t; }
  var applying = false;
  function applyGallery() {
    var gs = $('gsearch'), so = $('gsort');
    if (!gs || !so) return;
    applying = true;
    var q = gs.value.trim().toLowerCase(), mode = so.value;
    ['fiction', 'nonfiction'].forEach(function (cat) {
      var grid = $('grid-' + cat); if (!grid) return;
      var cards = [].slice.call(grid.querySelectorAll('.card'));
      var old = grid.querySelector('.cnomatch'); if (old) old.remove();
      cards.forEach(function (c) {
        var idx = +c.dataset.idx, e = ENTRIES[idx]; if (!e) return;
        var st = stat(e.file), line = c.querySelector('.cstats');
        if (!line) { line = el('div', { class: 'cstats' }); c.append(line); }
        line.textContent = (st.n ? '★ ' + st.avg.toFixed(1) + ' (' + st.n + ')' : '☆ No ratings yet') + ' · ' + (S.likes.has(e.file) ? '♥' : '♡') + ' ' + st.likes;
        c.dataset.decorated = '1';
        var hay = (e.title + ' ' + e.author).toLowerCase();
        c.classList.toggle('chidden', !!q && hay.indexOf(q) === -1);
      });
      cards.sort(function (a, b) {
        var ia = +a.dataset.idx, ib = +b.dataset.idx, ea = ENTRIES[ia], eb = ENTRIES[ib];
        if (!ea || !eb) return 0;
        var sa = stat(ea.file), sbb = stat(eb.file);
        if (mode === 'old') return dateKey(ea, ia) - dateKey(eb, ib);
        if (mode === 'rated') return (ratingScore(sbb) - ratingScore(sa)) || (sbb.n - sa.n) || (dateKey(eb, ib) - dateKey(ea, ia));
        if (mode === 'liked') return (sbb.likes - sa.likes) || (dateKey(eb, ib) - dateKey(ea, ia));
        if (mode === 'title') return ea.title.localeCompare(eb.title);
        return dateKey(eb, ib) - dateKey(ea, ia);
      });
      cards.forEach(function (c) { grid.append(c); });
      if (q && cards.length && cards.every(function (c) { return c.classList.contains('chidden'); }))
        grid.append(el('p', { class: 'cnomatch', text: 'No stories match your search.' }));
    });
    applying = false;
  }
  function watchGallery() {
    var obs = new MutationObserver(function () {
      if (applying) return;
      if (document.querySelector('#gallery .card:not([data-decorated])')) applyGallery();
    });
    ['grid-fiction', 'grid-nonfiction'].forEach(function (id) { if ($(id)) obs.observe($(id), { childList: true }); });
  }

  /* ---------------- routing hook ---------------- */
  function renderCurrent() { onRoute(); }
  function onRoute() {
    var h = location.hash, m = /^#entry-(\d+)$/.exec(h), prof = h === '#profile';
    var ps = ensureProfile(); ps.classList.toggle('hidden', !prof);
    var pb = $('authbar-profile'); if (pb) pb.classList.toggle('on', prof);
    if (prof) {
      ['home', 'gallery', 'entry'].forEach(function (id) { if ($(id)) $(id).classList.add('hidden'); });
      var nh = $('nav-home'), ng = $('nav-gallery'); if (nh) nh.classList.remove('on'); if (ng) ng.classList.remove('on');
      renderProfile();
    } else if (m && ENTRIES[+m[1] - 1]) {
      openEntry(ENTRIES[+m[1] - 1].file);
    } else if (h === '#gallery') {
      injectToolbar(); applyGallery();
    }
  }

  /* ---------------- start ---------------- */
  if (CONFIG.debug) window.__refreshAll = refreshAll;

  function init() {
    var st = el('style', { id: 'community-css' }); st.textContent = CSS; document.head.append(st);
    var header = document.querySelector('header');
    var bar = el('div', { id: 'authbar', class: 'authbar' });
    var lang = header && header.querySelector('.lang');
    if (lang) lang.after(bar); else if (header) header.append(bar);
    ensureProfile(); injectToolbar(); watchGallery(); renderAuthBar();
    window.addEventListener('hashchange', function () { setTimeout(onRoute, 0); });
    loadStats().then(function () { applyGallery(); renderCurrent(); });
    onRoute();

    sb.auth.onAuthStateChange(function (event, session) {
      setTimeout(async function () {
        if (event === 'PASSWORD_RECOVERY') openNewPassword();
        var uid = session && session.user ? session.user.id : null;
        var changed = uid !== (S.user ? S.user.id : null);
        S.user = session ? session.user : null;
        if (event === 'INITIAL_SESSION' || event === 'SIGNED_OUT' || event === 'USER_UPDATED' || changed) await refreshAll();
        if (event === 'SIGNED_IN' && changed) {
          closeModal();
          try {
            var rh = sessionStorage.getItem('returnHash'); sessionStorage.removeItem('returnHash');
            if (location.search) history.replaceState(null, '', location.pathname + (rh || location.hash));
            else if (rh !== null && rh !== location.hash) location.hash = rh;
          } catch (e) {}
          toast('Signed in.');
        }
        if (event === 'SIGNED_OUT') { toast('Signed out.'); if (location.hash === '#profile') location.hash = ''; }
      }, 0);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();