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
const gpsTextEl = document.getElementById('gpsText');
const shareLocationBtn = document.getElementById('shareLocationBtn');
const catInput = document.getElementById('catInput');
const descInput = document.getElementById('descInput');
const commentInput = document.getElementById('commentInput');
const eHandle = document.getElementById('eHandle');
const eName = document.getElementById('eName');
const eAge = document.getElementById('eAge');
const eCity = document.getElementById('eCity');
const eState = document.getElementById('eState');
const eNote = document.getElementById('eNote');
const eBio = document.getElementById('eBio');
const dupWarning = document.getElementById('dupWarning');

let videoObserver = null;
let isHydratingSocial = false;

function resetLocationInputs() {
  state.locationLocked = false;
  dupWarning?.classList.add('hidden');
  if (areaInput) areaInput.value = '';
  if (stateInput) stateInput.value = '';
  if (cityInput) cityInput.value = '';
  if (gpsTextEl) {
    gpsTextEl.textContent = 'Current location';
    gpsTextEl.classList.remove('verified');
  }
}

function requestCurrentLocation() {
  if (!navigator.geolocation) {
    if (gpsTextEl) gpsTextEl.textContent = 'GPS not supported • Enter State & City';
    return;
  }
  if (shareLocationBtn) shareLocationBtn.disabled = true;
  if (gpsTextEl) {
    gpsTextEl.textContent = 'Detecting current location...';
    gpsTextEl.classList.remove('verified');
  }
  navigator.geolocation.getCurrentPosition(
    async pos => {
      try {
        const { latitude, longitude } = pos.coords;
        const res = await fetch(
          'https://nominatim.openstreetmap.org/reverse?lat=' +
          latitude +
          '&lon=' +
          longitude +
          '&zoom=16&addressdetails=1&format=json&accept-language=en'
        );
        const d = await res.json();
        const a = d.address || {};
        const detectedArea = a.suburb || a.neighbourhood || a.quarter || a.residential || a.town || a.village || 'Local Area';
        const detectedCity = a.city || a.county || a.state_district || '';
        const detectedState = a.state || '';

        if (areaInput) areaInput.value = detectedArea;
        if (stateInput && detectedState && !stateInput.value.trim()) stateInput.value = detectedState;
        if (cityInput && detectedCity && !cityInput.value.trim()) cityInput.value = detectedCity;

        state.locationLocked = true;
        if (gpsTextEl) {
          gpsTextEl.textContent = detectedArea + (detectedCity ? ', ' + detectedCity : '');
          gpsTextEl.classList.add('verified');
        }
      } catch {
        if (gpsTextEl) gpsTextEl.textContent = 'Area verification failed • Enter State & City';
      } finally {
        if (shareLocationBtn) shareLocationBtn.disabled = false;
      }
    },
    err => {
      if (shareLocationBtn) shareLocationBtn.disabled = false;
      if (gpsTextEl) {
        gpsTextEl.textContent = err.code === err.PERMISSION_DENIED
          ? 'Permission denied • Enter State & City'
          : 'GPS unavailable • Enter State & City';
      }
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
  );
}

shareLocationBtn?.addEventListener('click', requestCurrentLocation);

function detectAreaOnly() {
  resetLocationInputs();
}
