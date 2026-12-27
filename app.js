window.AKHIRI_CONFIG = {
  supabaseUrl: 'https://aazlsduaxmyqwddhgkgt.supabase.co',
  supabaseAnonKey: 'sb_publishable_8nfzHamXEcXQXNj0Nxic8Q_7gAjkpt_',
  siteUrl: 'https://ravikumarsingh8434723562-rgb.github.io/Akhiri-Pukar/'
};

const MEDIA_BUCKET = 'report-media';

const supabaseClient = (window.supabase && window.AKHIRI_CONFIG.supabaseUrl && window.AKHIRI_CONFIG.supabaseAnonKey)
  ? window.supabase.createClient(window.AKHIRI_CONFIG.supabaseUrl, window.AKHIRI_CONFIG.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    })
  : null;

const DEFAULT_USER = {
  id: 'new_user',
  name: 'New User',
  age: '00',
  city: 'City',
  state: 'State',
  note: 'Ask friends anything...',
  bio: '',
  avatar: '',
  followers: 0,
  following: 0
};

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(val) {
  const s = String(val ?? '').trim();
  if (!s) return '';
  return escapeHtml(s);
}

function isSafeMediaUrl(url) {
  const s = String(url ?? '').trim();
  if (!s) return false;
  if (s.startsWith('data:image/') || s.startsWith('data:video/')) return true;
  if (s.startsWith('https://') || s.startsWith('http://')) return true;
  if (s.startsWith('./') || s.startsWith('/')) return true;
  return false;
}

function getProfileStorageKey(emailOrId) {
  const key = (emailOrId || 'guest').toString().trim().toLowerCase();
  return `ap_profile_${encodeURIComponent(key)}`;
}

function loadUserProfile(emailOrId) {
  try {
    const raw = localStorage.getItem(getProfileStorageKey(emailOrId));
    if (raw) return { ...DEFAULT_USER, ...JSON.parse(raw) };
  } catch {}
  return { ...DEFAULT_USER };
}

function saveUserProfile(emailOrId, profile) {
  try {
    localStorage.setItem(getProfileStorageKey(emailOrId), JSON.stringify({ ...DEFAULT_USER, ...profile }));
  } catch {}
}

function getSilhouetteAvatarSvg() {
  return `<svg viewBox="0 0 24 24" width="60%" height="60%" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6"/></svg>`;
}

const initialAuth = (() => {
  try { return JSON.parse(localStorage.getItem('ap_auth_v6')) || { loggedIn: false, provider: 'guest', email: '', userId: '' }; }
  catch { return { loggedIn: false, provider: 'guest', email: '', userId: '' }; }
})();

const initialUser = initialAuth.loggedIn && initialAuth.email
  ? loadUserProfile(initialAuth.email)
  : (() => {
      try { return JSON.parse(localStorage.getItem('ap_u_v6')) || { ...DEFAULT_USER }; }
      catch { return { ...DEFAULT_USER }; }
    })();

function safeJsonParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const FALLBACK_MEDIA = 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=720&q=80';

const state = {
  tab: 'trend',
  pMode: 'uploads',
  isMuted: true,
  activeCommentId: null,
  activeCreatorId: null,
  activePostId: null,
  pendingAuthAction: null,
  openProfileAfterAuth: false,
  mediaUrl: FALLBACK_MEDIA,
  mediaType: 'image',
  mediaIsLive: false,
  camStream: null,
  mediaRecorder: null,
  recordedChunks: [],
  recTimer: null,
  recSeconds: 0,
  locationLocked: false,
  auth: initialAuth,
  user: initialUser,
  creators: safeJsonParse('ap_c_v6', {
    USERS231: { id: 'USERS231', name: 'Civic Reporter 231', city: 'City', state: 'State', followers: 18, following: 6, flags: 0 }
  }),
  followingIds: safeJsonParse('ap_f_v6', []),
  votes: safeJsonParse('ap_v_v6', {}),
  saved: safeJsonParse('ap_s_v6', []),
  flaggedReports: safeJsonParse('ap_fl_v6', []),
  notifications: safeJsonParse('ap_n_v6', []),
  reports: safeJsonParse('ap_r_v6', [{
    id: 'r1',
    userId: 'USERS231',
    ownerAuthId: '',
    area: 'Main Road',
    city: 'City',
    state: 'State',
    cat: 'Cleanliness',
    desc: 'Main road ke paas kachra jama hai.',
    mediaUrl: FALLBACK_MEDIA,
    mediaType: 'image',
    isLiveCapture: false,
    synced: true,
    createdAt: 1,
    likes: 12,
    dislikes: 1,
    flags: 0,
    resolved: false,
    comments: [{ user: 'local_user', text: 'Sahi report hai.' }]
  }]),
  social: {
    followersByAuthId: {},
    followingAuthIds: [],
    handleToAuthId: {},
    likesByPost: {},
    commentsByPost: {},
    creditsByHandle: {}
  }
};

const save = () => {
  try {
    localStorage.setItem('ap_auth_v6', JSON.stringify(state.auth));
    localStorage.setItem('ap_u_v6', JSON.stringify(state.user));
    if (state.auth.loggedIn && state.auth.email) saveUserProfile(state.auth.email, state.user);
    localStorage.setItem('ap_c_v6', JSON.stringify(state.creators));
    localStorage.setItem('ap_f_v6', JSON.stringify(state.followingIds));
    localStorage.setItem('ap_v_v6', JSON.stringify(state.votes));
    localStorage.setItem('ap_s_v6', JSON.stringify(state.saved));
    localStorage.setItem('ap_fl_v6', JSON.stringify(state.flaggedReports));
    localStorage.setItem('ap_n_v6', JSON.stringify(state.notifications));
    localStorage.setItem('ap_r_v6', JSON.stringify(state.reports));
  } catch {}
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

function inferMediaType(url, explicitType) {
  if (explicitType === 'video' || explicitType === 'image') return explicitType;
  const clean = String(url || '').toLowerCase();
  if (clean.startsWith('data:video/') || /\.(mp4|webm|mov|ogg|m4v)(\?|#|$)/.test(clean)) return 'video';
  return 'image';
}

function isOwnReport(r) {
  if (state.auth?.userId && r.ownerAuthId) return r.ownerAuthId === state.auth.userId;
  return r.userId === state.user.id;
}

function getPostComments(postId, fallbackComments = []) {
  const cloudList = state.social.commentsByPost[String(postId)];
  if (Array.isArray(cloudList)) return cloudList;
  return Array.isArray(fallbackComments) ? fallbackComments : [];
}

function getPostLikesCount(r) {
  const cloudLikes = state.social.likesByPost[String(r.id)];
  if (Array.isArray(cloudLikes)) return Math.max(Number(r.likes || 0), cloudLikes.length);
  return Number(r.likes || 0);
}

function getStatusInfo(r) {
  if (r.resolved) return { label: 'Resolved', cls: 'resolved' };
  if ((r.flags || 0) >= 5) return { label: 'Under Review', cls: 'review' };
  const likesCount = getPostLikesCount(r);
  if (likesCount >= 10 && (r.flags || 0) === 0 && likesCount > r.dislikes * 3) return { label: 'Verified', cls: 'verified' };
  return { label: 'Submitted', cls: '' };
}

function renderNotifBadge() {
  const unread = state.notifications.filter(n => !n.read).length;
  const badge = document.getElementById('notifBadge');
  if (!badge) return;
  if (unread > 0) {
    badge.textContent = unread > 99 ? '99+' : String(unread);
    badge.classList.remove('hidden');
    badge.hidden = false;
  } else {
    badge.textContent = '';
    badge.classList.add('hidden');
    badge.hidden = true;
  }
}

function renderTopBar() {
  const btn = document.getElementById('openProfile');
  if (!btn) return;
  const av = state.user.avatar;
  btn.innerHTML = (av && isSafeMediaUrl(av))
    ? `<img src="${escapeAttr(av)}" alt="avatar" onerror="this.remove()" />`
    : (state.user.name && state.user.name !== 'New User' ? escapeHtml(state.user.name[0].toUpperCase()) : getSilhouetteAvatarSvg());
  if (tabCity) tabCity.textContent = (state.user.city || 'CITY').toUpperCase();
  renderNotifBadge();
}

window.toggleFeedMute = (btn) => {
  state.isMuted = !state.isMuted;
  feedEl?.querySelectorAll('video').forEach(v => {
    v.muted = state.isMuted;
    if (!state.isMuted) v.play().catch(() => {});
  });
  feedEl?.querySelectorAll('.mute-toggle-btn').forEach(b => {
    b.textContent = state.isMuted ? '🔇' : '🔊';
  });
  if (btn) btn.textContent = state.isMuted ? '🔇' : '🔊';
};

window.toggleReelPause = (reelEl, event) => {
  if (!reelEl) return;
  if (event && event.target.closest('.rail, .overlay, .mute-toggle-btn, .live-capture-tag, .status-chip, button, a')) return;
  const video = reelEl.querySelector('video');
  if (!video) return;
  const indicator = reelEl.querySelector('.pause-indicator');
  if (video.paused) {
    video.play().catch(() => {});
    if (indicator) {
      indicator.textContent = '▶';
      indicator.classList.add('show');
      clearTimeout(indicator._t);
      indicator._t = setTimeout(() => indicator.classList.remove('show'), 550);
    }
  } else {
    video.pause();
    if (indicator) {
      indicator.textContent = '❚❚';
      indicator.classList.add('show');
    }
  }
};

function renderFeed() {
  renderTopBar();
  if (!feedEl) return;
  const ordered = [...state.reports].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  let items = ordered;
  if (state.tab === 'city') items = ordered.filter(r => (r.city || '').toLowerCase() === (state.user.city || '').toLowerCase());
  if (state.tab === 'resolved') items = ordered.filter(r => !!r.resolved);

  if (!items.length) {
    feedEl.innerHTML = `<div class="reel" style="display:grid;place-items:center;padding:24px;text-align:center;">Is filter mein koi report nahi hai.</div>`;
    return;
  }

  feedEl.innerHTML = items.map(r => {
    const isOwn = isOwnReport(r);
    const st = getStatusInfo(r);
    const mediaUrl = isSafeMediaUrl(r.mediaUrl) ? r.mediaUrl : FALLBACK_MEDIA;
    const mediaKind = inferMediaType(mediaUrl, r.mediaType);
    const displayHandle = isOwn ? state.user.id : (r.userId || 'user');
    const likesCount = getPostLikesCount(r);
    const commentsCount = getPostComments(r.id, r.comments).length;

    const mediaHtml = mediaKind === 'video'
      ? `<video src="${escapeAttr(mediaUrl)}" preload="metadata" loop muted playsinline controlslist="nodownload"></video>`
      : `<img src="${escapeAttr(mediaUrl)}" alt="report" loading="lazy" onerror="this.src='${escapeAttr(FALLBACK_MEDIA)}'" />`;

    const pauseZone = mediaKind === 'video'
      ? `<div class="video-pause-zone" onclick="toggleReelPause(this.closest('.reel'), event)"></div><div class="pause-indicator">❚❚</div>`
      : '';

    const muteBtn = mediaKind === 'video'
      ? `<button type="button" class="mute-toggle-btn" onclick="toggleFeedMute(this)" style="position:absolute;top:66px;right:14px;z-index:6;width:40px;height:40px;border-radius:50%;border:1px solid rgba(148,163,184,0.35);background:rgba(15,23,42,0.82);color:#fff;font-size:16px;cursor:pointer;">${state.isMuted ? '🔇' : '🔊'}</button>`
      : '';

    return `
      <section class="reel">
        ${muteBtn}
        ${mediaHtml}
        ${pauseZone}
        <div class="status-chip ${escapeAttr(st.cls)}">${escapeHtml(st.label)}</div>
        <div class="overlay">
          <div class="user-row">
            <div class="dot">${escapeHtml(String(displayHandle)[0].toUpperCase())}</div>
            <div>
              <div class="uid">${escapeHtml(displayHandle)}</div>
              <div class="loc">${escapeHtml(r.area)} • ${escapeHtml(r.city)}, ${escapeHtml(r.state)}</div>
            </div>
          </div>
          <div class="desc"><strong>${escapeHtml(r.cat)}:</strong> ${escapeHtml(r.desc)}</div>
        </div>
        <div class="rail">
          <button class="rail-btn" onclick="openPostModal('${escapeAttr(r.id)}')">👍<span>${likesCount}</span></button>
          <button class="rail-btn" onclick="openPostModal('${escapeAttr(r.id)}')">💬<span>${commentsCount}</span></button>
        </div>
      </section>`;
  }).join('');
}

window.openPostModal = (id) => {
  const r = state.reports.find(x => String(x.id) === String(id));
  if (!r || !postModal) return;
  state.activePostId = id;
  document.getElementById('postModalTitle').textContent = `${r.cat} • ${getStatusInfo(r).label}`;
  const mediaUrl = isSafeMediaUrl(r.mediaUrl) ? r.mediaUrl : FALLBACK_MEDIA;
  document.getElementById('postModalMedia').innerHTML = inferMediaType(mediaUrl, r.mediaType) === 'video'
    ? `<video src="${escapeAttr(mediaUrl)}" controls playsinline></video>`
    : `<img src="${escapeAttr(mediaUrl)}" alt="report" />`;
  document.getElementById('postModalMeta').textContent = `@${r.userId} • ${r.area}, ${r.city}`;
  document.getElementById('postModalDesc').textContent = r.desc;
  postModal.classList.remove('hidden');
};

document.getElementById('closePostModal')?.addEventListener('click', () => postModal?.classList.add('hidden'));
document.getElementById('openProfile')?.addEventListener('click', () => profilePage?.classList.remove('hidden'));
document.getElementById('closeProfile')?.addEventListener('click', () => profilePage?.classList.add('hidden'));
document.getElementById('closeCreator')?.addEventListener('click', () => { creatorPage?.classList.add('hidden'); state.activeCreatorId = null; });
document.getElementById('openUpload')?.addEventListener('click', () => uploadPage?.classList.remove('hidden'));
document.getElementById('openUploadFromProfile')?.addEventListener('click', () => uploadPage?.classList.remove('hidden'));
document.getElementById('closeUpload')?.addEventListener('click', () => uploadPage?.classList.add('hidden'));
document.getElementById('openNotifBtn')?.addEventListener('click', () => notifModal?.classList.remove('hidden'));
document.getElementById('closeNotif')?.addEventListener('click', () => notifModal?.classList.add('hidden'));
document.getElementById('closeAuth')?.addEventListener('click', () => authPage?.classList.add('hidden'));
document.getElementById('guestContinueBtn')?.addEventListener('click', () => authPage?.classList.add('hidden'));
document.getElementById('closeEdit')?.addEventListener('click', () => editModal?.classList.add('hidden'));
document.getElementById('closeComment')?.addEventListener('click', () => commentModal?.classList.add('hidden'));

const setFeedTab = (name) => {
  state.tab = name;
  tabTrend?.classList.toggle('active', name === 'trend');
  tabCity?.classList.toggle('active', name === 'city');
  tabResolved?.classList.toggle('active', name === 'resolved');
  renderFeed();
};
tabTrend?.addEventListener('click', () => setFeedTab('trend'));
tabCity?.addEventListener('click', () => setFeedTab('city'));
tabResolved?.addEventListener('click', () => setFeedTab('resolved'));

async function fetchSharedReports() {
  if (!supabaseClient) return;
  try {
    const { data, error } = await supabaseClient
      .from('reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !Array.isArray(data)) return;
    state.reports = data.map(row => ({
      id: String(row.id),
      userId: row.user_handle || row.user_id || 'new_user',
      ownerAuthId: row.user_id || '',
      area: row.area || 'Local Area',
      city: row.city || 'City',
      state: row.state || 'State',
      cat: row.category || 'Other',
      desc: row.description || '',
      mediaUrl: isSafeMediaUrl(row.media_url) ? row.media_url : FALLBACK_MEDIA,
      mediaType: inferMediaType(row.media_url, row.media_type),
      isLiveCapture: !!row.is_live_capture,
      synced: true,
      createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
      likes: Number(row.likes || 0),
      dislikes: Number(row.dislikes || 0),
      flags: Number(row.flags || 0),
      resolved: !!row.resolved,
      comments: Array.isArray(row.comments) ? row.comments : []
    }));
    save();
    renderFeed();
  } catch {}
}

/* Context-aware Pull-to-Refresh + Refresh Buttons (stays on current view) */
(() => {
  function ensurePtrIndicator(container) {
    if (!container) return null;
    let el = container.querySelector('.ptr-indicator');
    if (!el) {
      el = document.createElement('div');
      el.className = 'ptr-indicator';
      el.innerHTML = '<div class="ptr-spinner"></div>';
      container.prepend(el);
    }
    return el;
  }

  async function refreshCurrentView(targetName, triggerBtn = null) {
    if (triggerBtn) triggerBtn.classList.add('spinning');
    try {
      await fetchSharedReports();
      if (targetName === 'feed') renderFeed();
    } finally {
      if (triggerBtn) triggerBtn.classList.remove('spinning');
    }
  }

  function attachPullToRefresh(container, targetName) {
    if (!container) return;
    const indicator = ensurePtrIndicator(container);
    let startY = 0;
    let pulling = false;
    let isRefreshing = false;

    container.addEventListener('touchstart', (e) => {
      if (isRefreshing) return;
      if (container.scrollTop <= 0 && e.touches.length === 1) {
        startY = e.touches[0].clientY;
        pulling = true;
      }
    }, { passive: true });

    container.addEventListener('touchmove', (e) => {
      if (!pulling || isRefreshing) return;
      const dy = e.touches[0].clientY - startY;
      if (dy > 18 && container.scrollTop <= 0 && indicator) {
        indicator.style.height = `${Math.min(72, dy * 0.45)}px`;
        indicator.classList.add('active');
      }
    }, { passive: true });

    const finishPull = async (e) => {
      if (!pulling || isRefreshing) return;
      pulling = false;
      const endY = e.changedTouches?.[0]?.clientY ?? startY;
      if (endY - startY >= 65 && container.scrollTop <= 0) {
        isRefreshing = true;
        if (indicator) {
          indicator.style.height = '';
          indicator.classList.add('refreshing');
        }
        try {
          await refreshCurrentView(targetName);
        } finally {
          setTimeout(() => {
            isRefreshing = false;
            if (indicator) {
              indicator.classList.remove('refreshing', 'active');
              indicator.style.height = '0px';
            }
          }, 300);
        }
      } else if (indicator) {
        indicator.classList.remove('active');
        indicator.style.height = '0px';
      }
    };

    container.addEventListener('touchend', finishPull, { passive: true });
    container.addEventListener('touchcancel', finishPull, { passive: true });
  }

  attachPullToRefresh(feedEl, 'feed');
  attachPullToRefresh(profilePage, 'profile');
  attachPullToRefresh(creatorPage, 'creator');

  const refreshProfileBtn = document.getElementById('refreshProfileBtn');
  refreshProfileBtn?.addEventListener('click', () => refreshCurrentView('profile', refreshProfileBtn));

  const refreshCreatorBtn = document.getElementById('refreshCreatorBtn');
  refreshCreatorBtn?.addEventListener('click', () => refreshCurrentView('creator', refreshCreatorBtn));
})();

renderFeed();
fetchSharedReports();
