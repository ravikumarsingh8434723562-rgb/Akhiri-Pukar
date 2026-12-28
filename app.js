window.AKHIRI_CONFIG = {
  supabaseUrl: 'https://aazlsduaxmyqwddhgkgt.supabase.co',
  supabaseAnonKey: 'sb_publishable_8nfzHamXEcXQXNj0Nxic8Q_7gAjkpt_',
  siteUrl: 'https://ravikumarsingh8434723562-rgb.github.io/Akhiri-Pukar/'
};

const MEDIA_BUCKET = 'report-media';
const FALLBACK_MEDIA = 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=720&q=80';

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

function safeUrl(url) {
  const s = String(url ?? '').trim();
  if (!s) return '';
  if (
    s.startsWith('data:image/') ||
    s.startsWith('data:video/') ||
    s.startsWith('https://') ||
    s.startsWith('http://') ||
    s.startsWith('./') ||
    s.startsWith('/')
  ) {
    return s.replace(/"/g, '%22');
  }
  return '';
}

function safeJsArg(val) {
  return encodeURIComponent(String(val ?? ''));
}

function decodeJsArg(val) {
  try { return decodeURIComponent(String(val ?? '')); }
  catch { return String(val ?? ''); }
}

function safeJsonParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function formatTimeAgo(input, fallbackText) {
  if (input === null || input === undefined || input === '') return fallbackText || 'Just now';
  const ts = typeof input === 'number' ? input : Date.parse(String(input));
  if (!Number.isFinite(ts)) return fallbackText || 'Just now';

  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return (diffSec <= 1 ? 1 : diffSec) + ' sec ago';

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return diffMin + (diffMin === 1 ? ' min ago' : ' mins ago');

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return diffHr + (diffHr === 1 ? ' hr ago' : ' hrs ago');

  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return diffDay + (diffDay === 1 ? ' day ago' : ' days ago');

  const diffWeek = Math.floor(diffDay / 7);
  if (diffDay < 30) return diffWeek + (diffWeek === 1 ? ' week ago' : ' weeks ago');

  const diffMonth = Math.floor(diffDay / 30);
  if (diffDay < 365) return diffMonth + (diffMonth === 1 ? ' month ago' : ' months ago');

  const diffYear = Math.floor(diffDay / 365);
  return diffYear + (diffYear === 1 ? ' yr ago' : ' yrs ago');
}

function getTrashIconSvg() {
  return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
}

function getProfileStorageKey(emailOrId) {
  const key = (emailOrId || 'guest').toString().trim().toLowerCase();
  return 'ap_profile_' + encodeURIComponent(key);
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
  return '<svg viewBox="0 0 24 24" width="60%" height="60%" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6"/></svg>';
}

const initialAuth = safeJsonParse('ap_auth_v6', {
  loggedIn: false,
  provider: 'guest',
  email: '',
  userId: ''
});

const initialUser = initialAuth.loggedIn && initialAuth.email
  ? loadUserProfile(initialAuth.email)
  : safeJsonParse('ap_u_v6', { ...DEFAULT_USER });

const state = {
  tab: 'trend',
  pMode: 'uploads',
  isMuted: false,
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
  user: { ...DEFAULT_USER, ...initialUser },
  creators: safeJsonParse('ap_c_v6', {}),
  followingIds: safeJsonParse('ap_f_v6', []),
  votes: safeJsonParse('ap_v_v6', {}),
  saved: safeJsonParse('ap_s_v6', []),
  flaggedReports: safeJsonParse('ap_fl_v6', []),
  notifications: safeJsonParse('ap_n_v6', []),
  reports: safeJsonParse('ap_r_v6', []),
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
const liveCamBox = document.getElementById('liveCamBox');
const liveVideo = document.getElementById('liveVideo');
const mediaPreviewBox = document.getElementById('mediaPreviewBox');
const fileStatus = document.getElementById('fileStatus');
const areaInput = document.getElementById('areaInput');
const cityInput = document.getElementById('cityInput');
const stateInput = document.getElementById('stateInput');
const catInput = document.getElementById('catInput');
const descInput = document.getElementById('descInput');
const commentInput = document.getElementById('commentInput');
const eHandle = document.getElementById('eHandle');
const eName = document.getElementById('eName');
const eAge = document.getElementById('eAge');
const eArea = document.getElementById('eArea');
const eCity = document.getElementById('eCity');
const eState = document.getElementById('eState');
const eNote = document.getElementById('eNote');
const eBio = document.getElementById('eBio');
const dupWarning = document.getElementById('dupWarning');

let videoObserver = null;
let isHydratingSocial = false;

function getAuthRedirectUrl() {
  return window.AKHIRI_CONFIG.siteUrl || (location.origin + location.pathname);
}

function isValidUsername(handle) {
  return /^[a-zA-Z0-9_.]{3,24}$/.test(handle);
}

function suggestUsername(baseHandle) {
  const clean = String(baseHandle || 'user').toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 16) || 'user';
  const rand = Math.floor(100 + Math.random() * 900);
  return clean + '_' + rand;
}

async function isUsernameAvailable(handle, currentUserId) {
  if (!supabaseClient) return true;
  const clean = String(handle || '').trim().toLowerCase();
  if (!clean) return false;
  try {
    const { data, error } = await supabaseClient
      .from('profiles')
      .select('id, username')
      .ilike('username', clean)
      .limit(5);
    if (error || !Array.isArray(data)) return true;
    return !data.some(row => row.id && row.id !== currentUserId);
  } catch {
    return true;
  }
}

function inferMediaType(url, explicitType) {
  if (explicitType === 'video' || explicitType === 'image') return explicitType;
  const clean = String(url || '').toLowerCase();
  if (clean.startsWith('data:video/') || /\.(mp4|webm|mov|ogg|m4v)(\?|#|$)/.test(clean)) return 'video';
  return 'image';
}

function isOwnReport(r) {
  if (state.auth && state.auth.userId && r.ownerAuthId) return r.ownerAuthId === state.auth.userId;
  return r.userId === state.user.id;
}

function isOwnComment(c) {
  if (!c) return false;
  if (state.auth && state.auth.loggedIn && state.auth.userId && c.userId) {
    return String(c.userId) === String(state.auth.userId);
  }
  const myHandle = String(state.user.id || '').trim().toLowerCase();
  const commentUser = String(c.user || '').trim().toLowerCase();
  return !!myHandle && myHandle !== 'new_user' && commentUser === myHandle;
}

function requireAuth(onAuthorized, openProfileAfter) {
  if (state.auth && state.auth.loggedIn) return onAuthorized();
  state.pendingAuthAction = onAuthorized;
  state.openProfileAfterAuth = !!openProfileAfter;
  authPage?.classList.remove('hidden');
}

function ensureCreator(uid, fallbackCity, fallbackState) {
  if (!state.creators[uid]) {
    state.creators[uid] = {
      id: uid,
      name: uid,
      city: fallbackCity || 'City',
      state: fallbackState || 'State',
      followers: 0,
      following: 0,
      flags: 0
    };
  }
  return state.creators[uid];
}

function resolveTargetAuthId(handle, reportObj) {
  if (reportObj && reportObj.ownerAuthId) return reportObj.ownerAuthId;
  const key = String(handle || '').toLowerCase();
  return state.social.handleToAuthId[key] || '';
}

function getFollowerCountForHandle(handle, authId) {
  const uid = authId || resolveTargetAuthId(handle);
  if (uid && Array.isArray(state.social.followersByAuthId[uid])) {
    return state.social.followersByAuthId[uid].length;
  }
  return (state.creators[handle] && state.creators[handle].followers) || 0;
}

function isFollowingHandle(handle, authId) {
  const uid = authId || resolveTargetAuthId(handle);
  if (uid && state.auth.userId) return state.social.followingAuthIds.includes(uid);
  return state.followingIds.includes(handle);
}

function getPostComments(postId, fallbackComments) {
  const cloudList = state.social.commentsByPost[String(postId)];
  if (Array.isArray(cloudList)) return cloudList;
  return Array.isArray(fallbackComments) ? fallbackComments : [];
}

function getPostLikesCount(r) {
  const cloudLikes = state.social.likesByPost[String(r.id)];
  if (Array.isArray(cloudLikes)) return Math.max(Number(r.likes || 0), cloudLikes.length);
  return Number(r.likes || 0);
}

function getReportCountForHandle(handle) {
  const userPosts = state.reports.filter(r => r.userId === handle);
  const postFlags = userPosts.reduce((acc, r) => acc + Number(r.flags || 0), 0);
  const creatorFlags = Number(state.creators[handle]?.flags || 0);
  return Math.max(postFlags, creatorFlags);
}

function getSharedCredits(handle) {
  const authId = (handle === state.user.id && state.auth.userId)
    ? state.auth.userId
    : resolveTargetAuthId(handle, state.reports.find(r => r.userId === handle));
  const followers = getFollowerCountForHandle(handle, authId);
  const reportCount = getReportCountForHandle(handle);
  return Math.max(0, 56 + followers * 3 - reportCount * 5);
}

function getStatusInfo(r) {
  if (r.resolved) return { label: 'Resolved', cls: 'resolved' };
  if ((r.flags || 0) >= 5) return { label: 'Under Review', cls: 'review' };
  const likesCount = getPostLikesCount(r);
  if (likesCount >= 10 && (r.flags || 0) === 0 && likesCount > r.dislikes * 3) {
    return { label: 'Verified', cls: 'verified' };
  }
  return { label: 'Submitted', cls: '' };
}

function computeTrustScore(userId) {
  const pts = getSharedCredits(userId);
  return Math.max(0, Math.min(100, pts));
}

function isVerifiedReporter(userId) {
  const posts = state.reports.filter(r => r.userId === userId);
  const flags = getReportCountForHandle(userId);
  return posts.length >= 2 && flags === 0 && computeTrustScore(userId) >= 85;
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
  if (btn) {
    const av = safeUrl(state.user.avatar);
    btn.innerHTML = av
      ? '<img src="' + av + '" alt="avatar" onerror="this.remove()" />'
      : (state.user.name && state.user.name !== 'New User' ? escapeHtml(state.user.name[0].toUpperCase()) : getSilhouetteAvatarSvg());
  }
  if (tabCity) tabCity.textContent = (state.user.city || 'CITY').toUpperCase();
  renderNotifBadge();
}

window.toggleFeedMute = function (btn) {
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

window.toggleReelPause = function (reelEl, event) {
  if (!reelEl) return;
  if (event && event.target.closest('.rail, .overlay, .mute-toggle-btn, .live-capture-tag, .status-chip, button, a')) return;
  const video = reelEl.querySelector('video');
  if (!video) return;
  const indicator = reelEl.querySelector('.pause-indicator');
  if (video.paused) {
    video.muted = state.isMuted;
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(() => {});
    });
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

function unlockAudioOnFirstGesture() {
  const handler = () => {
    if (state.isMuted) return;
    feedEl?.querySelectorAll('video').forEach(v => {
      v.muted = false;
      if (!v.paused) v.play().catch(() => {});
    });
    feedEl?.querySelectorAll('.mute-toggle-btn').forEach(b => {
      b.textContent = '🔊';
    });
    document.removeEventListener('pointerdown', handler);
    document.removeEventListener('keydown', handler);
  };
  document.addEventListener('pointerdown', handler, { once: true, passive: true });
  document.addEventListener('keydown', handler, { once: true });
}

function setupVideoAutoplay() {
  if (!feedEl) return;
  if (videoObserver) videoObserver.disconnect();
  const videos = feedEl.querySelectorAll('video');
  if (!videos.length) return;
  unlockAudioOnFirstGesture();
  if (!('IntersectionObserver' in window)) {
    videos.forEach(v => {
      v.muted = state.isMuted;
      v.play().catch(() => {
        v.muted = true;
        v.play().catch(() => {});
      });
    });
    return;
  }
  videoObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const v = entry.target;
      if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
        v.muted = state.isMuted;
        v.play().catch(() => {
          v.muted = true;
          v.play().catch(() => {});
        });
      } else {
        v.pause();
      }
    });
  }, { threshold: [0.5] });
  videos.forEach(v => videoObserver.observe(v));
}

function renderFeed() {
  renderTopBar();
  if (!feedEl) return;
  const ordered = [...state.reports].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  let items = ordered;
  if (state.tab === 'city') items = ordered.filter(r => (r.city || '').toLowerCase() === (state.user.city || '').toLowerCase());
  if (state.tab === 'resolved') items = ordered.filter(r => !!r.resolved);

  if (!items.length) {
    feedEl.innerHTML = '<div class="reel" style="display:grid;place-items:center;padding:24px;text-align:center;">Is filter mein koi report nahi hai.</div>';
    return;
  }

  feedEl.innerHTML = items.map(r => {
    const v = state.votes[r.id];
    const isSaved = state.saved.includes(r.id);
    const isFlagged = state.flaggedReports.includes(r.id);
    const isOwn = isOwnReport(r);
    const isFollowing = isFollowingHandle(r.userId, r.ownerAuthId);
    const st = getStatusInfo(r);
    const reporterVerified = isVerifiedReporter(r.userId);
    const likesCount = getPostLikesCount(r);
    const commentsCount = getPostComments(r.id, r.comments).length;
    const credits = getSharedCredits(r.userId);
    const displayHandle = isOwn ? state.user.id : (r.userId || 'user');
    const mediaUrl = safeUrl(r.mediaUrl) || FALLBACK_MEDIA;
    const mediaKind = inferMediaType(mediaUrl, r.mediaType);

    const avSrc = isOwn ? safeUrl(state.user.avatar) : '';
    const leftAvatar = avSrc
      ? '<img src="' + avSrc + '" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" onerror="this.remove()" />'
      : escapeHtml(String(displayHandle)[0].toUpperCase());

    const liveBadge = r.isLiveCapture
      ? '<div class="live-capture-tag" style="position:absolute;top:14px;left:14px;z-index:4;display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.78);color:#fff;font-size:11px;font-weight:600;"><span style="width:8px;height:8px;border-radius:50%;background:#22c55e;display:inline-block;"></span>Live Capture</div>'
      : '';

    const muteLabel = state.isMuted ? '🔇' : '🔊';
    const muteBtn = mediaKind === 'video'
      ? '<button type="button" class="mute-toggle-btn" onclick="toggleFeedMute(this)" style="position:absolute;top:66px;right:14px;z-index:6;width:40px;height:40px;border-radius:50%;border:1px solid rgba(148,163,184,0.35);background:rgba(15,23,42,0.82);color:#fff;font-size:16px;cursor:pointer;">' + muteLabel + '</button>'
      : '';

    const media = mediaKind === 'video'
      ? '<video src="' + mediaUrl + '" preload="metadata" loop playsinline controlslist="nodownload"></video>'
      : '<img src="' + mediaUrl + '" alt="report" loading="lazy" onerror="this.onerror=null;this.src=\'' + FALLBACK_MEDIA + '\'" />';

    const pauseZone = mediaKind === 'video'
      ? '<div class="video-pause-zone" onclick="toggleReelPause(this.closest(\'.reel\'), event)"></div><div class="pause-indicator">❚❚</div>'
      : '';

    const argHandle = safeJsArg(displayHandle);
    const argCity = safeJsArg(r.city);
    const argState = safeJsArg(r.state);
    const argUserId = safeJsArg(r.userId);
    const argOwnerId = safeJsArg(r.ownerAuthId || '');
    const argPostId = safeJsArg(r.id);

    return (
      '<section class="reel">' +
        liveBadge +
        muteBtn +
        media +
        pauseZone +
        '<div class="status-chip ' + escapeHtml(st.cls) + '">' + escapeHtml(st.label) + '</div>' +
        '<div class="overlay">' +
          '<div class="user-row">' +
            '<div class="creator-trigger" onclick="openUserProfile(decodeURIComponent(\'' + argHandle + '\'), decodeURIComponent(\'' + argCity + '\'), decodeURIComponent(\'' + argState + '\'))">' +
              '<div class="dot">' + leftAvatar + '</div>' +
              '<div>' +
                '<div class="uid">' + escapeHtml(displayHandle) + (reporterVerified ? ' <span class="badge-earned">Verified</span>' : '') + ' <span class="badge-earned">' + credits + ' TP</span></div>' +
                '<div class="loc">' + escapeHtml(r.area) + ' • ' + escapeHtml(r.city) + ', ' + escapeHtml(r.state) + '</div>' +
              '</div>' +
            '</div>' +
            (!isOwn ? '<button class="follow-btn ' + (isFollowing ? 'active' : '') + '" onclick="toggleFollow(decodeURIComponent(\'' + argUserId + '\'), decodeURIComponent(\'' + argOwnerId + '\'))">' + (isFollowing ? 'Following' : 'Follow') + '</button>' : '') +
          '</div>' +
          '<div class="desc"><strong>' + escapeHtml(r.cat) + ':</strong> ' + escapeHtml(r.desc) + '</div>' +
        '</div>' +
        '<div class="rail">' +
          '<button class="rail-btn ' + (v === 'like' ? 'locked' : '') + '" onclick="castVote(decodeURIComponent(\'' + argPostId + '\'),\'like\')">👍<span>' + likesCount + '</span></button>' +
          '<button class="rail-btn ' + (v === 'dislike' ? 'locked' : '') + '" onclick="castVote(decodeURIComponent(\'' + argPostId + '\'),\'dislike\')">👎<span>' + (r.dislikes || 0) + '</span></button>' +
          '<button class="rail-btn" onclick="openComments(decodeURIComponent(\'' + argPostId + '\'))">💬<span>' + commentsCount + '</span></button>' +
          '<button class="rail-btn ' + (isFlagged ? 'flagged' : '') + '" onclick="flagFalseInfo(decodeURIComponent(\'' + argPostId + '\'))">⚠<span>' + (r.flags || 0) + '</span></button>' +
          '<button class="rail-btn" onclick="shareReport(decodeURIComponent(\'' + argPostId + '\'))">➤<span>Share</span></button>' +
          '<button class="rail-btn ' + (isSaved ? 'locked' : '') + '" onclick="toggleSave(decodeURIComponent(\'' + argPostId + '\'))">🔖<span>' + (isSaved ? 'Saved' : 'Save') + '</span></button>' +
        '</div>' +
      '</section>'
    );
  }).join('');
  setupVideoAutoplay();
}

function renderProfile() {
  const u = state.user;
  const uploads = state.reports.filter(r => isOwnReport(r));
  const savedList = state.reports.filter(r => state.saved.includes(r.id));
  const score = computeTrustScore(u.id);
  const verified = isVerifiedReporter(u.id);
  const followersCount = getFollowerCountForHandle(u.id, state.auth.userId);
  const followingCount = (state.auth.userId && state.social.followingAuthIds.length)
    ? state.social.followingAuthIds.length
    : state.followingIds.length;
  const credits = getSharedCredits(u.id);

  document.getElementById('pHandle').textContent = u.id || 'new_user';
  document.getElementById('pName').textContent = u.name || 'New User';
  document.getElementById('pNote').textContent = u.note || 'Ask friends anything...';
  document.getElementById('pBio').textContent = u.bio || '';
  document.getElementById('pPosts').textContent = uploads.length;
  document.getElementById('pFollowers').textContent = followersCount;
  document.getElementById('pFollowing').textContent = followingCount;
  document.getElementById('pillAge').textContent = 'Age: ' + (u.age || '00');
  document.getElementById('pillLoc').textContent = (u.city || 'City') + ', ' + (u.state || 'State');
  const vPill = document.getElementById('pillVerified');
  vPill.textContent = verified ? 'Verified Reporter' : 'Unverified';
  vPill.classList.toggle('verified', verified);
  document.getElementById('pillAuth').textContent = state.auth.loggedIn ? ('Gmail: ' + state.auth.email) : 'Guest';
  document.getElementById('trustScore').textContent = credits + ' TP';
  document.getElementById('trustFill').style.width = score + '%';
  document.getElementById('trustDesc').textContent = 'Follow +3 TP • Report -5 TP (shared via Supabase)';

  const av = document.getElementById('pAvatar');
  const avSrc = safeUrl(u.avatar);
  av.innerHTML = avSrc ? '<img src="' + avSrc + '" alt="avatar" onerror="this.remove()" />' : getSilhouetteAvatarSvg();

  const gridItems = state.pMode === 'uploads' ? uploads : savedList;
  document.getElementById('pGrid').innerHTML = gridItems.length
    ? gridItems.map(r => {
        const mediaUrl = safeUrl(r.mediaUrl) || FALLBACK_MEDIA;
        const argPostId = safeJsArg(r.id);
        return inferMediaType(mediaUrl, r.mediaType) === 'video'
          ? '<video src="' + mediaUrl + '" preload="metadata" muted onclick="openPostModal(decodeURIComponent(\'' + argPostId + '\'))"></video>'
          : '<img src="' + mediaUrl + '" alt="post" onclick="openPostModal(decodeURIComponent(\'' + argPostId + '\'))" />';
      }).join('')
    : '<div style="grid-column:span 3;text-align:center;color:#94a3b8;padding:24px;">' + (state.pMode === 'uploads' ? 'Koi upload nahi hai' : 'Koi saved item nahi hai') + '</div>';
  renderNotifBadge();
}

function renderCreatorProfile(uid) {
  const c = ensureCreator(uid);
  const posts = state.reports.filter(r => r.userId === uid);
  const targetAuthId = resolveTargetAuthId(uid, posts[0]);
  const isFollowing = isFollowingHandle(uid, targetAuthId);
  const score = computeTrustScore(uid);
  const verified = isVerifiedReporter(uid);
  const followersCount = getFollowerCountForHandle(uid, targetAuthId);
  const credits = getSharedCredits(uid);
  const reportsCount = getReportCountForHandle(uid);

  document.getElementById('cHandle').textContent = c.id;
  document.getElementById('cName').textContent = c.name;
  document.getElementById('cAvatar').innerHTML = c.id ? escapeHtml(c.id[0].toUpperCase()) : getSilhouetteAvatarSvg();
  document.getElementById('cPosts').textContent = posts.length;
  document.getElementById('cFollowers').textContent = followersCount;
  document.getElementById('cFollowing').textContent = c.following;
  document.getElementById('cLoc').textContent = (c.city || 'City') + ', ' + (c.state || 'State');
  const cVer = document.getElementById('cVerified');
  cVer.textContent = verified ? 'Verified Reporter' : 'Unverified';
  cVer.classList.toggle('verified', verified);
  document.getElementById('cTrustScore').textContent = credits + ' TP';
  document.getElementById('cTrustFill').style.width = score + '%';
  document.getElementById('cFlagsInfo').textContent = 'Reports: ' + reportsCount;

  const fBtn = document.getElementById('creatorFollowBtn');
  fBtn.textContent = isFollowing ? 'Following' : 'Follow';
  fBtn.classList.toggle('active', isFollowing);

  document.getElementById('cGrid').innerHTML = posts.length
    ? posts.map(r => {
        const mediaUrl = safeUrl(r.mediaUrl) || FALLBACK_MEDIA;
        const argPostId = safeJsArg(r.id);
        return inferMediaType(mediaUrl, r.mediaType) === 'video'
          ? '<video src="' + mediaUrl + '" preload="metadata" muted onclick="openPostModal(decodeURIComponent(\'' + argPostId + '\'))"></video>'
          : '<img src="' + mediaUrl + '" alt="post" onclick="openPostModal(decodeURIComponent(\'' + argPostId + '\'))" />';
      }).join('')
    : '<div style="grid-column:span 3;text-align:center;color:#94a3b8;padding:24px;">Koi report nahi hai</div>';
}

window.openUserProfile = function (uid, city, stateName) {
  uid = decodeJsArg(uid);
  city = decodeJsArg(city) || 'City';
  stateName = decodeJsArg(stateName) || 'State';
  if (uid === state.user.id) {
    requireAuth(() => { renderProfile(); profilePage.classList.remove('hidden'); }, true);
    return;
  }
  state.activeCreatorId = uid;
  ensureCreator(uid, city, stateName);
  renderCreatorProfile(uid);
  creatorPage.classList.remove('hidden');
};

async function sendSocialNotification(recipientId, type, postId, message) {
  if (!supabaseClient || !state.auth.loggedIn || !state.auth.userId || !recipientId) return;
  if (recipientId === state.auth.userId) return;
  try {
    await supabaseClient.from('notifications').insert({
      recipient_id: recipientId,
      actor_id: state.auth.userId,
      actor_username: state.user.id || state.auth.email || 'user',
      type,
      post_id: postId ? String(postId) : null,
      message,
      is_read: false
    });
  } catch {}
}

window.toggleFollow = function (uid, targetAuthId) {
  uid = decodeJsArg(uid);
  targetAuthId = decodeJsArg(targetAuthId);
  requireAuth(async () => {
    if (uid === state.user.id) return;
    const c = ensureCreator(uid);
    const resolvedId = targetAuthId || resolveTargetAuthId(uid);
    const alreadyFollowing = isFollowingHandle(uid, resolvedId);

    if (alreadyFollowing) {
      state.followingIds = state.followingIds.filter(x => x !== uid);
      if (resolvedId) {
        state.social.followingAuthIds = state.social.followingAuthIds.filter(x => x !== resolvedId);
        state.social.followersByAuthId[resolvedId] = (state.social.followersByAuthId[resolvedId] || []).filter(x => x !== state.auth.userId);
      }
      c.followers = Math.max(0, (c.followers || 0) - 1);
      if (supabaseClient && state.auth.userId && resolvedId) {
        await supabaseClient.from('follows').delete().eq('follower_id', state.auth.userId).eq('following_id', resolvedId);
      }
    } else {
      if (!state.followingIds.includes(uid)) state.followingIds.push(uid);
      if (resolvedId) {
        if (!state.social.followingAuthIds.includes(resolvedId)) state.social.followingAuthIds.push(resolvedId);
        if (!state.social.followersByAuthId[resolvedId]) state.social.followersByAuthId[resolvedId] = [];
        if (state.auth.userId && !state.social.followersByAuthId[resolvedId].includes(state.auth.userId)) {
          state.social.followersByAuthId[resolvedId].push(state.auth.userId);
        }
      }
      c.followers = (c.followers || 0) + 1;
      if (supabaseClient && state.auth.userId && resolvedId) {
        await supabaseClient.from('follows').upsert({
          follower_id: state.auth.userId,
          following_id: resolvedId
        }, { onConflict: 'follower_id,following_id' });
        await sendSocialNotification(resolvedId, 'follow', null, '@' + state.user.id + ' ne aapko follow kiya.');
      }
    }
    state.user.following = state.followingIds.length;
    save(); renderFeed(); renderProfile();
    if (state.activeCreatorId === uid) renderCreatorProfile(uid);
  });
};

window.castVote = function (id, type) {
  id = decodeJsArg(id);
  requireAuth(async () => {
    if (state.votes[id]) return alert('Vote lock ho chuka hai.');
    const r = state.reports.find(x => String(x.id) === String(id));
    if (!r) return;
    state.votes[id] = type;
    if (type === 'like') {
      r.likes = (r.likes || 0) + 1;
      const key = String(id);
      if (!state.social.likesByPost[key]) state.social.likesByPost[key] = [];
      if (state.auth.userId && !state.social.likesByPost[key].includes(state.auth.userId)) {
        state.social.likesByPost[key].push(state.auth.userId);
      }
      if (supabaseClient && state.auth.userId) {
        await supabaseClient.from('post_likes').upsert({ post_id: key, user_id: state.auth.userId }, { onConflict: 'post_id,user_id' });
        await sendSocialNotification(resolveTargetAuthId(r.userId, r), 'like', key, '@' + state.user.id + ' ne aapki post ko like kiya.');
      }
    } else {
      r.dislikes = (r.dislikes || 0) + 1;
    }
    save(); renderFeed(); renderProfile();
    if (state.activePostId === id && !postModal.classList.contains('hidden')) renderPostModalActions(id);
  });
};

window.toggleSave = function (id) {
  id = decodeJsArg(id);
  requireAuth(() => {
    state.saved = state.saved.includes(id) ? state.saved.filter(x => x !== id) : [...state.saved, id];
    save(); renderFeed(); renderProfile();
    if (state.activePostId === id && !postModal.classList.contains('hidden')) renderPostModalActions(id);
  });
};

window.flagFalseInfo = function (reportId) {
  reportId = decodeJsArg(reportId);
  requireAuth(async () => {
    const r = state.reports.find(x => String(x.id) === String(reportId));
    if (!r) return;
    if (isOwnReport(r)) return alert('Apni khud ki report par report nahi laga sakte.');
    if (state.flaggedReports.includes(reportId)) return alert('Is report par report pehle hi submit ho chuki hai.');

    const rawReason = prompt('Report ka chhota sa description likho (mandatory, min 5 characters):', '');
    if (rawReason === null) return alert('Report cancel kar di gayi. Description zaroori hai.');
    const reason = rawReason.trim();
    if (reason.length < 5) return alert('Kripya kam se kam 5 characters ka description likho.');

    state.flaggedReports.push(reportId);
    r.flags = (r.flags || 0) + 1;
    const c = ensureCreator(r.userId, r.city, r.state);
    c.flags = (c.flags || 0) + 1;
    state.notifications.unshift({
      id: 'n' + Date.now(),
      reportId,
      userId: r.userId,
      area: r.area + ', ' + r.city,
      reason,
      createdAt: Date.now(),
      time: formatTimeAgo(Date.now()),
      read: false
    });
    if (supabaseClient && r.synced) {
      try {
        await supabaseClient.from('reports').update({ flags: r.flags }).eq('id', r.id);
      } catch {}
    }
    await sendSocialNotification(resolveTargetAuthId(r.userId, r), 'comment', r.id, 'Report on ' + r.area + ': ' + reason);
    save(); renderFeed(); renderProfile();
    if (state.activeCreatorId === r.userId) renderCreatorProfile(r.userId);
    if (state.activePostId === reportId && !postModal.classList.contains('hidden')) renderPostModalActions(reportId);
    alert('Report submit ho gayi.');
  });
};

window.shareReport = async function (id) {
  id = decodeJsArg(id);
  const url = getAuthRedirectUrl() + '#' + id;
  if (navigator.share) await navigator.share({ title: 'Akhiri Pukar', url }).catch(() => {});
  else { navigator.clipboard?.writeText(url); alert('Link copied'); }
};

function getOrCreatePostModalActionBar() {
  let bar = document.getElementById('postModalActions');
  if (bar) return bar;
  const descEl = document.getElementById('postModalDesc');
  if (!descEl) return null;
  bar = document.createElement('div');
  bar.id = 'postModalActions';
  bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;';
  descEl.insertAdjacentElement('afterend', bar);
  return bar;
}

function renderPostModalActions(id) {
  const r = state.reports.find(x => String(x.id) === String(id));
  const bar = getOrCreatePostModalActionBar();
  if (!r || !bar) return;
  const v = state.votes[r.id];
  const isSaved = state.saved.includes(r.id);
  const isFlagged = state.flaggedReports.includes(r.id);
  const likesCount = getPostLikesCount(r);
  const commentsCount = getPostComments(r.id, r.comments).length;
  const argPostId = safeJsArg(r.id);

  bar.innerHTML =
    '<button type="button" class="rail-btn ' + (v === 'like' ? 'locked' : '') + '" onclick="castVote(decodeURIComponent(\'' + argPostId + '\'),\'like\')">👍 ' + likesCount + '</button>' +
    '<button type="button" class="rail-btn ' + (v === 'dislike' ? 'locked' : '') + '" onclick="castVote(decodeURIComponent(\'' + argPostId + '\'),\'dislike\')">👎 ' + (r.dislikes || 0) + '</button>' +
    '<button type="button" class="rail-btn" onclick="openComments(decodeURIComponent(\'' + argPostId + '\'))">💬 ' + commentsCount + '</button>' +
    '<button type="button" class="rail-btn ' + (isFlagged ? 'flagged' : '') + '" onclick="flagFalseInfo(decodeURIComponent(\'' + argPostId + '\'))">⚠ ' + (r.flags || 0) + '</button>' +
    '<button type="button" class="rail-btn" onclick="shareReport(decodeURIComponent(\'' + argPostId + '\'))">➤ Share</button>' +
    '<button type="button" class="rail-btn ' + (isSaved ? 'locked' : '') + '" onclick="toggleSave(decodeURIComponent(\'' + argPostId + '\'))">🔖 ' + (isSaved ? 'Saved' : 'Save') + '</button>';
}

window.openPostModal = function (id) {
  id = decodeJsArg(id);
  const r = state.reports.find(x => String(x.id) === String(id));
  if (!r) return;
  state.activePostId = r.id;
  const mediaUrl = safeUrl(r.mediaUrl) || FALLBACK_MEDIA;
  document.getElementById('postModalTitle').textContent = r.cat + ' • ' + getStatusInfo(r).label;
  document.getElementById('postModalMedia').innerHTML = inferMediaType(mediaUrl, r.mediaType) === 'video'
    ? '<video src="' + mediaUrl + '" controls playsinline></video>'
    : '<img src="' + mediaUrl + '" alt="report" />';
  document.getElementById('postModalMeta').textContent = '@' + r.userId + ' • ' + r.area + ', ' + r.city;
  document.getElementById('postModalDesc').textContent = r.desc;
  renderPostModalActions(r.id);

  const isOwn = isOwnReport(r);
  const resBtn = document.getElementById('toggleResolveBtn');
  const delBtn = document.getElementById('deletePostBtn');
  resBtn.classList.toggle('hidden', !isOwn);
  delBtn.classList.toggle('hidden', !isOwn);
  resBtn.textContent = r.resolved ? 'Reopen Report' : 'Mark as Resolved';
  postModal.classList.remove('hidden');
};

document.getElementById('closePostModal').onclick = () => postModal.classList.add('hidden');
document.getElementById('toggleResolveBtn').onclick = () => {
  const r = state.reports.find(x => String(x.id) === String(state.activePostId));
  if (!r || !isOwnReport(r)) return;
  r.resolved = !r.resolved;
  save(); renderFeed(); renderProfile(); openPostModal(r.id);
};
document.getElementById('deletePostBtn').onclick = async () => {
  const target = state.reports.find(x => String(x.id) === String(state.activePostId) && isOwnReport(x));
  if (!target) return;
  if (supabaseClient && state.auth.loggedIn && target.synced) {
    const query = supabaseClient.from('reports').delete();
    const { error } = target.ownerAuthId
      ? await query.eq('id', target.id).eq('user_id', target.ownerAuthId)
      : await query.eq('id', target.id);
    if (error) return alert('DB delete failed: ' + error.message);
  }
  state.reports = state.reports.filter(x => String(x.id) !== String(target.id));
  state.saved = state.saved.filter(x => String(x) !== String(target.id));
  save(); postModal.classList.add('hidden'); renderFeed(); renderProfile();
};

function renderCommentsList(id) {
  const r = state.reports.find(x => String(x.id) === String(id));
  const list = getPostComments(id, r ? r.comments : []);
  document.getElementById('commentList').innerHTML = list.length
    ? list.map((c, idx) => {
        const ago = formatTimeAgo(c.createdAt, c.time || 'Just now');
        const own = isOwnComment(c);
        const argCid = safeJsArg(c.id || '');
        const delBtn = own
          ? '<button type="button" class="comment-del-btn" title="Delete comment" aria-label="Delete comment" onclick="deleteComment(decodeURIComponent(\'' + argCid + '\'), ' + idx + ')">' + getTrashIconSvg() + '</button>'
          : '';
        return (
          '<div class="comment">' +
            '<div class="comment-body">' +
              '<strong>' + escapeHtml(c.user) + ':</strong> ' + escapeHtml(c.text) +
              '<div class="comment-meta">' + escapeHtml(ago) + '</div>' +
            '</div>' +
            delBtn +
          '</div>'
        );
      }).join('')
    : '<div class="comment"><div class="comment-body">Pehla opinion likho.</div></div>';
}

window.deleteComment = async function (commentId, commentIndex) {
  commentId = decodeJsArg(commentId);
  const activeId = String(state.activeCommentId || '');
  const r = state.reports.find(x => String(x.id) === activeId);
  if (!r) return;

  const key = String(r.id);
  const cloudList = state.social.commentsByPost[key];
  const localList = Array.isArray(r.comments) ? r.comments : [];
  const targetList = Array.isArray(cloudList) ? cloudList : localList;
  const target = (commentId ? targetList.find(item => String(item.id) === commentId) : null) || targetList[commentIndex];
  if (!target || !isOwnComment(target)) return;

  if (!confirm('Kya aap apna yeh comment delete karna chahte hain?')) return;

  if (Array.isArray(state.social.commentsByPost[key])) {
    state.social.commentsByPost[key] = state.social.commentsByPost[key].filter(item => {
      if (commentId && item.id) return String(item.id) !== commentId;
      return item !== target;
    });
  }
  if (Array.isArray(r.comments)) {
    r.comments = r.comments.filter(item => {
      if (commentId && item.id) return String(item.id) !== commentId;
      return item !== target;
    });
  }

  save();
  renderCommentsList(r.id);
  renderFeed();
  if (state.activePostId === r.id && !postModal.classList.contains('hidden')) renderPostModalActions(r.id);

  if (supabaseClient && state.auth.loggedIn && state.auth.userId && target.id) {
    try {
      await supabaseClient.from('post_comments').delete().eq('id', target.id).eq('user_id', state.auth.userId);
    } catch {}
  }
};

window.openComments = function (id) {
  id = decodeJsArg(id);
  requireAuth(async () => {
    state.activeCommentId = id;
    renderCommentsList(id);
    commentModal.classList.remove('hidden');
    await hydrateSocialFromSupabase();
    renderCommentsList(id);
  });
};
document.getElementById('closeComment').onclick = () => commentModal.classList.add('hidden');

document.getElementById('commentForm').onsubmit = async e => {
  e.preventDefault();
  const activeId = String(state.activeCommentId || '');
  const r = state.reports.find(x => String(x.id) === activeId);
  if (!r) return alert('Post nahi mili, modal band karke dobara try karo.');

  const text = commentInput.value.trim();
  if (!text) return;

  if (!Array.isArray(r.comments)) r.comments = [];
  const author = state.user.id || state.auth.email || 'user';
  const nowTs = Date.now();
  const entry = {
    id: 'c_' + nowTs + '_' + Math.random().toString(36).slice(2, 6),
    userId: state.auth.userId || '',
    user: author,
    text,
    createdAt: nowTs,
    time: formatTimeAgo(nowTs)
  };
  r.comments.push(entry);

  const key = String(r.id);
  if (!Array.isArray(state.social.commentsByPost[key])) state.social.commentsByPost[key] = [];
  state.social.commentsByPost[key].push(entry);

  commentInput.value = '';
  save();
  renderCommentsList(r.id);
  renderFeed();
  if (state.activePostId === r.id && !postModal.classList.contains('hidden')) renderPostModalActions(r.id);

  if (supabaseClient && state.auth.loggedIn && state.auth.userId) {
    try {
      const { data, error } = await supabaseClient.from('post_comments').insert({
        post_id: key,
        user_id: state.auth.userId,
        author_username: author,
        body: text
      }).select('id').maybeSingle();
      if (error) {
        console.warn('Comment sync failed:', error.message);
      } else {
        if (data?.id) entry.id = data.id;
        save();
        await sendSocialNotification(
          resolveTargetAuthId(r.userId, r),
          'comment',
          key,
          '@' + author + ' ne comment kiya: "' + text + '"'
        );
      }
    } catch (err) {
      console.warn('Comment error:', err);
    }
  }
};

function renderNotifs() {
  const el = document.getElementById('notifList');
  el.innerHTML = state.notifications.length
    ? state.notifications.map(n => {
        const ago = formatTimeAgo(n.createdAt, n.time || 'Just now');
        return '<div class="notif-item ' + (n.read ? 'read' : '') + '"><strong>' + escapeHtml(n.area || 'Activity') + ':</strong> @' + escapeHtml(n.userId) + '<div style="margin-top:4px;">' + escapeHtml(n.reason) + '</div><div class="notif-meta">' + escapeHtml(ago) + ' • ' + (n.read ? 'Read' : 'Unread') + '</div></div>';
      }).join('')
    : '<div class="notif-item read">Koi notification nahi hai.</div>';
}
document.getElementById('openNotifBtn').onclick = async () => {
  renderNotifs();
  notifModal.classList.remove('hidden');
  await hydrateSocialFromSupabase();
  renderNotifs();
};
document.getElementById('closeNotif').onclick = () => notifModal.classList.add('hidden');
document.getElementById('markAllReadBtn').onclick = async () => {
  state.notifications.forEach(n => { n.read = true; });
  if (supabaseClient && state.auth.loggedIn && state.auth.userId) {
    await supabaseClient.from('notifications').update({ is_read: true }).eq('recipient_id', state.auth.userId).eq('is_read', false);
  }
  save(); renderNotifs(); renderNotifBadge();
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

function stopCamera() {
  if (state.recTimer) { clearInterval(state.recTimer); state.recTimer = null; }
  state.recSeconds = 0;
  const recStatus = document.getElementById('camRecStatus');
  if (recStatus) { recStatus.textContent = ''; recStatus.classList.add('hidden'); }
  if (state.mediaRecorder && state.mediaRecorder.state !== 'inactive') { try { state.mediaRecorder.stop(); } catch {} }
  state.mediaRecorder = null;
  if (state.camStream) { state.camStream.getTracks().forEach(t => t.stop()); state.camStream = null; }
  liveCamBox.classList.add('hidden');
}

function setPreview(url, type, label, isLive) {
  state.mediaUrl = url;
  state.mediaType = type;
  state.mediaIsLive = !!isLive;
  fileStatus.textContent = label;
  mediaPreviewBox.classList.remove('hidden');
  const safe = safeUrl(url);
  mediaPreviewBox.innerHTML = type === 'video'
    ? '<video src="' + safe + '" controls muted playsinline></video>'
    : '<img src="' + safe + '" alt="preview" />';
}

const openUploadView = () => requireAuth(() => { uploadPage.classList.remove('hidden'); requestCurrentLocation('upload'); });
document.getElementById('openUpload').onclick = openUploadView;
document.getElementById('openUploadFromProfile').onclick = openUploadView;
document.getElementById('closeUpload').onclick = () => { stopCamera(); uploadPage.classList.add('hidden'); };

document.getElementById('openProfile').onclick = () => requireAuth(() => { renderProfile(); profilePage.classList.remove('hidden'); }, true);
document.getElementById('closeProfile').onclick = () => profilePage.classList.add('hidden');
document.getElementById('closeCreator').onclick = () => { creatorPage.classList.add('hidden'); state.activeCreatorId = null; };
document.getElementById('creatorFollowBtn').onclick = () => { if (state.activeCreatorId) toggleFollow(state.activeCreatorId, resolveTargetAuthId(state.activeCreatorId)); };
document.getElementById('creatorFlagBtn').onclick = () => { const latest = state.reports.find(r => r.userId === state.activeCreatorId); if (latest) flagFalseInfo(latest.id); };

document.getElementById('tabUploadsGrid').onclick = function () { state.pMode = 'uploads'; this.classList.add('active'); document.getElementById('tabSavedGrid').classList.remove('active'); renderProfile(); };
document.getElementById('tabSavedGrid').onclick = function () { state.pMode = 'saved'; this.classList.add('active'); document.getElementById('tabUploadsGrid').classList.remove('active'); renderProfile(); };

const openEditModal = () => {
  const u = state.user;
  eHandle.value = u.id;
  eName.value = u.name;
  eAge.value = u.age;
  eState.value = u.state === 'State' ? '' : u.state;
  eCity.value = u.city === 'City' ? '' : u.city;
  if (eArea) eArea.value = '';
  eNote.value = u.note || '';
  eBio.value = u.bio || '';
  setLocStatus(document.querySelector('.loc-picker[data-loc-scope="profile"]'), '', false);
  document.getElementById('modalLogoutBtn').textContent = state.auth.loggedIn ? 'Logout' : 'Gmail Login';
  editModal.classList.remove('hidden');
};
document.getElementById('openEditProfile').onclick = openEditModal;
document.getElementById('openEditFromTop').onclick = openEditModal;
document.getElementById('closeEdit').onclick = () => editModal.classList.add('hidden');

async function syncProfileToSupabase(profile) {
  if (!supabaseClient || !state.auth.loggedIn) return;
  try {
    const uid = state.auth.userId || (await supabaseClient.auth.getSession())?.data?.session?.user?.id;
    if (!uid) return;
    const { error } = await supabaseClient.from('profiles').upsert({
      id: uid,
      email: state.auth.email || '',
      username: profile.id,
      name: profile.name,
      age: String(profile.age || '00'),
      city: profile.city || 'City',
      state: profile.state || 'State',
      note: profile.note || '',
      bio: profile.bio || '',
      avatar: profile.avatar || ''
    }, { onConflict: 'id' });
    if (error && (error.code === '23505' || /duplicate|unique/i.test(error.message || ''))) {
      const suggestion = suggestUsername(profile.id);
      alert('Yeh username pehle se kisi aur ka hai. Suggested username: ' + suggestion);
      if (eHandle) { eHandle.value = suggestion; eHandle.focus(); }
      editModal.classList.remove('hidden');
    }
  } catch {}
}

async function loadProfileFromSupabase(userId, email) {
  if (!supabaseClient || !userId) return;
  try {
    const { data, error } = await supabaseClient
      .from('profiles')
      .select('id, email, username, name, age, city, state, note, bio, avatar')
      .eq('id', userId)
      .maybeSingle();
    if (error || !data) return;
    const localCached = email ? loadUserProfile(email) : DEFAULT_USER;
    const merged = {
      ...DEFAULT_USER,
      ...localCached,
      id: data.username || localCached.id || DEFAULT_USER.id,
      name: data.name || localCached.name || DEFAULT_USER.name,
      age: data.age || localCached.age || DEFAULT_USER.age,
      city: data.city || localCached.city || DEFAULT_USER.city,
      state: data.state || localCached.state || DEFAULT_USER.state,
      note: data.note ?? localCached.note ?? DEFAULT_USER.note,
      bio: data.bio ?? localCached.bio ?? '',
      avatar: data.avatar || localCached.avatar || ''
    };
    state.user = merged;
    if (email) saveUserProfile(email, merged);
    save();
    renderTopBar();
    renderFeed();
    if (!profilePage.classList.contains('hidden')) renderProfile();
  } catch {}
}

document.getElementById('editForm').onsubmit = async e => {
  e.preventDefault();
  const handle = eHandle.value.trim();
  if (!isValidUsername(handle)) return alert('Invalid username (3-24 chars: a-z, 0-9, _, .)');

  const available = await isUsernameAvailable(handle, state.auth.userId);
  if (!available) {
    const suggestion = suggestUsername(handle);
    const pick = confirm('"' + handle + '" username pehle se liya gaya hai. Kya aap "' + suggestion + '" use karna chahte hain? (Cancel dabakar apni marzi ka unique username likhein)');
    if (pick) {
      eHandle.value = suggestion;
    } else {
      eHandle.focus();
    }
    return;
  }

  const oldId = state.user.id;
  state.user = {
    ...state.user,
    id: handle,
    name: eName.value.trim(),
    age: String(eAge.value).trim() || '00',
    city: eCity.value.trim() || 'City',
    state: eState.value.trim() || 'State',
    note: eNote.value.trim(),
    bio: eBio.value.trim()
  };
  if (oldId !== handle) state.reports.forEach(r => { if (isOwnReport(r)) r.userId = handle; });
  save();
  await syncProfileToSupabase(state.user);
  editModal.classList.add('hidden');
  renderProfile();
  renderFeed();
};

document.getElementById('quickAvatarBtn').onclick = () => document.getElementById('avatarFileInput').click();
document.getElementById('avatarFileInput').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const reader = new FileReader();
  reader.onload = ev => { state.user.avatar = ev.target.result; save(); syncProfileToSupabase(state.user); renderProfile(); renderFeed(); };
  reader.readAsDataURL(f);
};

document.getElementById('fileInput').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  stopCamera();
  const type = f.type.startsWith('video') ? 'video' : 'image';
  const reader = new FileReader();
  reader.onload = ev => setPreview(ev.target.result, type, f.name, false);
  reader.readAsDataURL(f);
};

document.getElementById('liveCaptureBtn').onclick = async () => {
  if (!navigator.mediaDevices?.getUserMedia) return alert('Live camera supported nahi hai.');
  try {
    stopCamera();
    state.camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: true });
    liveVideo.srcObject = state.camStream;
    liveCamBox.classList.remove('hidden');
  } catch {
    alert('Camera permission allow karein.');
  }
};

document.getElementById('snapPhotoBtn').onclick = () => {
  const canvas = document.createElement('canvas');
  canvas.width = liveVideo.videoWidth || 720; canvas.height = liveVideo.videoHeight || 1280;
  canvas.getContext('2d').drawImage(liveVideo, 0, 0, canvas.width, canvas.height);
  stopCamera(); setPreview(canvas.toDataURL('image/jpeg', 0.85), 'image', 'Live captured photo', true);
};

document.getElementById('stopCamBtn').onclick = stopCamera;

async function uploadMediaIfNeeded(dataUrl, mediaType, ownerKey) {
  if (!dataUrl || !dataUrl.startsWith('data:') || !supabaseClient) return dataUrl;
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const isVideo = mediaType === 'video' || blob.type.startsWith('video/');
    const ext = isVideo ? (blob.type.includes('mp4') ? 'mp4' : 'webm') : (blob.type.includes('png') ? 'png' : 'jpg');
    const safeOwner = (ownerKey || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filePath = safeOwner + '/' + Date.now() + '_' + Math.random().toString(36).slice(2, 7) + '.' + ext;
    const { error } = await supabaseClient.storage.from(MEDIA_BUCKET).upload(filePath, blob, { contentType: blob.type || 'image/jpeg', upsert: false });
    if (error) return dataUrl;
    const { data } = supabaseClient.storage.from(MEDIA_BUCKET).getPublicUrl(filePath);
    return data?.publicUrl || dataUrl;
  } catch { return dataUrl; }
}

document.getElementById('uploadForm').onsubmit = async e => {
  e.preventDefault();
  const stateVal = stateInput.value.trim();
  const cityVal = cityInput.value.trim();
  const areaVal = areaInput.value.trim();
  if (!stateVal || !cityVal || !areaVal) return alert('State, City aur Area/Location bharo.');
  stopCamera();
  const submitBtn = e.target.querySelector('button[type="submit"]');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Uploading...'; }
  const uploadedUrl = await uploadMediaIfNeeded(state.mediaUrl, state.mediaType, state.auth.userId || state.user.id);
  const newReport = {
    id: 'r' + Date.now(),
    userId: state.user.id,
    ownerAuthId: state.auth.userId || '',
    area: areaVal,
    city: cityVal,
    state: stateVal,
    cat: catInput.value,
    desc: descInput.value.trim(),
    mediaUrl: uploadedUrl,
    mediaType: inferMediaType(uploadedUrl, state.mediaType),
    isLiveCapture: !!state.mediaIsLive,
    synced: false,
    createdAt: Date.now(),
    likes: 0, dislikes: 0, flags: 0, resolved: false, comments: []
  };
  state.reports.unshift(newReport);
  save();
  if (supabaseClient && state.auth.loggedIn) {
    const { data, error } = await supabaseClient.from('reports').insert({
      user_id: state.auth.userId || null,
      user_handle: newReport.userId,
      area: newReport.area,
      city: newReport.city,
      state: newReport.state,
      category: newReport.cat,
      description: newReport.desc,
      media_url: newReport.mediaUrl,
      media_type: newReport.mediaType,
      is_live_capture: newReport.isLiveCapture,
      resolved: false
    }).select().single();
    if (!error && data?.id) { newReport.id = String(data.id); newReport.synced = true; save(); }
  }
  if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Submit Report'; }
  uploadPage.classList.add('hidden');
  e.target.reset();
  renderFeed(); renderProfile();
};

document.getElementById('closeAuth').onclick = () => { state.pendingAuthAction = null; state.openProfileAfterAuth = false; authPage.classList.add('hidden'); };
document.getElementById('guestContinueBtn').onclick = () => { state.pendingAuthAction = null; state.openProfileAfterAuth = false; authPage.classList.add('hidden'); };
document.getElementById('googleLoginBtn').onclick = async () => {
  if (!supabaseClient) return alert('Supabase auth configured nahi hai.');
  const { error } = await supabaseClient.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: getAuthRedirectUrl() } });
  if (error) alert(error.message);
};
document.getElementById('emailAuthForm').onsubmit = async e => {
  e.preventDefault();
  const email = document.getElementById('authEmail').value.trim().toLowerCase();
  const password = document.getElementById('authPass').value;
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) return alert('Login failed: ' + error.message);
  if (data.session?.user) await completeLoginSuccess(data.session.user.email || email, 'email', data.session.user.id || '');
};
document.getElementById('emailSignupBtn').onclick = async () => {
  const email = document.getElementById('authEmail').value.trim().toLowerCase();
  const password = document.getElementById('authPass').value;
  const { data, error } = await supabaseClient.auth.signUp({ email, password, options: { emailRedirectTo: getAuthRedirectUrl() } });
  if (error) return alert('Sign up failed: ' + error.message);
  if (data.session?.user) await completeLoginSuccess(data.session.user.email || email, 'email', data.session.user.id || '');
  else { authPage.classList.add('hidden'); alert('Verification email check karo.'); }
};
document.getElementById('modalLogoutBtn').onclick = async () => {
  if (!state.auth.loggedIn) { editModal.classList.add('hidden'); profilePage.classList.add('hidden'); authPage.classList.remove('hidden'); return; }
  if (supabaseClient && state.auth.provider !== 'guest') await supabaseClient.auth.signOut().catch(() => {});
  state.auth = { loggedIn: false, provider: 'guest', email: '', userId: '' };
  state.user = { ...DEFAULT_USER };
  save(); editModal.classList.add('hidden'); profilePage.classList.add('hidden'); renderTopBar(); renderFeed(); authPage.classList.remove('hidden');
};

async function hydrateSocialFromSupabase() {
  if (!supabaseClient || isHydratingSocial) return;
  isHydratingSocial = true;
  try {
    const { data: profiles } = await supabaseClient.from('profiles').select('id, username, name, city, state');
    if (Array.isArray(profiles)) {
      const map = {};
      profiles.forEach(p => {
        if (p.username) map[p.username.toLowerCase()] = p.id;
        const c = ensureCreator(p.username || p.id, p.city || 'City', p.state || 'State');
        c.name = p.name || c.name; c.city = p.city || c.city; c.state = p.state || c.state;
      });
      state.social.handleToAuthId = map;
    }
    const { data: follows } = await supabaseClient.from('follows').select('follower_id, following_id');
    if (Array.isArray(follows)) {
      const followersMap = {}, followingList = [];
      follows.forEach(row => {
        if (!followersMap[row.following_id]) followersMap[row.following_id] = [];
        if (!followersMap[row.following_id].includes(row.follower_id)) followersMap[row.following_id].push(row.follower_id);
        if (state.auth.userId && row.follower_id === state.auth.userId) followingList.push(row.following_id);
      });
      state.social.followersByAuthId = followersMap;
      state.social.followingAuthIds = followingList;
    }
    const { data: likes } = await supabaseClient.from('post_likes').select('post_id, user_id');
    if (Array.isArray(likes)) {
      const likesMap = {};
      likes.forEach(row => {
        const key = String(row.post_id);
        if (!likesMap[key]) likesMap[key] = [];
        if (!likesMap[key].includes(row.user_id)) likesMap[key].push(row.user_id);
        if (state.auth.userId && row.user_id === state.auth.userId) state.votes[key] = 'like';
      });
      state.social.likesByPost = likesMap;
    }
    const { data: comments } = await supabaseClient.from('post_comments').select('id, post_id, user_id, author_username, body, created_at').order('created_at', { ascending: true });
    if (Array.isArray(comments)) {
      const commentsMap = {};
      comments.forEach(row => {
        const key = String(row.post_id);
        if (!commentsMap[key]) commentsMap[key] = [];
        const createdTs = row.created_at ? Date.parse(row.created_at) : Date.now();
        commentsMap[key].push({
          id: row.id,
          userId: row.user_id || '',
          user: row.author_username || 'user',
          text: row.body,
          createdAt: createdTs,
          time: formatTimeAgo(createdTs)
        });
      });
      state.social.commentsByPost = commentsMap;
    }
    if (state.auth.loggedIn && state.auth.userId) {
      const { data: notifs } = await supabaseClient.from('notifications').select('id, actor_username, type, post_id, message, is_read, created_at').eq('recipient_id', state.auth.userId).order('created_at', { ascending: false }).limit(50);
      if (Array.isArray(notifs)) {
        const cloudNotifs = notifs.map(n => {
          const createdTs = n.created_at ? Date.parse(n.created_at) : Date.now();
          return {
            id: n.id,
            userId: n.actor_username || 'user',
            area: n.type === 'follow' ? 'New Follower' : (n.type === 'like' ? 'Post Like' : 'New Comment'),
            reason: n.message || '',
            createdAt: createdTs,
            time: formatTimeAgo(createdTs),
            read: !!n.is_read,
            fromCloud: true
          };
        });
        state.notifications = [...cloudNotifs, ...state.notifications.filter(x => !x.fromCloud)];
      }
    }
    save(); renderTopBar(); renderFeed();
    if (!profilePage.classList.contains('hidden')) renderProfile();
    if (!creatorPage.classList.contains('hidden') && state.activeCreatorId) renderCreatorProfile(state.activeCreatorId);
  } catch {} finally { isHydratingSocial = false; }
}

async function fetchSharedReports() {
  if (!supabaseClient) return;
  try {
    const { data, error } = await supabaseClient.from('reports').select('*').order('created_at', { ascending: false }).limit(100);
    if (error || !Array.isArray(data)) return;
    const mapped = data.map(row => ({
      id: String(row.id),
      userId: row.user_handle || row.user_id || 'new_user',
      ownerAuthId: row.user_id || '',
      area: row.area || 'Local Area',
      city: row.city || 'City',
      state: row.state || 'State',
      cat: row.category || 'Other',
      desc: row.description || '',
      mediaUrl: safeUrl(row.media_url) || FALLBACK_MEDIA,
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
    const mappedIds = new Set(mapped.map(m => m.id));
    state.reports = [...state.reports.filter(r => !r.synced && !mappedIds.has(r.id)), ...mapped];
    save(); renderFeed();
    await hydrateSocialFromSupabase();
  } catch {}
}

async function completeLoginSuccess(email, provider, userId) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  state.auth = { loggedIn: true, provider: provider || 'email', email: normalizedEmail, userId: userId || '' };
  state.user = { ...DEFAULT_USER, ...loadUserProfile(normalizedEmail) };
  save(); authPage.classList.add('hidden'); renderTopBar(); renderFeed();
  await loadProfileFromSupabase(userId, normalizedEmail);
  await fetchSharedReports();
  if (state.openProfileAfterAuth) { renderProfile(); profilePage.classList.remove('hidden'); }
  const pending = state.pendingAuthAction;
  state.pendingAuthAction = null; state.openProfileAfterAuth = false;
  if (typeof pending === 'function') pending();
}

async function initSupabaseAuth() {
  if (!supabaseClient) return;
  const { data } = await supabaseClient.auth.getSession();
  if (data.session?.user) {
    state.auth = { loggedIn: true, provider: data.session.user.app_metadata?.provider || 'email', email: (data.session.user.email || '').toLowerCase(), userId: data.session.user.id || '' };
    state.user = { ...DEFAULT_USER, ...loadUserProfile(state.auth.email) };
    save();
    await loadProfileFromSupabase(state.auth.userId, state.auth.email);
  }
  await fetchSharedReports();
}

/* Location Picker (State + City Autocomplete + GPS) */
const INDIA_LOCATIONS = {
  'Bihar': ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Purnia', 'Darbhanga', 'Bihar Sharif', 'Arrah', 'Begusarai', 'Katihar', 'Munger', 'Chapra', 'Danapur'],
  'Jharkhand': ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Hazaribagh', 'Deoghar'],
  'Uttar Pradesh': ['Lucknow', 'Varanasi', 'Noida', 'Ghaziabad', 'Kanpur', 'Agra', 'Prayagraj', 'Gorakhpur'],
  'West Bengal': ['Kolkata', 'Howrah', 'Siliguri', 'Darjeeling', 'Durgapur', 'Asansol'],
  'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane'],
  'Delhi': ['New Delhi', 'Dwarka', 'Rohini', 'Saket'],
  'Karnataka': ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli'],
  'Rajasthan': ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota'],
  'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot']
};

function rankPrefixMatches(list, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return list.slice(0, 25);
  const starts = list.filter(item => item.toLowerCase().startsWith(q));
  const includes = list.filter(item => !item.toLowerCase().startsWith(q) && item.toLowerCase().includes(q));
  return [...starts, ...includes].slice(0, 25);
}

function getCitiesForState(stateName) {
  const key = Object.keys(INDIA_LOCATIONS).find(k => k.toLowerCase() === String(stateName || '').trim().toLowerCase());
  return key ? INDIA_LOCATIONS[key] : Object.values(INDIA_LOCATIONS).flat();
}

function setLocStatus(picker, msg, isWarn) {
  const el = picker?.querySelector('.loc-status');
  if (!el) return;
  if (!msg) { el.classList.add('hidden'); el.textContent = ''; return; }
  el.textContent = msg;
  el.style.color = isWarn ? '#fde68a' : '#94a3b8';
  el.classList.remove('hidden');
}

function renderDropdown(input, dropdown, items, onPick) {
  if (!items.length) { dropdown.classList.add('hidden'); return; }
  dropdown.innerHTML = items.map((item, i) =>
    '<div class="loc-option ' + (i === 0 ? 'active' : '') + '" data-val="' + escapeHtml(item) + '">' + escapeHtml(item) + '</div>'
  ).join('');
  dropdown.classList.remove('hidden');
  dropdown.querySelectorAll('.loc-option').forEach(opt => {
    opt.onmousedown = e => {
      e.preventDefault();
      input.value = opt.dataset.val;
      dropdown.classList.add('hidden');
      if (typeof onPick === 'function') onPick(opt.dataset.val);
    };
  });
}

function placeCaretAtStart(input) {
  requestAnimationFrame(() => {
    try { input.setSelectionRange(0, 0); } catch {}
  });
}

async function queryGeoPermission() {
  try {
    if (!navigator.permissions?.query) return 'prompt';
    const st = await navigator.permissions.query({ name: 'geolocation' });
    return st.state;
  } catch {
    return 'prompt';
  }
}

async function requestCurrentLocation(scope) {
  const picker = document.querySelector('.loc-picker[data-loc-scope="' + scope + '"]');
  const btn = picker?.querySelector('[data-gps-trigger]');
  const areaEl = scope === 'upload' ? areaInput : eArea;
  const cityEl = scope === 'upload' ? cityInput : eCity;
  const stateEl = scope === 'upload' ? stateInput : eState;

  if (!window.isSecureContext) {
    setLocStatus(picker, 'HTTPS zaroori hai (SecureContext: false). https:// URL par kholo.', true);
    return;
  }

  if (!navigator.geolocation) {
    setLocStatus(picker, 'Is device mein GPS supported nahi hai.', true);
    return;
  }

  const perm = await queryGeoPermission();
  if (btn) btn.classList.add('loading');
  if (scope === 'upload') {
    state.locationLocked = false;
    dupWarning?.classList.add('hidden');
    if (areaEl) areaEl.value = 'Detecting area...';
  } else {
    setLocStatus(
      picker,
      perm === 'denied'
        ? 'Location blocked dikh raha hai; retry/browser permission check ho rahi hai...'
        : (perm === 'granted' ? 'Location auto-detect ho rahi hai...' : 'Location permission maangi ja rahi hai...'),
      false
    );
  }

  navigator.geolocation.getCurrentPosition(
    async pos => {
      try {
        const { latitude, longitude } = pos.coords;
        const res = await fetch('https://nominatim.openstreetmap.org/reverse?lat=' + latitude + '&lon=' + longitude + '&zoom=16&addressdetails=1&format=json&accept-language=en');
        const d = await res.json();
        const a = d.address || {};
        const detectedArea = a.suburb || a.neighbourhood || a.quarter || a.residential || a.town || a.village || 'Local Area';
        const detectedCity = a.city || a.county || a.state_district || (cityEl?.value && cityEl.value !== 'City' ? cityEl.value : 'City');
        const detectedState = a.state || (stateEl?.value && stateEl.value !== 'State' ? stateEl.value : 'State');

        if (areaEl) areaEl.value = detectedArea;
        if (cityEl) cityEl.value = detectedCity;
        if (stateEl) stateEl.value = detectedState;
        if (scope === 'upload') state.locationLocked = true;
        setLocStatus(picker, 'Current location detect ho gayi.', false);
      } catch {
        if (scope === 'upload' && areaEl) areaEl.value = 'Area verification failed';
        setLocStatus(picker, 'Address fetch nahi ho paya; State/City manually select karein.', true);
      } finally {
        if (btn) btn.classList.remove('loading');
      }
    },
    async err => {
      if (btn) btn.classList.remove('loading');
      const latestPerm = await queryGeoPermission();
      const code = err?.code ?? 0;
      if (scope === 'upload' && areaEl) areaEl.value = 'Allow GPS to verify area';
      if (code === 1 || latestPerm === 'denied') {
        setLocStatus(
          picker,
          'Location blocked/denied (code ' + code + ', secure=' + window.isSecureContext + '). Browser/App Settings > Site permissions > Location se Allow karein.',
          true
        );
      } else {
        setLocStatus(
          picker,
          'GPS error (code ' + code + ', secure=' + window.isSecureContext + '). Dubara tap karein ya State/City chunein.',
          true
        );
      }
    },
    { enableHighAccuracy: false, timeout: 12000, maximumAge: perm === 'granted' ? 60000 : 0 }
  );
}

function initLocationPickers() {
  document.querySelectorAll('.loc-picker').forEach(picker => {
    const scope = picker.dataset.locScope;
    const stateEl = scope === 'upload' ? stateInput : eState;
    const cityEl = scope === 'upload' ? cityInput : eCity;
    const dropdowns = picker.querySelectorAll('.loc-dropdown');
    const stateDrop = dropdowns[0];
    const cityDrop = dropdowns[1];
    const gpsBtn = picker.querySelector('[data-gps-trigger]');

    const openStates = () => renderDropdown(stateEl, stateDrop, rankPrefixMatches(Object.keys(INDIA_LOCATIONS), stateEl.value), () => {
      cityEl.value = '';
      openCities();
      cityEl.focus();
      placeCaretAtStart(cityEl);
    });

    const openCities = () => {
      const pool = getCitiesForState(stateEl.value);
      renderDropdown(cityEl, cityDrop, rankPrefixMatches(pool, cityEl.value));
    };

    stateEl?.addEventListener('focus', openStates);
    stateEl?.addEventListener('input', openStates);
    cityEl?.addEventListener('focus', () => { placeCaretAtStart(cityEl); openCities(); });
    cityEl?.addEventListener('click', () => { placeCaretAtStart(cityEl); openCities(); });
    cityEl?.addEventListener('input', openCities);

    document.addEventListener('click', e => {
      if (!picker.contains(e.target)) {
        stateDrop?.classList.add('hidden');
        cityDrop?.classList.add('hidden');
      }
    });

    gpsBtn?.addEventListener('click', () => requestCurrentLocation(scope));
  });
}

(function () {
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

  async function refreshCurrentView(targetName, triggerBtn) {
    if (triggerBtn) triggerBtn.classList.add('spinning');
    try {
      if (state.auth.loggedIn && state.auth.userId) await loadProfileFromSupabase(state.auth.userId, state.auth.email);
      await fetchSharedReports();
      if (targetName === 'profile') renderProfile();
      else if (targetName === 'creator' && state.activeCreatorId) renderCreatorProfile(state.activeCreatorId);
      else renderFeed();
    } finally {
      if (triggerBtn) triggerBtn.classList.remove('spinning');
    }
  }

  function attachPullToRefresh(container, targetName) {
    if (!container) return;
    const indicator = ensurePtrIndicator(container);
    let startY = 0, pulling = false, isRefreshing = false;

    container.addEventListener('touchstart', e => {
      if (!isRefreshing && container.scrollTop <= 0 && e.touches.length === 1) {
        startY = e.touches[0].clientY;
        pulling = true;
      }
    }, { passive: true });

    container.addEventListener('touchmove', e => {
      if (!pulling || isRefreshing) return;
      const dy = e.touches[0].clientY - startY;
      if (dy > 18 && container.scrollTop <= 0 && indicator) {
        indicator.style.height = Math.min(72, dy * 0.45) + 'px';
        indicator.classList.add('active');
      }
    }, { passive: true });

    const finishPull = async e => {
      if (!pulling || isRefreshing) return;
      pulling = false;
      const endY = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientY : startY;
      if (endY - startY >= 65 && container.scrollTop <= 0) {
        isRefreshing = true;
        if (indicator) { indicator.style.height = ''; indicator.classList.add('refreshing'); }
        try { await refreshCurrentView(targetName); }
        finally {
          setTimeout(() => {
            isRefreshing = false;
            if (indicator) { indicator.classList.remove('refreshing', 'active'); indicator.style.height = '0px'; }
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

initLocationPickers();
renderFeed();
initSupabaseAuth();
