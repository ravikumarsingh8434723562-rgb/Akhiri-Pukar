window.AKHIRI_CONFIG = {
  supabaseUrl: 'https://aazlsduaxmyqwddhgkgt.supabase.co',
  supabaseAnonKey: 'sb_publishable_8nfzHamXEcXQXNj0Nxic8Q_7gAjkpt_',
  siteUrl: 'https://ravikumarsingh8434723562-rgb.github.io/Akhiri-Pukar/'
};

const supabaseClient = (window.supabase && window.AKHIRI_CONFIG.supabaseUrl && window.AKHIRI_CONFIG.supabaseAnonKey)
  ? window.supabase.createClient(window.AKHIRI_CONFIG.supabaseUrl, window.AKHIRI_CONFIG.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    })
  : null;

const state = {
  tab: 'trend',
  pMode: 'uploads',
  activeCommentId: null,
  activeCreatorId: null,
  activePostId: null,
  pendingAuthAction: null,
  openProfileAfterAuth: false,
  mediaUrl: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=720&q=80',
  mediaType: 'image',
  camStream: null,
  locationLocked: false,
  auth: JSON.parse(localStorage.getItem('ap_auth_v6')) || { loggedIn: false, provider: 'guest', email: '' },
  user: JSON.parse(localStorage.getItem('ap_u_v6')) || {
    id: 'ravi.si_ngh__',
    name: 'Ravi Raushan',
    age: 22,
    city: 'Patna',
    state: 'Bihar',
    note: 'Ask friends anything...',
    bio: 'Dev | Coder | Coffee Lover !\nTurning every single obstacle into a story that you will read about tomorrow.',
    avatar: '',
    followers: 0,
    following: 0
  },
  creators: JSON.parse(localStorage.getItem('ap_c_v6')) || {
    USERS231: { id: 'USERS231', name: 'Civic Reporter 231', city: 'Patna', state: 'Bihar', followers: 18, following: 6, flags: 0 }
  },
  followingIds: JSON.parse(localStorage.getItem('ap_f_v6')) || [],
  votes: JSON.parse(localStorage.getItem('ap_v_v6')) || {},
  saved: JSON.parse(localStorage.getItem('ap_s_v6')) || [],
  flaggedReports: JSON.parse(localStorage.getItem('ap_fl_v6')) || [],
  notifications: JSON.parse(localStorage.getItem('ap_n_v6')) || [],
  reports: JSON.parse(localStorage.getItem('ap_r_v6')) || [{
    id: 'r1', userId: 'USERS231', area: 'Khagaul Rd', city: 'Patna', state: 'Bihar',
    cat: 'Cleanliness', desc: 'Main road ke paas kachra jama hai.',
    mediaUrl: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=720&q=80',
    mediaType: 'image', likes: 12, dislikes: 1, flags: 0, resolved: false,
    comments: [{ user: 'patna_boy', text: 'Sahi report hai.' }]
  }]
};

const save = () => {
  localStorage.setItem('ap_auth_v6', JSON.stringify(state.auth));
  localStorage.setItem('ap_u_v6', JSON.stringify(state.user));
  localStorage.setItem('ap_c_v6', JSON.stringify(state.creators));
  localStorage.setItem('ap_f_v6', JSON.stringify(state.followingIds));
  localStorage.setItem('ap_v_v6', JSON.stringify(state.votes));
  localStorage.setItem('ap_s_v6', JSON.stringify(state.saved));
  localStorage.setItem('ap_fl_v6', JSON.stringify(state.flaggedReports));
  localStorage.setItem('ap_n_v6', JSON.stringify(state.notifications));
  localStorage.setItem('ap_r_v6', JSON.stringify(state.reports));
};

const feedEl = document.getElementById('feed');
const tabTrend = document.getElementById('tabTrend');
const tabCity = document.getElementById('tabCity');
const tabResolved = document.getElementById('tabResolved');
const authPage = document.getElementById('authPage');
const uploadPage = document.getElementById('uploadPage');
const profilePage = document.getElementById('profilePage');
const creatorPage = document.getElementById('creatorPage');
const postModal = document.getElementById('postModal');
const notifModal = document.getElementById('notifModal');
const editModal = document.getElementById('editModal');
const commentModal = document.getElementById('commentModal');
const liveCamBox = document.getElementById('liveCamBox');
const liveVideo = document.getElementById('liveVideo');
const mediaPreviewBox = document.getElementById('mediaPreviewBox');
const fileStatus = document.getElementById('fileStatus');
const areaInput = document.getElementById('areaInput');
const cityInput = document.getElementById('cityInput');
const stateInput = document.getElementById('stateInput');
const catInput = document.getElementById('catInput');
const dupWarning = document.getElementById('dupWarning');

let videoObserver = null;

function getAuthRedirectUrl() {
  return window.AKHIRI_CONFIG.siteUrl || `${location.origin}${location.pathname}`;
}

function requireAuth(onAuthorized, openProfileAfter = false) {
  if (state.auth && state.auth.loggedIn) {
    return onAuthorized();
  }
  state.pendingAuthAction = onAuthorized;
  state.openProfileAfterAuth = openProfileAfter;
  authPage.classList.remove('hidden');
}

function completeLoginSuccess(email, provider = 'email') {
  state.auth = { loggedIn: true, provider, email };
  save();
  authPage.classList.add('hidden');
  renderTopBar();

  const shouldOpenProfile = state.openProfileAfterAuth;
  const pending = state.pendingAuthAction;
  state.pendingAuthAction = null;
  state.openProfileAfterAuth = false;

  if (shouldOpenProfile) {
    renderProfile();
    profilePage.classList.remove('hidden');
  }
  if (typeof pending === 'function') {
    pending();
  }
}

function applySupabaseSession(session) {
  if (session?.user) {
    const email = session.user.email || '';
    const provider = session.user.app_metadata?.provider || 'email';
    const wasLoggedIn = state.auth.loggedIn;
    state.auth = { loggedIn: true, provider, email };
    save();
    renderTopBar();
    if (!wasLoggedIn && !authPage.classList.contains('hidden')) {
      completeLoginSuccess(email, provider);
    } else if (!profilePage.classList.contains('hidden')) {
      renderProfile();
    }
  } else if (state.auth.provider === 'google' || state.auth.provider === 'email') {
    state.auth = { loggedIn: false, provider: 'guest', email: '' };
    save();
    renderTopBar();
    if (!profilePage.classList.contains('hidden')) renderProfile();
  }
}

async function initSupabaseAuth() {
  if (!supabaseClient) return;
  const { data } = await supabaseClient.auth.getSession();
  applySupabaseSession(data.session);
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    applySupabaseSession(session);
  });
}

function getStatusInfo(r) {
  if (r.resolved) return { label: 'Resolved', cls: 'resolved' };
  if ((r.flags || 0) >= 5) return { label: 'Under Review', cls: 'review' };
  if (r.likes >= 10 && (r.flags || 0) === 0 && r.likes > r.dislikes * 3) {
    return { label: 'Verified', cls: 'verified' };
  }
  return { label: 'Submitted', cls: '' };
}

function computeTrustScore(userId) {
  const userReports = state.reports.filter(r => r.userId === userId);
  const likes = userReports.reduce((acc, r) => acc + r.likes, 0);
  const dislikes = userReports.reduce((acc, r) => acc + r.dislikes, 0);
  const flags = userReports.reduce((acc, r) => acc + (r.flags || 0), 0);
  const resolvedBonus = userReports.filter(r => r.resolved).length * 5;
  const authBonus = (userId === state.user.id && state.auth.loggedIn) ? 5 : 0;
  return Math.max(0, Math.min(100, 70 + authBonus + userReports.length * 4 + likes * 2 + resolvedBonus - dislikes * 3 - flags * 8));
}

function isVerifiedReporter(userId) {
  const posts = state.reports.filter(r => r.userId === userId);
  const flags = posts.reduce((acc, r) => acc + (r.flags || 0), 0);
  return posts.length >= 2 && flags === 0 && computeTrustScore(userId) >= 85;
}

function setupVideoAutoplay() {
  if (videoObserver) videoObserver.disconnect();
  const videos = feedEl.querySelectorAll('video');
  if (!videos.length || !('IntersectionObserver' in window)) return;
  videoObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const v = entry.target;
      if (entry.isIntersecting && entry.intersectionRatio >= 0.65) v.play().catch(() => {});
      else v.pause();
    });
  }, { threshold: [0.65] });
  videos.forEach(v => videoObserver.observe(v));
}

function ensureCreator(uid, fallbackCity = 'Patna', fallbackState = 'Bihar') {
  if (!state.creators[uid]) {
    state.creators[uid] = { id: uid, name: uid, city: fallbackCity, state: fallbackState, followers: 0, following: 0, flags: 0 };
  }
  return state.creators[uid];
}

function renderNotifBadge() {
  const unread = state.notifications.filter(n => !n.read).length;
  const badge = document.getElementById('notifBadge');
  if (unread > 0) {
    badge.textContent = unread > 9 ? '9+' : String(unread);
    badge.classList.remove('hidden');
  } else badge.classList.add('hidden');
}

function renderTopBar() {
  const btn = document.getElementById('openProfile');
  btn.innerHTML = state.user.avatar ? `<img src="${state.user.avatar}" alt="avatar" />` : (state.user.name[0] || 'U').toUpperCase();
  tabCity.textContent = (state.user.city || 'PATNA').toUpperCase();
  renderNotifBadge();
}

function renderFeed() {
  renderTopBar();
  let items = state.reports;
  if (state.tab === 'city') items = items.filter(r => r.city.toLowerCase() === state.user.city.toLowerCase());
  if (state.tab === 'resolved') items = items.filter(r => !!r.resolved);

  if (!items.length) {
    feedEl.innerHTML = `<div class="reel" style="display:grid;place-items:center;padding:24px;text-align:center;">Is filter mein koi report nahi hai.</div>`;
    return;
  }

  feedEl.innerHTML = items.map(r => {
    const v = state.votes[r.id];
    const isSaved = state.saved.includes(r.id);
    const isFlagged = state.flaggedReports.includes(r.id);
    const isOwn = r.userId === state.user.id;
    const isFollowing = state.followingIds.includes(r.userId);
    const st = getStatusInfo(r);
    const reporterVerified = isVerifiedReporter(r.userId);
    const media = r.mediaType === 'video'
      ? `<video src="${r.mediaUrl}" loop muted playsinline></video>`
      : `<img src="${r.mediaUrl}" alt="report" />`;

    return `
      <section class="reel">
        ${media}
        <div class="status-chip ${st.cls}">${st.label}</div>
        <div class="overlay">
          <div class="user-row">
            <div class="creator-trigger" onclick="openUserProfile('${r.userId}', '${r.city}', '${r.state}')">
              <div class="dot">${r.userId[0].toUpperCase()}</div>
              <div>
                <div class="uid">${r.userId} ${reporterVerified ? '<span class="badge-earned">Verified</span>' : ''}</div>
                <div class="loc">${r.area} • ${r.city}, ${r.state}</div>
              </div>
            </div>
            ${!isOwn ? `<button class="follow-btn ${isFollowing ? 'active' : ''}" onclick="toggleFollow('${r.userId}')">${isFollowing ? 'Following' : 'Follow'}</button>` : ''}
          </div>
          <div class="desc"><strong>${r.cat}:</strong> ${r.desc}</div>
        </div>
        <div class="rail">
          <button class="rail-btn ${v === 'like' ? 'locked' : ''}" onclick="castVote('${r.id}','like')">👍<span>${r.likes}</span></button>
          <button class="rail-btn ${v === 'dislike' ? 'locked' : ''}" onclick="castVote('${r.id}','dislike')">👎<span>${r.dislikes}</span></button>
          <button class="rail-btn" onclick="openComments('${r.id}')">💬<span>${r.comments.length}</span></button>
          <button class="rail-btn ${isFlagged ? 'flagged' : ''}" onclick="flagFalseInfo('${r.id}')" title="False Info">⚠<span>${r.flags || 0}</span></button>
          <button class="rail-btn" onclick="shareReport('${r.id}')">➤<span>Share</span></button>
          <button class="rail-btn ${isSaved ? 'locked' : ''}" onclick="toggleSave('${r.id}')">🔖<span>${isSaved ? 'Saved' : 'Save'}</span></button>
        </div>
      </section>`;
  }).join('');
  setupVideoAutoplay();
}

function renderProfile() {
  const u = state.user;
  const uploads = state.reports.filter(r => r.userId === u.id);
  const savedList = state.reports.filter(r => state.saved.includes(r.id));
  const score = computeTrustScore(u.id);
  const verified = isVerifiedReporter(u.id);

  document.getElementById('pHandle').textContent = u.id;
  document.getElementById('pName').textContent = u.name;
  document.getElementById('pNote').textContent = u.note || 'Ask friends anything...';
  document.getElementById('pBio').textContent = u.bio || '';
  document.getElementById('pPosts').textContent = uploads.length;
  document.getElementById('pFollowers').textContent = u.followers;
  document.getElementById('pFollowing').textContent = state.followingIds.length;
  document.getElementById('pillAge').textContent = `Age: ${u.age}`;
  document.getElementById('pillLoc').textContent = `${u.city}, ${u.state}`;
  const vPill = document.getElementById('pillVerified');
  vPill.textContent = verified ? 'Verified Reporter' : 'Unverified';
  vPill.classList.toggle('verified', verified);
  document.getElementById('pillAuth').textContent = state.auth.loggedIn ? `Gmail: ${state.auth.email}` : 'Guest';
  document.getElementById('trustScore').textContent = `${score} / 100`;
  document.getElementById('trustFill').style.width = `${score}%`;
  document.getElementById('trustDesc').textContent = verified ? 'Earned Verified Reporter (85+ trust, 0 flags)' : 'Need 2+ reports, 0 flags & 85+ trust for Verified';

  const av = document.getElementById('pAvatar');
  av.innerHTML = u.avatar ? `<img src="${u.avatar}" alt="avatar" />` : (u.name[0] || 'R').toUpperCase();

  const gridItems = state.pMode === 'uploads' ? uploads : savedList;
  document.getElementById('pGrid').innerHTML = gridItems.length
    ? gridItems.map(r => r.mediaType === 'video'
        ? `<video src="${r.mediaUrl}" muted onclick="openPostModal('${r.id}')"></video>`
        : `<img src="${r.mediaUrl}" alt="post" onclick="openPostModal('${r.id}')" />`).join('')
    : `<div style="grid-column:span 3;text-align:center;color:#94a3b8;padding:24px;">${state.pMode === 'uploads' ? 'Koi upload nahi hai' : 'Koi saved item nahi hai'}</div>`;
  renderNotifBadge();
}

document.getElementById('shareProfileBtn').onclick = async () => {
  const u = state.user;
  const shareUrl = `${getAuthRedirectUrl()}#profile-${encodeURIComponent(u.id)}`;
  const shareData = {
    title: `${u.name} (@${u.id}) — Akhiri Pukar`,
    text: `${u.name} (@${u.id}) ka Civic Trust profile dekho.`,
    url: shareUrl
  };
  if (navigator.share) {
    try { await navigator.share(shareData); } catch {}
  } else {
    navigator.clipboard?.writeText(shareUrl);
    alert('Profile link copied');
  }
};

document.getElementById('modalLogoutBtn').onclick = async () => {
  if (!state.auth.loggedIn) {
    editModal.classList.add('hidden');
    profilePage.classList.add('hidden');
    authPage.classList.remove('hidden');
    return;
  }
  if (supabaseClient && state.auth.provider !== 'guest') {
    await supabaseClient.auth.signOut().catch(() => {});
  }
  state.auth = { loggedIn: false, provider: 'guest', email: '' };
  state.pendingAuthAction = null;
  state.openProfileAfterAuth = false;
  save();
  editModal.classList.add('hidden');
  profilePage.classList.add('hidden');
  renderTopBar();
  authPage.classList.remove('hidden');
};

document.getElementById('closeAuth').onclick = () => {
  state.pendingAuthAction = null;
  state.openProfileAfterAuth = false;
  authPage.classList.add('hidden');
};
document.getElementById('guestContinueBtn').onclick = () => {
  state.pendingAuthAction = null;
  state.openProfileAfterAuth = false;
  authPage.classList.add('hidden');
};

document.getElementById('googleLoginBtn').onclick = async () => {
  if (!supabaseClient) {
    return alert('Supabase auth configured nahi hai. app.js mein supabaseUrl aur supabaseAnonKey daalo.');
  }
  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: getAuthRedirectUrl() }
  });
  if (error) alert(error.message);
};

async function submitEmailAuth(mode) {
  const emailEl = document.getElementById('authEmail');
  const passEl = document.getElementById('authPass');
  if (!emailEl.reportValidity() || !passEl.reportValidity()) return;

  const email = emailEl.value.trim().toLowerCase();
  const password = passEl.value;

  if (!supabaseClient) {
    return alert('Supabase auth configured nahi hai. app.js mein supabaseUrl aur supabaseAnonKey daalo.');
  }

  if (mode === 'signup') {
    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: getAuthRedirectUrl() }
    });
    if (error) return alert(`Sign up failed: ${error.message}`);

    if (data.session?.user) {
      completeLoginSuccess(
        data.session.user.email || email,
        data.session.user.app_metadata?.provider || 'email'
      );
    } else {
      authPage.classList.add('hidden');
      alert('Verification email check karo (agar Supabase mein confirm email on hai).');
    }
    return;
  }

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) {
    return alert(`Login failed: ${error.message}`);
  }

  if (data.session?.user) {
    completeLoginSuccess(
      data.session.user.email || email,
      data.session.user.app_metadata?.provider || 'email'
    );
  }
}

document.getElementById('emailAuthForm').onsubmit = async e => {
  e.preventDefault();
  await submitEmailAuth('login');
};

document.getElementById('emailSignupBtn').onclick = async () => {
  await submitEmailAuth('signup');
};

window.openPostModal = id => {
  const r = state.reports.find(x => x.id === id);
  if (!r) return;
  state.activePostId = id;
  document.getElementById('postModalTitle').textContent = `${r.cat} • ${getStatusInfo(r).label}`;
  document.getElementById('postModalMedia').innerHTML = r.mediaType === 'video'
    ? `<video src="${r.mediaUrl}" controls playsinline></video>`
    : `<img src="${r.mediaUrl}" alt="report" />`;
  document.getElementById('postModalMeta').textContent = `@${r.userId} • ${r.area}, ${r.city}`;
  document.getElementById('postModalDesc').textContent = r.desc;

  const isOwn = r.userId === state.user.id;
  const resBtn = document.getElementById('toggleResolveBtn');
  const delBtn = document.getElementById('deletePostBtn');
  resBtn.classList.toggle('hidden', !isOwn);
  delBtn.classList.toggle('hidden', !isOwn);
  resBtn.textContent = r.resolved ? 'Reopen Report' : 'Mark as Resolved';
  postModal.classList.remove('hidden');
};
document.getElementById('closePostModal').onclick = () => postModal.classList.add('hidden');
document.getElementById('toggleResolveBtn').onclick = () => {
  const r = state.reports.find(x => x.id === state.activePostId);
  if (!r || r.userId !== state.user.id) return;
  r.resolved = !r.resolved;
  save(); renderFeed(); renderProfile(); openPostModal(r.id);
};
document.getElementById('deletePostBtn').onclick = () => {
  state.reports = state.reports.filter(x => !(x.id === state.activePostId && x.userId === state.user.id));
  state.saved = state.saved.filter(x => x !== state.activePostId);
  save(); postModal.classList.add('hidden'); renderFeed(); renderProfile();
};

function checkDuplicateNearby() {
  const area = areaInput.value.trim().toLowerCase();
  const cat = catInput.value.toLowerCase();
  if (!state.locationLocked || !area) return dupWarning.classList.add('hidden');
  const match = state.reports.find(r => !r.resolved && r.area.toLowerCase() === area && r.cat.toLowerCase() === cat);
  if (match) {
    dupWarning.textContent = `Heads-up: ${areaInput.value} mein ${catInput.value} ki pehle se report maujood hai.`;
    dupWarning.classList.remove('hidden');
  } else dupWarning.classList.add('hidden');
}
catInput.onchange = checkDuplicateNearby;

function renderCreatorProfile(uid) {
  const c = ensureCreator(uid);
  const posts = state.reports.filter(r => r.userId === uid);
  const isFollowing = state.followingIds.includes(uid);
  const score = computeTrustScore(uid);
  const verified = isVerifiedReporter(uid);

  document.getElementById('cHandle').textContent = c.id;
  document.getElementById('cName').textContent = c.name;
  document.getElementById('cAvatar').textContent = c.id[0].toUpperCase();
  document.getElementById('cPosts').textContent = posts.length;
  document.getElementById('cFollowers').textContent = c.followers;
  document.getElementById('cFollowing').textContent = c.following;
  document.getElementById('cLoc').textContent = `${c.city}, ${c.state}`;
  const cVer = document.getElementById('cVerified');
  cVer.textContent = verified ? 'Verified Reporter' : 'Unverified';
  cVer.classList.toggle('verified', verified);
  document.getElementById('cTrustScore').textContent = `${score} / 100`;
  document.getElementById('cTrustFill').style.width = `${score}%`;
  document.getElementById('cFlagsInfo').textContent = `False info flags: ${c.flags || 0}`;

  const fBtn = document.getElementById('creatorFollowBtn');
  fBtn.textContent = isFollowing ? 'Following' : 'Follow';
  fBtn.classList.toggle('active', isFollowing);

  document.getElementById('cGrid').innerHTML = posts.length
    ? posts.map(r => r.mediaType === 'video' ? `<video src="${r.mediaUrl}" muted onclick="openPostModal('${r.id}')"></video>` : `<img src="${r.mediaUrl}" alt="post" onclick="openPostModal('${r.id}')" />`).join('')
    : '<div style="grid-column:span 3;text-align:center;color:#94a3b8;padding:24px;">Koi report nahi hai</div>';
}

window.openUserProfile = (uid, city = 'Patna', stateName = 'Bihar') => {
  if (uid === state.user.id) {
    requireAuth(() => { renderProfile(); profilePage.classList.remove('hidden'); }, true);
    return;
  }
  state.activeCreatorId = uid;
  ensureCreator(uid, city, stateName);
  renderCreatorProfile(uid);
  creatorPage.classList.remove('hidden');
};

window.toggleFollow = (uid) => {
  requireAuth(() => {
    if (uid === state.user.id) return;
    const c = ensureCreator(uid);
    if (state.followingIds.includes(uid)) {
      state.followingIds = state.followingIds.filter(x => x !== uid);
      c.followers = Math.max(0, (c.followers || 0) - 1);
    } else {
      state.followingIds.push(uid);
      c.followers = (c.followers || 0) + 1;
    }
    state.user.following = state.followingIds.length;
    save(); renderFeed(); renderProfile();
    if (state.activeCreatorId === uid) renderCreatorProfile(uid);
  });
};

window.flagFalseInfo = (reportId) => {
  const r = state.reports.find(x => x.id === reportId);
  if (!r) return;
  if (state.flaggedReports.includes(reportId)) return alert('Is report par false info flag pehle hi lag chuka hai.');
  const reason = prompt('False info ka reason likho (optional):', 'Unverified / misleading report') || 'False info reported';
  state.flaggedReports.push(reportId);
  r.flags = (r.flags || 0) + 1;
  const c = ensureCreator(r.userId, r.city, r.state);
  c.flags = (c.flags || 0) + 1;
  state.notifications.unshift({
    id: 'n' + Date.now(), reportId, userId: r.userId, area: `${r.area}, ${r.city}`,
    reason, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), read: false
  });
  save(); renderFeed(); renderProfile();
  if (state.activeCreatorId === r.userId) renderCreatorProfile(r.userId);
  alert('False info alert notification bar mein add ho gaya.');
};

function detectAreaOnly() {
  state.locationLocked = false;
  dupWarning.classList.add('hidden');
  areaInput.value = 'Detecting area...';
  cityInput.value = state.user.city || 'Patna';
  stateInput.value = state.user.state || 'Bihar';
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(async pos => {
    try {
      const { latitude, longitude } = pos.coords;
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&zoom=16&addressdetails=1&format=json`);
      const d = await res.json();
      const a = d.address || {};
      areaInput.value = a.suburb || a.neighbourhood || a.quarter || a.residential || a.town || a.village || 'Local Area';
      cityInput.value = a.city || a.county || a.state_district || state.user.city || 'Patna';
      stateInput.value = a.state || state.user.state || 'Bihar';
      state.locationLocked = true;
      checkDuplicateNearby();
    } catch { areaInput.value = 'Area verification failed'; }
  }, () => { areaInput.value = 'Allow GPS to verify area'; }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
}

function stopCamera() {
  if (state.camStream) { state.camStream.getTracks().forEach(t => t.stop()); state.camStream = null; }
  liveCamBox.classList.add('hidden');
}

function setPreview(url, type, label) {
  state.mediaUrl = url; state.mediaType = type; fileStatus.textContent = label;
  mediaPreviewBox.classList.remove('hidden');
  mediaPreviewBox.innerHTML = type === 'video' ? `<video src="${url}" controls muted playsinline></video>` : `<img src="${url}" alt="preview" />`;
}

window.castVote = (id, type) => {
  requireAuth(() => {
    if (state.votes[id]) return alert('Vote lock ho chuka hai.');
    const r = state.reports.find(x => x.id === id);
    if (!r) return;
    state.votes[id] = type;
    type === 'like' ? r.likes++ : r.dislikes++;
    save(); renderFeed(); renderProfile();
  });
};
window.toggleSave = (id) => {
  requireAuth(() => {
    state.saved = state.saved.includes(id) ? state.saved.filter(x => x !== id) : [...state.saved, id];
    save(); renderFeed(); renderProfile();
  });
};
window.shareReport = async (id) => {
  const url = `${getAuthRedirectUrl()}#${id}`;
  if (navigator.share) await navigator.share({ title: 'Akhiri Pukar', url });
  else { navigator.clipboard?.writeText(url); alert('Link copied'); }
};

const setFeedTab = name => {
  state.tab = name;
  tabTrend.classList.toggle('active', name === 'trend');
  tabCity.classList.toggle('active', name === 'city');
  tabResolved.classList.toggle('active', name === 'resolved');
  renderFeed();
};
tabTrend.onclick = () => setFeedTab('trend');
tabCity.onclick = () => setFeedTab('city');
tabResolved.onclick = () => setFeedTab('resolved');

const openUploadView = () => {
  requireAuth(() => { uploadPage.classList.remove('hidden'); detectAreaOnly(); });
};
document.getElementById('openUpload').onclick = openUploadView;
document.getElementById('openUploadFromProfile').onclick = openUploadView;
document.getElementById('closeUpload').onclick = () => { stopCamera(); uploadPage.classList.add('hidden'); };

document.getElementById('openProfile').onclick = () => {
  requireAuth(() => { renderProfile(); profilePage.classList.remove('hidden'); }, true);
};
document.getElementById('closeProfile').onclick = () => profilePage.classList.add('hidden');
document.getElementById('closeCreator').onclick = () => { creatorPage.classList.add('hidden'); state.activeCreatorId = null; };

document.getElementById('creatorFollowBtn').onclick = () => { if (state.activeCreatorId) toggleFollow(state.activeCreatorId); };
document.getElementById('creatorFlagBtn').onclick = () => {
  const latest = state.reports.find(r => r.userId === state.activeCreatorId);
  if (latest) flagFalseInfo(latest.id);
};

function renderNotifs() {
  const el = document.getElementById('notifList');
  el.innerHTML = state.notifications.length
    ? state.notifications.map(n => `<div class="notif-item ${n.read ? 'read' : ''}"><strong>False Info Flag:</strong> @${n.userId} (${n.area})<div style="margin-top:4px;">${n.reason}</div><div class="notif-meta">${n.time} • ${n.read ? 'Read' : 'Unread'}</div></div>`).join('')
    : '<div class="notif-item read">Koi false-info alert nahi hai.</div>';
}
document.getElementById('openNotifBtn').onclick = () => { renderNotifs(); notifModal.classList.remove('hidden'); };
document.getElementById('closeNotif').onclick = () => notifModal.classList.add('hidden');
document.getElementById('markAllReadBtn').onclick = () => { state.notifications.forEach(n => { n.read = true; }); save(); renderNotifs(); renderNotifBadge(); };

const tabUploadsGrid = document.getElementById('tabUploadsGrid');
const tabSavedGrid = document.getElementById('tabSavedGrid');
tabUploadsGrid.onclick = () => { state.pMode = 'uploads'; tabUploadsGrid.classList.add('active'); tabSavedGrid.classList.remove('active'); renderProfile(); };
tabSavedGrid.onclick = () => { state.pMode = 'saved'; tabSavedGrid.classList.add('active'); tabUploadsGrid.classList.remove('active'); renderProfile(); };

const openEditModal = () => {
  const u = state.user;
  eHandle.value = u.id; eName.value = u.name; eAge.value = u.age; eCity.value = u.city; eState.value = u.state; eNote.value = u.note || ''; eBio.value = u.bio || '';
  const logoutBtn = document.getElementById('modalLogoutBtn');
  if (logoutBtn) logoutBtn.textContent = state.auth.loggedIn ? 'Logout' : 'Gmail Login';
  editModal.classList.remove('hidden');
};
document.getElementById('openEditProfile').onclick = openEditModal;
document.getElementById('openEditFromTop').onclick = openEditModal;
document.getElementById('closeEdit').onclick = () => editModal.classList.add('hidden');
document.getElementById('editForm').onsubmit = e => {
  e.preventDefault();
  state.user = { ...state.user, id: eHandle.value.trim(), name: eName.value.trim(), age: Number(eAge.value), city: eCity.value.trim(), state: eState.value.trim(), note: eNote.value.trim(), bio: eBio.value.trim() };
  save(); editModal.classList.add('hidden'); renderProfile(); renderFeed();
};

document.getElementById('quickAvatarBtn').onclick = () => document.getElementById('avatarFileInput').click();
document.getElementById('avatarFileInput').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const reader = new FileReader();
  reader.onload = ev => { state.user.avatar = ev.target.result; save(); renderProfile(); renderFeed(); };
  reader.readAsDataURL(f);
};

document.getElementById('fileInput').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  stopCamera();
  const type = f.type.startsWith('video') ? 'video' : 'image';
  const reader = new FileReader();
  reader.onload = ev => setPreview(ev.target.result, type, f.name);
  reader.readAsDataURL(f);
};

document.getElementById('liveCaptureBtn').onclick = async () => {
  if (!navigator.mediaDevices?.getUserMedia) return alert('Live camera supported nahi hai.');
  try {
    stopCamera();
    state.camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    liveVideo.srcObject = state.camStream;
    liveCamBox.classList.remove('hidden');
  } catch { alert('Camera permission allow karein (HTTPS / localhost par kaam karta hai).'); }
};

document.getElementById('snapPhotoBtn').onclick = () => {
  const canvas = document.createElement('canvas');
  canvas.width = liveVideo.videoWidth || 720; canvas.height = liveVideo.videoHeight || 1280;
  canvas.getContext('2d').drawImage(liveVideo, 0, 0, canvas.width, canvas.height);
  stopCamera(); setPreview(canvas.toDataURL('image/jpeg', 0.85), 'image', 'Live captured photo');
};
document.getElementById('stopCamBtn').onclick = stopCamera;

document.getElementById('uploadForm').onsubmit = e => {
  e.preventDefault();
  if (!state.locationLocked || !areaInput.value.trim() || !cityInput.value.trim()) return alert('Pehle GPS area detect hone do.');
  stopCamera();
  state.reports.unshift({
    id: 'r' + Date.now(), userId: state.user.id, area: areaInput.value.trim(), city: cityInput.value.trim(),
    state: stateInput.value.trim(), cat: catInput.value, desc: descInput.value.trim(),
    mediaUrl: state.mediaUrl, mediaType: state.mediaType, likes: 0, dislikes: 0, flags: 0, resolved: false, comments: []
  });
  save(); uploadPage.classList.add('hidden'); e.target.reset();
  fileStatus.textContent = 'No file chosen'; mediaPreviewBox.classList.add('hidden');
  renderFeed(); renderProfile();
};

window.openComments = id => {
  requireAuth(() => {
    state.activeCommentId = id;
    const r = state.reports.find(x => x.id === id);
    document.getElementById('commentList').innerHTML = r.comments.length
      ? r.comments.map(c => `<div class="comment"><strong>${c.user}:</strong> ${c.text}</div>`).join('')
      : '<div class="comment">Pehla opinion likho.</div>';
    commentModal.classList.remove('hidden');
  });
};
document.getElementById('closeComment').onclick = () => commentModal.classList.add('hidden');
document.getElementById('commentForm').onsubmit = e => {
  e.preventDefault();
  const r = state.reports.find(x => x.id === state.activeCommentId); if (!r) return;
  r.comments.push({ user: state.user.id, text: commentInput.value.trim() });
  commentInput.value = ''; save(); openComments(r.id); renderFeed();
};

renderFeed();
initSupabaseAuth();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
