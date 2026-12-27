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
  return escapeHtml(val).replace(/`/g, '&#96;');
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

const initialAuth = JSON.parse(localStorage.getItem('ap_auth_v6')) || {
  loggedIn: false,
  provider: 'guest',
  email: '',
  userId: ''
};
const initialUser = initialAuth.loggedIn && initialAuth.email
  ? loadUserProfile(initialAuth.email)
  : (JSON.parse(localStorage.getItem('ap_u_v6')) || { ...DEFAULT_USER });

const state = {
  tab: 'trend',
  pMode: 'uploads',
  isMuted: false,
  activeCommentId: null,
  activeCreatorId: null,
  activePostId: null,
  pendingAuthAction: null,
  openProfileAfterAuth: false,
  mediaUrl: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=720&q=80',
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
  creators: JSON.parse(localStorage.getItem('ap_c_v6')) || {
    USERS231: { id: 'USERS231', name: 'Civic Reporter 231', city: 'City', state: 'State', followers: 18, following: 6, flags: 0 }
  },
  followingIds: JSON.parse(localStorage.getItem('ap_f_v6')) || [],
  votes: JSON.parse(localStorage.getItem('ap_v_v6')) || {},
  saved: JSON.parse(localStorage.getItem('ap_s_v6')) || [],
  flaggedReports: JSON.parse(localStorage.getItem('ap_fl_v6')) || [],
  notifications: JSON.parse(localStorage.getItem('ap_n_v6')) || [],
  reports: JSON.parse(localStorage.getItem('ap_r_v6')) || [{
    id: 'r1',
    userId: 'USERS231',
    ownerAuthId: '',
    area: 'Main Road',
    city: 'City',
    state: 'State',
    cat: 'Cleanliness',
    desc: 'Main road ke paas kachra jama hai.',
    mediaUrl: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=720&q=80',
    mediaType: 'image',
    isLiveCapture: false,
    synced: true,
    createdAt: 1,
    likes: 12,
    dislikes: 1,
    flags: 0,
    resolved: false,
    comments: [{ user: 'local_user', text: 'Sahi report hai.' }]
  }],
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
  localStorage.setItem('ap_auth_v6', JSON.stringify(state.auth));
  localStorage.setItem('ap_u_v6', JSON.stringify(state.user));
  if (state.auth.loggedIn && state.auth.email) {
    saveUserProfile(state.auth.email, state.user);
  }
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
let realtimeSyncTimer = null;

function scheduleRealtimeSync(delay = 250) {
  if (realtimeSyncTimer) clearTimeout(realtimeSyncTimer);
  realtimeSyncTimer = setTimeout(async () => {
    await hydrateSocialFromSupabase();
    if (state.activeCommentId && !commentModal.classList.contains('hidden')) {
      renderCommentsList(state.activeCommentId);
    }
    if (!notifModal.classList.contains('hidden')) {
      renderNotifs();
    }
    if (state.activePostId && !postModal.classList.contains('hidden')) {
      renderPostModalActions(state.activePostId);
    }
  }, delay);
}

function subscribeRealtimeUpdates() {
  if (!supabaseClient) return;
  if (window.__akhiriPukarChannel) {
    supabaseClient.removeChannel(window.__akhiriPukarChannel);
    window.__akhiriPukarChannel = null;
  }

  const channel = supabaseClient
    .channel('akhiri-pukar-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, (payload) => {
      const row = payload.new;
      if (state.auth.userId && row && row.recipient_id && row.recipient_id !== state.auth.userId) return;
      scheduleRealtimeSync(150);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, () => {
      scheduleRealtimeSync(200);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'post_comments' }, () => {
      scheduleRealtimeSync(200);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'follows' }, () => {
      scheduleRealtimeSync(250);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => {
      fetchSharedReports();
    })
    .subscribe((status) => {
      console.log('Realtime status:', status);
    });

  window.__akhiriPukarChannel = channel;
}

function getAuthRedirectUrl() {
  return window.AKHIRI_CONFIG.siteUrl || `${location.origin}${location.pathname}`;
}

function isValidUsername(handle) {
  return /^[a-zA-Z0-9_.]{3,24}$/.test(handle);
}

function inferMediaType(url, explicitType) {
  if (explicitType === 'video' || explicitType === 'image') return explicitType;
  const clean = (url || '').toLowerCase();
  if (clean.startsWith('data:video/') || /\.(mp4|webm|mov|ogg|m4v)(\?|#|$)/.test(clean)) {
    return 'video';
  }
  return 'image';
}

function isOwnReport(r) {
  if (state.auth?.userId && r.ownerAuthId) {
    return r.ownerAuthId === state.auth.userId;
  }
  return r.userId === state.user.id;
}

function requireAuth(onAuthorized, openProfileAfter = false) {
  if (state.auth && state.auth.loggedIn) {
    return onAuthorized();
  }
  state.pendingAuthAction = onAuthorized;
  state.openProfileAfterAuth = openProfileAfter;
  authPage.classList.remove('hidden');
}

function resolveTargetAuthId(handle, reportObj = null) {
  if (reportObj && reportObj.ownerAuthId) return reportObj.ownerAuthId;
  const key = (handle || '').toLowerCase();
  return state.social.handleToAuthId[key] || '';
}

function getFollowerCountForHandle(handle, authId = '') {
  const uid = authId || resolveTargetAuthId(handle);
  if (uid && Array.isArray(state.social.followersByAuthId[uid])) {
    return state.social.followersByAuthId[uid].length;
  }
  return state.creators[handle]?.followers || 0;
}

function isFollowingHandle(handle, authId = '') {
  const uid = authId || resolveTargetAuthId(handle);
  if (uid && state.auth.userId) {
    return state.social.followingAuthIds.includes(uid);
  }
  return state.followingIds.includes(handle);
}

function getPostComments(postId, fallbackComments = []) {
  const cloudList = state.social.commentsByPost[String(postId)];
  if (Array.isArray(cloudList)) return cloudList;
  return Array.isArray(fallbackComments) ? fallbackComments : [];
}

function getPostLikesCount(r) {
  const cloudLikes = state.social.likesByPost[String(r.id)];
  if (Array.isArray(cloudLikes)) {
    return Math.max(Number(r.likes || 0), cloudLikes.length);
  }
  return Number(r.likes || 0);
}

function getSharedCredits(handle) {
  const userPosts = state.reports.filter(r => r.userId === handle);
  const likes = userPosts.reduce((acc, r) => acc + getPostLikesCount(r), 0);
  const comments = userPosts.reduce((acc, r) => acc + getPostComments(r.id, r.comments).length, 0);
  const flags = userPosts.reduce((acc, r) => acc + (r.flags || 0), 0);
  const followers = getFollowerCountForHandle(handle);
  return Math.max(0, userPosts.length * 10 + likes * 2 + comments * 3 + followers * 5 - flags * 4);
}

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
  } catch (err) {
    console.warn('Notification insert warning:', err);
  }
}

async function hydrateSocialFromSupabase() {
  if (!supabaseClient || isHydratingSocial) return;
  isHydratingSocial = true;
  try {
    const { data: profiles } = await supabaseClient
      .from('profiles')
      .select('id, username, name, city, state');
    if (Array.isArray(profiles)) {
      const map = {};
      profiles.forEach(p => {
        if (p.username) map[p.username.toLowerCase()] = p.id;
        const c = ensureCreator(p.username || p.id, p.city || 'City', p.state || 'State');
        c.name = p.name || c.name;
        c.city = p.city || c.city;
        c.state = p.state || c.state;
      });
      state.social.handleToAuthId = map;
    }

    const { data: follows } = await supabaseClient
      .from('follows')
      .select('follower_id, following_id');
    if (Array.isArray(follows)) {
      const followersMap = {};
      const followingList = [];
      follows.forEach(row => {
        if (!followersMap[row.following_id]) followersMap[row.following_id] = [];
        if (!followersMap[row.following_id].includes(row.follower_id)) {
          followersMap[row.following_id].push(row.follower_id);
        }
        if (state.auth.userId && row.follower_id === state.auth.userId) {
          followingList.push(row.following_id);
        }
      });
      state.social.followersByAuthId = followersMap;
      state.social.followingAuthIds = followingList;

      if (state.auth.userId) {
        state.user.followers = (followersMap[state.auth.userId] || []).length;
        state.user.following = followingList.length;
        state.followingIds = Object.entries(state.social.handleToAuthId)
          .filter(([, uid]) => followingList.includes(uid))
          .map(([handle]) => handle);
      }

      Object.entries(state.social.handleToAuthId).forEach(([handle, uid]) => {
        const c = ensureCreator(handle);
        c.followers = (followersMap[uid] || []).length;
      });
    }

    const { data: likes } = await supabaseClient
      .from('post_likes')
      .select('post_id, user_id');
    if (Array.isArray(likes)) {
      const likesMap = {};
      likes.forEach(row => {
        const key = String(row.post_id);
        if (!likesMap[key]) likesMap[key] = [];
        if (!likesMap[key].includes(row.user_id)) {
          likesMap[key].push(row.user_id);
        }
        if (state.auth.userId && row.user_id === state.auth.userId) {
          state.votes[key] = 'like';
        }
      });
      state.social.likesByPost = likesMap;
    }

    const { data: comments } = await supabaseClient
      .from('post_comments')
      .select('id, post_id, user_id, author_username, body, created_at')
      .order('created_at', { ascending: true });
    if (Array.isArray(comments)) {
      const commentsMap = {};
      comments.forEach(row => {
        const key = String(row.post_id);
        if (!commentsMap[key]) commentsMap[key] = [];
        commentsMap[key].push({
          id: row.id,
          user: row.author_username || 'user',
          text: row.body,
          createdAt: row.created_at
        });
      });
      state.social.commentsByPost = commentsMap;
    }

    if (state.auth.loggedIn && state.auth.userId) {
      const { data: notifs } = await supabaseClient
        .from('notifications')
        .select('id, actor_username, type, post_id, message, is_read, created_at')
        .eq('recipient_id', state.auth.userId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (Array.isArray(notifs)) {
        const cloudNotifs = notifs.map(n => ({
          id: n.id,
          userId: n.actor_username || 'user',
          type: n.type,
          postId: n.post_id,
          area: n.type === 'follow' ? 'New Follower' : (n.type === 'like' ? 'Post Like' : 'New Comment'),
          reason: n.message || `${n.actor_username || 'Someone'} interacted with you.`,
          time: n.created_at ? new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
          read: !!n.is_read,
          fromCloud: true
        }));
        const localAlerts = state.notifications.filter(x => !x.fromCloud);
        state.notifications = [...cloudNotifs, ...localAlerts];
      }
    }

    save();
    renderTopBar();
    renderFeed();
    if (!profilePage.classList.contains('hidden')) renderProfile();
    if (!creatorPage.classList.contains('hidden') && state.activeCreatorId) {
      renderCreatorProfile(state.activeCreatorId);
    }
  } catch (err) {
    console.warn('Social hydrate warning:', err);
  } finally {
    isHydratingSocial = false;
  }
}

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
    if (error) console.warn('Profile sync warning:', error.message);
  } catch (err) {
    console.warn('Profile sync error:', err);
  }
}

async function hydrateProfileFromSupabase(uid, email) {
  if (!supabaseClient || !uid) return;
  try {
    const { data, error } = await supabaseClient
      .from('profiles')
      .select('id, username, name, age, city, state, note, bio, avatar')
      .eq('id', uid)
      .maybeSingle();

    const local = loadUserProfile(email);
    if (!error && data) {
      const merged = {
        ...DEFAULT_USER,
        ...local,
        id: data.username || local.id || DEFAULT_USER.id,
        name: data.name || local.name || DEFAULT_USER.name,
        age: data.age || local.age || DEFAULT_USER.age,
        city: data.city || local.city || DEFAULT_USER.city,
        state: data.state || local.state || DEFAULT_USER.state,
        note: data.note ?? local.note ?? DEFAULT_USER.note,
        bio: data.bio ?? local.bio ?? '',
        avatar: data.avatar || local.avatar || ''
      };
      state.user = merged;
      saveUserProfile(email, merged);
      save();
      renderTopBar();
      if (!profilePage.classList.contains('hidden')) renderProfile();
    } else if (local.id !== DEFAULT_USER.id || local.name !== DEFAULT_USER.name) {
      await syncProfileToSupabase(local);
    }
  } catch (err) {
    console.warn('Profile hydrate error:', err);
  }
}

async function uploadMediaIfNeeded(dataUrl, mediaType, ownerKey) {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl;
  if (!supabaseClient) return dataUrl;
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const isVideo = mediaType === 'video' || blob.type.startsWith('video/');
    const ext = isVideo
      ? (blob.type.includes('mp4') ? 'mp4' : 'webm')
      : (blob.type.includes('png') ? 'png' : 'jpg');
    const safeOwner = (ownerKey || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filePath = `${safeOwner}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;

    const { error: upErr } = await supabaseClient.storage
      .from(MEDIA_BUCKET)
      .upload(filePath, blob, {
        contentType: blob.type || (isVideo ? 'video/webm' : 'image/jpeg'),
        upsert: false
      });

    if (up
