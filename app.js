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

    if (upErr) {
      console.warn('Storage upload failed, using fallback:', upErr.message);
      return dataUrl;
    }

    const { data } = supabaseClient.storage.from(MEDIA_BUCKET).getPublicUrl(filePath);
    return data?.publicUrl || dataUrl;
  } catch (err) {
    console.warn('Media upload exception:', err);
    return dataUrl;
  }
}

async function fetchSharedReports() {
  if (!supabaseClient) return;
  try {
    const { data, error } = await supabaseClient
      .from('reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !Array.isArray(data)) return;

    const mapped = data.map(row => {
      const mediaUrl = row.media_url || state.mediaUrl;
      return {
        id: String(row.id),
        userId: row.user_handle || row.user_id || 'new_user',
        ownerAuthId: row.user_id || '',
        area: row.area || 'Local Area',
        city: row.city || 'City',
        state: row.state || 'State',
        cat: row.category || 'Other',
        desc: row.description || '',
        mediaUrl,
        mediaType: inferMediaType(mediaUrl, row.media_type),
        isLiveCapture: !!row.is_live_capture,
        synced: true,
        createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
        likes: Number(row.likes || 0),
        dislikes: Number(row.dislikes || 0),
        flags: Number(row.flags || 0),
        resolved: !!row.resolved,
        comments: Array.isArray(row.comments) ? row.comments : []
      };
    });

    const mappedIds = new Set(mapped.map(m => m.id));
    const pendingLocal = state.reports.filter(r => !r.synced && !mappedIds.has(r.id));
    state.reports = [...pendingLocal, ...mapped].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    mapped.forEach(r => {
      if (r.ownerAuthId && r.userId) {
        state.social.handleToAuthId[r.userId.toLowerCase()] = r.ownerAuthId;
      }
      if (!state.creators[r.userId]) {
        state.creators[r.userId] = {
          id: r.userId,
          name: r.userId,
          city: r.city,
          state: r.state,
          followers: 0,
          following: 0,
          flags: 0
        };
      }
    });

    save();
    renderFeed();
    if (!profilePage.classList.contains('hidden')) renderProfile();
    if (!creatorPage.classList.contains('hidden') && state.activeCreatorId) {
      renderCreatorProfile(state.activeCreatorId);
    }
    await hydrateSocialFromSupabase();
  } catch (err) {
    console.warn('Fetch reports error:', err);
  }
}

async function completeLoginSuccess(email, provider = 'email', userId = '') {
  const normalizedEmail = (email || '').trim().toLowerCase();
  state.auth = { loggedIn: true, provider, email: normalizedEmail, userId: userId || state.auth.userId || '' };
  state.user = loadUserProfile(normalizedEmail);
  save();
  authPage.classList.add('hidden');
  renderTopBar();
  renderFeed();
  subscribeRealtimeUpdates();
  await hydrateProfileFromSupabase(state.auth.userId, normalizedEmail);
  await fetchSharedReports();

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
    const email = (session.user.email || '').trim().toLowerCase();
    const provider = session.user.app_metadata?.provider || 'email';
    const userId = session.user.id || '';
    const wasLoggedIn = state.auth.loggedIn;
    state.auth = { loggedIn: true, provider, email, userId };
    state.user = loadUserProfile(email);
    save();
    renderTopBar();
    subscribeRealtimeUpdates();
    hydrateProfileFromSupabase(userId, email);
    hydrateSocialFromSupabase();
    if (!wasLoggedIn && !authPage.classList.contains('hidden')) {
      completeLoginSuccess(email, provider, userId);
    } else if (!profilePage.classList.contains('hidden')) {
      renderProfile();
    }
  } else if (state.auth.provider === 'google' || state.auth.provider === 'email') {
    state.auth = { loggedIn: false, provider: 'guest', email: '', userId: '' };
    state.user = { ...DEFAULT_USER };
    save();
    renderTopBar();
    if (!profilePage.classList.contains('hidden')) renderProfile();
  }
}

async function initSupabaseAuth() {
  if (!supabaseClient) return;
  subscribeRealtimeUpdates();
  const { data } = await supabaseClient.auth.getSession();
  applySupabaseSession(data.session);
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    applySupabaseSession(session);
  });
  await fetchSharedReports();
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
  const userReports = state.reports.filter(r => r.userId === userId);
  const likes = userReports.reduce((acc, r) => acc + getPostLikesCount(r), 0);
  const dislikes = userReports.reduce((acc, r) => acc + r.dislikes, 0);
  const flags = userReports.reduce((acc, r) => acc + (r.flags || 0), 0);
  const resolvedBonus = userReports.filter(r => r.resolved).length * 5;
  const authBonus = (userId === state.user.id && state.auth.loggedIn) ? 5 : 0;
  return Math.max(0, Math.min(100, 70 + authBonus + userReports.length * 4 + likes * 2 + resolvedBonus - dislikes * 3 - flags * 1));
}

function isVerifiedReporter(userId) {
  const posts = state.reports.filter(r => r.userId === userId);
  const flags = posts.reduce((acc, r) => acc + (r.flags || 0), 0);
  return posts.length >= 2 && flags === 0 && computeTrustScore(userId) >= 85;
}

window.toggleFeedMute = (btn) => {
  state.isMuted = !state.isMuted;
  feedEl.querySelectorAll('video').forEach(v => {
    v.muted = state.isMuted;
    if (!state.isMuted) v.play().catch(() => {});
  });
  feedEl.querySelectorAll('.mute-toggle-btn').forEach(b => {
    b.textContent = state.isMuted ? '🔇' : '🔊';
  });
  if (btn) btn.textContent = state.isMuted ? '🔇' : '🔊';
};

window.toggleReelPause = (reelEl, event) => {
  if (!reelEl) return;
  if (event && event.target.closest('.rail, .overlay, .mute-toggle-btn, .live-capture-tag, .status-chip, button, a')) {
    return;
  }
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

function setupVideoAutoplay() {
  if (videoObserver) videoObserver.disconnect();
  const videos = feedEl.querySelectorAll('video');
  if (!videos.length) return;
  if (!('IntersectionObserver' in window)) {
    videos.forEach(v => { v.muted = state.isMuted; v.play().catch(() => {}); });
    return;
  }
  videoObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const v = entry.target;
      v.muted = state.isMuted;
      if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    });
  }, { threshold: [0.5] });
  videos.forEach(v => videoObserver.observe(v));
}

function ensureCreator(uid, fallbackCity = 'City', fallbackState = 'State') {
  if (!state.creators[uid]) {
    state.creators[uid] = { id: uid, name: uid, city: fallbackCity, state: fallbackState, followers: 0, following: 0, flags: 0 };
  }
  return state.creators[uid];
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
  btn.innerHTML = state.user.avatar
    ? `<img src="${escapeAttr(state.user.avatar)}" alt="avatar" />`
    : (state.user.name && state.user.name !== 'New User' ? escapeHtml(state.user.name[0].toUpperCase()) : getSilhouetteAvatarSvg());
  tabCity.textContent = (state.user.city || 'CITY').toUpperCase();
  renderNotifBadge();
}

function renderFeed() {
  renderTopBar();
  const ordered = [...state.reports].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  let items = ordered;
  if (state.tab === 'city') items = ordered.filter(r => r.city.toLowerCase() === (state.user.city || '').toLowerCase());
  if (state.tab === 'resolved') items = ordered.filter(r => !!r.resolved);

  if (!items.length) {
    feedEl.innerHTML = `<div class="reel" style="display:grid;place-items:center;padding:24px;text-align:center;">Is filter mein koi report nahi hai.</div>`;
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

    const displayHandle = isOwn ? state.user.id : r.userId;
    const leftAvatar = isOwn && state.user.avatar
      ? `<img src="${escapeAttr(state.user.avatar)}" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`
      : escapeHtml((displayHandle || 'U')[0].toUpperCase());

    const liveBadge = r.isLiveCapture
      ? `<div class="live-capture-tag" style="position:absolute;top:14px;left:14px;z-index:4;display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.78);color:#fff;font-size:11px;font-weight:600;"><span style="width:8px;height:8px;border-radius:50%;background:#22c55e;display:inline-block;"></span>Live Capture</div>`
      : '';

    const mediaKind = inferMediaType(r.mediaUrl, r.mediaType);
    const muteBtn = mediaKind === 'video'
      ? `<button type="button" class="mute-toggle-btn" onclick="toggleFeedMute(this)" style="position:absolute;top:66px;right:14px;z-index:6;width:40px;height:40px;border-radius:50%;border:1px solid rgba(148,163,184,0.35);background:rgba(15,23,42,0.82);color:#fff;font-size:16px;cursor:pointer;">${state.isMuted ? '🔇' : '🔊'}</button>`
      : '';
    const media = mediaKind === 'video'
      ? `<video src="${escapeAttr(r.mediaUrl)}" preload="metadata" loop ${state.isMuted ? 'muted' : ''} playsinline controlslist="nodownload"></video>`
      : `<img src="${escapeAttr(r.mediaUrl)}" alt="report" loading="lazy" />`;

    const pauseZone = mediaKind === 'video'
      ? `<div class="video-pause-zone" onclick="toggleReelPause(this.closest('.reel'), event)" aria-label="Play or pause video"></div><div class="pause-indicator" aria-hidden="true">❚❚</div>`
      : '';

    return `
      <section class="reel">
        ${liveBadge}
        ${muteBtn}
        ${media}
        ${pauseZone}
        <div class="status-chip ${st.cls}">${escapeHtml(st.label)}</div>
        <div class="overlay">
          <div class="user-row">
            <div class="creator-trigger" onclick="openUserProfile('${escapeAttr(displayHandle)}', '${escapeAttr(r.city)}', '${escapeAttr(r.state)}')">
              <div class="dot">${leftAvatar}</div>
              <div>
                <div class="uid">${escapeHtml(displayHandle)} ${reporterVerified ? '<span class="badge-earned">Verified</span>' : ''} <span class="badge-earned">${credits} Cr</span></div>
                <div class="loc">${escapeHtml(r.area)} • ${escapeHtml(r.city)}, ${escapeHtml(r.state)}</div>
              </div>
            </div>
            ${!isOwn ? `<button class="follow-btn ${isFollowing ? 'active' : ''}" onclick="toggleFollow('${escapeAttr(r.userId)}', '${escapeAttr(r.ownerAuthId || '')}')">${isFollowing ? 'Following' : 'Follow'}</button>` : ''}
          </div>
          <div class="desc"><strong>${escapeHtml(r.cat)}:</strong> ${escapeHtml(r.desc)}</div>
        </div>
        <div class="rail">
          <button class="rail-btn ${v === 'like' ? 'locked' : ''}" onclick="castVote('${escapeAttr(r.id)}','like')">👍<span>${likesCount}</span></button>
          <button class="rail-btn ${v === 'dislike' ? 'locked' : ''}" onclick="castVote('${escapeAttr(r.id)}','dislike')">👎<span>${r.dislikes}</span></button>
          <button class="rail-btn" onclick="openComments('${escapeAttr(r.id)}')">💬<span>${commentsCount}</span></button>
          <button class="rail-btn ${isFlagged ? 'flagged' : ''}" onclick="flagFalseInfo('${escapeAttr(r.id)}')" title="False Info">⚠<span>${r.flags || 0}</span></button>
          <button class="rail-btn" onclick="shareReport('${escapeAttr(r.id)}')">➤<span>Share</span></button>
          <button class="rail-btn ${isSaved ? 'locked' : ''}" onclick="toggleSave('${escapeAttr(r.id)}')">🔖<span>${isSaved ? 'Saved' : 'Save'}</span></button>
        </div>
      </section>`;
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
  const followingCount = state.auth.userId && state.social.followingAuthIds.length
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
  document.getElementById('pillAge').textContent = `Age: ${u.age || '00'}`;
  document.getElementById('pillLoc').textContent = `${u.city || 'City'}, ${u.state || 'State'}`;
  const vPill = document.getElementById('pillVerified');
  vPill.textContent = verified ? 'Verified Reporter' : 'Unverified';
  vPill.classList.toggle('verified', verified);
  document.getElementById('pillAuth').textContent = state.auth.loggedIn ? `Gmail: ${state.auth.email}` : 'Guest';
  document.getElementById('trustScore').textContent = `${score} / 100 • ${credits} Cr`;
  document.getElementById('trustFill').style.width = `${score}%`;
  document.getElementById('trustDesc').textContent = verified ? 'Earned Verified Reporter (85+ trust, 0 flags)' : 'Need 2+ reports, 0 flags & 85+ trust for Verified';

  const av = document.getElementById('pAvatar');
  av.innerHTML = u.avatar ? `<img src="${escapeAttr(u.avatar)}" alt="avatar" />` : getSilhouetteAvatarSvg();

  const gridItems = state.pMode === 'uploads' ? uploads : savedList;
  document.getElementById('pGrid').innerHTML = gridItems.length
    ? gridItems.map(r => inferMediaType(r.mediaUrl, r.mediaType) === 'video'
        ? `<video src="${escapeAttr(r.mediaUrl)}" preload="metadata" muted onclick="openPostModal('${escapeAttr(r.id)}')"></video>`
        : `<img src="${escapeAttr(r.mediaUrl)}" alt="post" onclick="openPostModal('${escapeAttr(r.id)}')" />`).join('')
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
  state.auth = { loggedIn: false, provider: 'guest', email: '', userId: '' };
  state.user = { ...DEFAULT_USER };
  state.pendingAuthAction = null;
  state.openProfileAfterAuth = false;
  save();
  editModal.classList.add('hidden');
  profilePage.classList.add('hidden');
  renderTopBar();
  renderFeed();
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

document.getElementById('forgotPassBtn')?.addEventListener('click', async () => {
  const emailEl = document.getElementById('authEmail');
  const email = (emailEl?.value || '').trim().toLowerCase();
  if (!email) {
    emailEl?.focus();
    return alert('Pehle apna Gmail / Email daalo, phir Forgot Password dabao.');
  }
  if (!supabaseClient) {
    return alert('Supabase auth configured nahi hai.');
  }
  const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
    redirectTo: getAuthRedirectUrl()
  });
  if (error) return alert(`Reset link bhejne mein error: ${error.message}`);
  alert(`Password reset link ${email} ke Gmail par bhej diya gaya hai.`);
});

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
      await completeLoginSuccess(
        data.session.user.email || email,
        data.session.user.app_metadata?.provider || 'email',
        data.session.user.id || ''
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
    await completeLoginSuccess(
      data.session.user.email || email,
      data.session.user.app_metadata?.provider || 'email',
      data.session.user.id || ''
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

window.downloadReportMedia = async (id) => {
  const r = state.reports.find(x => x.id === id);
  if (!r || !r.mediaUrl) return;
  const ext = inferMediaType(r.mediaUrl, r.mediaType) === 'video' ? 'mp4' : 'jpg';
  const filename = `akhiri-pukar-${r.id}.${ext}`;
  try {
    const res = await fetch(r.mediaUrl);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  } catch {
    window.open(r.mediaUrl, '_blank', 'noopener');
  }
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
  const r = state.reports.find(x => x.id === id);
  const bar = getOrCreatePostModalActionBar();
  if (!r || !bar) return;

  const v = state.votes[r.id];
  const isSaved = state.saved.includes(r.id);
  const isFlagged = state.flaggedReports.includes(r.id);
  const likesCount = getPostLikesCount(r);
  const commentsCount = getPostComments(r.id, r.comments).length;

  bar.innerHTML = `
    <button type="button" class="rail-btn ${v === 'like' ? 'locked' : ''}" onclick="castVote('${escapeAttr(r.id)}','like')">👍 ${likesCount}</button>
    <button type="button" class="rail-btn ${v === 'dislike' ? 'locked' : ''}" onclick="castVote('${escapeAttr(r.id)}','dislike')">👎 ${r.dislikes}</button>
    <button type="button" class="rail-btn" onclick="openComments('${escapeAttr(r.id)}')">💬 ${commentsCount}</button>
    <button type="button" class="rail-btn ${isFlagged ? 'flagged' : ''}" onclick="flagFalseInfo('${escapeAttr(r.id)}')">⚠ ${r.flags || 0}</button>
    <button type="button" class="rail-btn" onclick="shareReport('${escapeAttr(r.id)}')">➤ Share</button>
    <button type="button" class="rail-btn ${isSaved ? 'locked' : ''}" onclick="toggleSave('${escapeAttr(r.id)}')">🔖 ${isSaved ? 'Saved' : 'Save'}</button>
  `;
}

window.openPostModal = id => {
  const r = state.reports.find(x => x.id === id);
  if (!r) return;
  state.activePostId = id;
  document.getElementById('postModalTitle').textContent = `${r.cat} • ${getStatusInfo(r).label}`;
  document.getElementById('postModalMedia').innerHTML = inferMediaType(r.mediaUrl, r.mediaType) === 'video'
    ? `<video src="${escapeAttr(r.mediaUrl)}" controls playsinline></video>`
    : `<img src="${escapeAttr(r.mediaUrl)}" alt="report" />`;
  document.getElementById('postModalMeta').textContent = `@${r.userId} • ${r.area}, ${r.city}`;
  document.getElementById('postModalDesc').textContent = r.desc;
  renderPostModalActions(id);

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
  const r = state.reports.find(x => x.id === state.activePostId);
  if (!r || !isOwnReport(r)) return;
  r.resolved = !r.resolved;
  save(); renderFeed(); renderProfile(); openPostModal(r.id);
};
document.getElementById('deletePostBtn').onclick = async () => {
  const target = state.reports.find(x => x.id === state.activePostId && isOwnReport(x));
  if (!target) return;

  if (supabaseClient && state.auth.loggedIn && target.synced) {
    try {
      const query = supabaseClient.from('reports').delete();
      const { error } = target.ownerAuthId
        ? await query.eq('id', target.id).eq('user_id', target.ownerAuthId)
        : await query.eq('id', target.id);

      if (error) {
        alert(`DB delete failed: ${error.message}`);
        return;
      }
    } catch (err) {
      alert('DB delete error aaya, console check karo.');
      return;
    }
  }

  state.reports = state.reports.filter(x => x.id !== target.id);
  state.saved = state.saved.filter(x => x !== target.id);
  save();
  postModal.classList.add('hidden');
  renderFeed();
  renderProfile();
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
  const targetAuthId = resolveTargetAuthId(uid, posts[0]);
  const isFollowing = isFollowingHandle(uid, targetAuthId);
  const score = computeTrustScore(uid);
  const verified = isVerifiedReporter(uid);
  const followersCount = getFollowerCountForHandle(uid, targetAuthId);
  const credits = getSharedCredits(uid);

  document.getElementById('cHandle').textContent = c.id;
  document.getElementById('cName').textContent = c.name;
  document.getElementById('cAvatar').innerHTML = c.id ? escapeHtml(c.id[0].toUpperCase()) : getSilhouetteAvatarSvg();
  document.getElementById('cPosts').textContent = posts.length;
  document.getElementById('cFollowers').textContent = followersCount;
  document.getElementById('cFollowing').textContent = c.following;
  document.getElementById('cLoc').textContent = `${c.city || 'City'}, ${c.state || 'State'}`;
  const cVer = document.getElementById('cVerified');
  cVer.textContent = verified ? 'Verified Reporter' : 'Unverified';
  cVer.classList.toggle('verified', verified);
  document.getElementById('cTrustScore').textContent = `${score} / 100 • ${credits} Cr`;
  document.getElementById('cTrustFill').style.width = `${score}%`;
  document.getElementById('cFlagsInfo').textContent = `False info flags: ${c.flags || 0}`;

  const fBtn = document.getElementById('creatorFollowBtn');
  fBtn.textContent = isFollowing ? 'Following' : 'Follow';
  fBtn.classList.toggle('active', isFollowing);

  document.getElementById('cGrid').innerHTML = posts.length
    ? posts.map(r => inferMediaType(r.mediaUrl, r.mediaType) === 'video'
        ? `<video src="${escapeAttr(r.mediaUrl)}" preload="metadata" muted onclick="openPostModal('${escapeAttr(r.id)}')"></video>`
        : `<img src="${escapeAttr(r.mediaUrl)}" alt="post" onclick="openPostModal('${escapeAttr(r.id)}')" />`).join('')
    : '<div style="grid-column:span 3;text-align:center;color:#94a3b8;padding:24px;">Koi report nahi hai</div>';
}

window.openUserProfile = (uid, city = 'City', stateName = 'State') => {
  if (uid === state.user.id) {
    requireAuth(() => { renderProfile(); profilePage.classList.remove('hidden'); }, true);
    return;
  }
  state.activeCreatorId = uid;
  ensureCreator(uid, city, stateName);
  renderCreatorProfile(uid);
  creatorPage.classList.remove('hidden');
};

window.toggleFollow = (uid, targetAuthId = '') => {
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
        await sendSocialNotification(resolvedId, 'follow', null, `@${state.user.id} ne aapko follow kiya.`);
      }
    }
    state.user.following = state.followingIds.length;
    save(); renderFeed(); renderProfile();
    if (state.activeCreatorId === uid) renderCreatorProfile(uid);
  });
};

window.flagFalseInfo = (reportId) => {
  requireAuth(async () => {
    const r = state.reports.find(x => x.id === reportId);
    if (!r) return;
    if (isOwnReport(r)) return alert('Apni khud ki report par flag nahi laga sakte.');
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
    const recipientId = resolveTargetAuthId(r.userId, r);
    await sendSocialNotification(recipientId, 'comment', r.id, `Flag on ${r.area}: ${reason}`);
    save(); renderFeed(); renderProfile();
    if (state.activeCreatorId === r.userId) renderCreatorProfile(r.userId);
    if (state.activePostId === reportId && !postModal.classList.contains('hidden')) renderPostModalActions(reportId);
    alert('False info flag lag gaya (-1 trust point).');
  });
};

function detectAreaOnly() {
  state.locationLocked = false;
  dupWarning.classList.add('hidden');
  areaInput.value = 'Detecting area...';
  cityInput.value = state.user.city || 'City';
  stateInput.value = state.user.state || 'State';
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(async pos => {
    try {
      const { latitude, longitude } = pos.coords;
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&zoom=16&addressdetails=1&format=json&accept-language=en`,
        { headers: { 'Accept-Language': 'en' } }
      );
      const d = await res.json();
      const a = d.address || {};
      areaInput.value = a.suburb || a.neighbourhood || a.quarter || a.residential || a.town || a.village || 'Local Area';
      cityInput.value = a.city || a.county || a.state_district || state.user.city || 'City';
      stateInput.value = a.state || state.user.state || 'State';
      state.locationLocked = true;
      checkDuplicateNearby();
    } catch { areaInput.value = 'Area verification failed'; }
  }, () => { areaInput.value = 'Allow GPS to verify area'; }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
}

function stopCamera() {
  if (state.recTimer) { clearInterval(state.recTimer); state.recTimer = null; }
  state.recSeconds = 0;
  const recStatus = document.getElementById('camRecStatus');
  if (recStatus) { recStatus.textContent = ''; recStatus.classList.add('hidden'); }
  if (state.mediaRecorder && state.mediaRecorder.state !== 'inactive') {
    try { state.mediaRecorder.stop(); } catch {}
  }
  state.mediaRecorder = null;
  if (state.camStream) { state.camStream.getTracks().forEach(t => t.stop()); state.camStream = null; }
  liveCamBox.classList.add('hidden');
}

function setPreview(url, type, label, isLive = false) {
  state.mediaUrl = url;
  state.mediaType = type;
  state.mediaIsLive = !!isLive;
  fileStatus.textContent = label;
  mediaPreviewBox.classList.remove('hidden');
  mediaPreviewBox.innerHTML = type === 'video'
    ? `<video src="${escapeAttr(url)}" controls muted playsinline></video>`
    : `<img src="${escapeAttr(url)}" alt="preview" />`;
}

window.castVote = (id, type) => {
  requireAuth(async () => {
    if (state.votes[id]) return alert('Vote lock ho chuka hai.');
    const r = state.reports.find(x => x.id === id);
    if (!r) return;
    state.votes[id] = type;
    if (type === 'like') {
      r.likes++;
      const key = String(id);
      if (!state.social.likesByPost[key]) state.social.likesByPost[key] = [];
      if (state.auth.userId && !state.social.likesByPost[key].includes(state.auth.userId)) {
        state.social.likesByPost[key].push(state.auth.userId);
      }
      if (supabaseClient && state.auth.userId) {
        await supabaseClient.from('post_likes').upsert({
          post_id: key,
          user_id: state.auth.userId
        }, { onConflict: 'post_id,user_id' });
        const recipientId = resolveTargetAuthId(r.userId, r);
        await sendSocialNotification(recipientId, 'like', key, `@${state.user.id} ne aapki post ko like kiya.`);
      }
    } else {
      r.dislikes++;
    }
    save(); renderFeed(); renderProfile();
    if (state.activePostId === id && !postModal.classList.contains('hidden')) renderPostModalActions(id);
  });
};
window.toggleSave = (id) => {
  requireAuth(() => {
    state.saved = state.saved.includes(id) ? state.saved.filter(x => x !== id) : [...state.saved, id];
    save(); renderFeed(); renderProfile();
    if (state.activePostId === id && !postModal.classList.contains('hidden')) renderPostModalActions(id);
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

document.getElementById('creatorFollowBtn').onclick = () => {
  if (state.activeCreatorId) toggleFollow(state.activeCreatorId, resolveTargetAuthId(state.activeCreatorId));
};
document.getElementById('creatorFlagBtn').onclick = () => {
  const latest = state.reports.find(r => r.userId === state.activeCreatorId);
  if (latest) flagFalseInfo(latest.id);
};

function renderNotifs() {
  const el = document.getElementById('notifList');
  el.innerHTML = state.notifications.length
    ? state.notifications.map(n => `<div class="notif-item ${n.read ? 'read' : ''}"><strong>${escapeHtml(n.area || 'Activity')}:</strong> @${escapeHtml(n.userId)}<div style="margin-top:4px;">${escapeHtml(n.reason)}</div><div class="notif-meta">${escapeHtml(n.time)} • ${n.read ? 'Read' : 'Unread'}</div></div>`).join('')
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

const tabUploadsGrid = document.getElementById('tabUploadsGrid');
const tabSavedGrid = document.getElementById('tabSavedGrid');
tabUploadsGrid.onclick = () => { state.pMode = 'uploads'; tabUploadsGrid.classList.add('active'); tabSavedGrid.classList.remove('active'); renderProfile(); };
tabSavedGrid.onclick = () => { state.pMode = 'saved'; tabSavedGrid.classList.add('active'); tabUploadsGrid.classList.remove('active'); renderProfile(); };

const openEditModal = () => {
  const u = state.user;
  eHandle.value = u.id; eName.value = u.name; eAge.value = u.age; eCity.value = u.city; eState.value = u.state; eNote.value = u.note || ''; eBio.value = u.bio || '';
  const hint = document.getElementById('eHandleHint');
  if (hint) { hint.textContent = 'No spaces allowed (a-z, 0-9, _ , .)'; hint.style.color = '#94a3b8'; }
  const logoutBtn = document.getElementById('modalLogoutBtn');
  if (logoutBtn) logoutBtn.textContent = state.auth.loggedIn ? 'Logout' : 'Gmail Login';
  editModal.classList.remove('hidden');
};
document.getElementById('openEditProfile').onclick = openEditModal;
document.getElementById('openEditFromTop').onclick = openEditModal;
document.getElementById('closeEdit').onclick = () => editModal.classList.add('hidden');

document.getElementById('editForm').onsubmit = async e => {
  e.preventDefault();
  const handle = eHandle.value.trim();
  const hint = document.getElementById('eHandleHint');
  if (!isValidUsername(handle)) {
    if (hint) { hint.textContent = 'Space ya special symbol allowed nahi hai (3-24 chars: a-z, 0-9, _, .).'; hint.style.color = '#fca5a5'; }
    return;
  }

  const normalized = handle.toLowerCase();
  const oldId = state.user.id;
  const takenInCreators = Object.keys(state.creators).some(
    k => k.toLowerCase() === normalized && k.toLowerCase() !== oldId.toLowerCase()
  );
  const takenInReports = state.reports.some(
    r => (r.userId || '').toLowerCase() === normalized && !isOwnReport(r)
  );

  let takenInDb = false;
  if (supabaseClient) {
    try {
      let query = supabaseClient
        .from('profiles')
        .select('id, username')
        .ilike('username', handle)
        .limit(5);
      if (state.auth.userId) query = query.neq('id', state.auth.userId);
      const { data: existing, error: dbErr } = await query;
      if (!dbErr && Array.isArray(existing) && existing.length) {
        takenInDb = true;
      }
    } catch {}
  }

  if (takenInCreators || takenInReports || takenInDb) {
    if (hint) { hint.textContent = 'Ye username pehle se taken hai, koi aur try karo.'; hint.style.color = '#fca5a5'; }
    return;
  }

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
  if (oldId !== handle) {
    state.reports.forEach(r => { if (isOwnReport(r)) r.userId = handle; });
  }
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
    try {
      state.camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      liveVideo.srcObject = state.camStream;
      liveCamBox.classList.remove('hidden');
    } catch {
      alert('Camera permission allow karein (HTTPS / localhost par kaam karta hai).');
    }
  }
};

document.getElementById('snapPhotoBtn').onclick = () => {
  const canvas = document.createElement('canvas');
  canvas.width = liveVideo.videoWidth || 720; canvas.height = liveVideo.videoHeight || 1280;
  canvas.getContext('2d').drawImage(liveVideo, 0, 0, canvas.width, canvas.height);
  stopCamera(); setPreview(canvas.toDataURL('image/jpeg', 0.85), 'image', 'Live captured photo', true);
};

document.getElementById('recordVideoBtn')?.addEventListener('click', () => {
  const recBtn = document.getElementById('recordVideoBtn');
  const recStatus = document.getElementById('camRecStatus');
  if (!state.camStream || typeof MediaRecorder === 'undefined') {
    return alert('Video recording is browser mein supported nahi hai.');
  }
  if (state.mediaRecorder && state.mediaRecorder.state === 'recording') {
    state.mediaRecorder.stop();
    return;
  }
  state.recordedChunks = [];
  state.recSeconds = 0;
  try {
    const recorder = new MediaRecorder(state.camStream);
    state.mediaRecorder = recorder;
    recorder.ondataavailable = ev => { if (ev.data && ev.data.size > 0) state.recordedChunks.push(ev.data); };
    recorder.onstop = () => {
      if (state.recTimer) { clearInterval(state.recTimer); state.recTimer = null; }
      if (recBtn) recBtn.textContent = 'Video (30s)';
      if (recStatus) recStatus.classList.add('hidden');
      const blob = new Blob(state.recordedChunks, { type: recorder.mimeType || 'video/webm' });
      if (!blob.size) return;
      const reader = new FileReader();
      reader.onload = ev => {
        stopCamera();
        setPreview(ev.target.result, 'video', 'Live captured video', true);
      };
      reader.readAsDataURL(blob);
    };
    recorder.start();
    if (recBtn) recBtn.textContent = 'Stop Video';
    if (recStatus) {
      recStatus.textContent = 'Recording... 0s / 30s';
      recStatus.classList.remove('hidden');
    }
    state.recTimer = setInterval(() => {
      state.recSeconds += 1;
      if (recStatus) recStatus.textContent = `Recording... ${state.recSeconds}s / 30s`;
      if (state.recSeconds >= 30 && recorder.state === 'recording') {
        recorder.stop();
      }
    }, 1000);
  } catch {
    alert('Video recording start nahi ho saki.');
  }
});

document.getElementById('stopCamBtn').onclick = stopCamera;

document.getElementById('uploadForm').onsubmit = async e => {
  e.preventDefault();
  if (!state.locationLocked || !areaInput.value.trim() || !cityInput.value.trim()) return alert('Pehle GPS area detect hone do.');
  stopCamera();

  const submitBtn = e.target.querySelector('button[type="submit"]');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Uploading...'; }

  const uploadedUrl = await uploadMediaIfNeeded(state.mediaUrl, state.mediaType, state.auth.userId || state.user.id);
  const newReport = {
    id: 'r' + Date.now(),
    userId: state.user.id,
    ownerAuthId: state.auth.userId || '',
    area: areaInput.value.trim(),
    city: cityInput.value.trim(),
    state: stateInput.value.trim(),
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
    try {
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

      if (!error && data?.id) {
        newReport.id = String(data.id);
        newReport.synced = true;
        save();
      }
    } catch (err) {
      console.warn('Report insert error:', err);
    }
  }

  if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Submit Report'; }
  uploadPage.classList.add('hidden');
  e.target.reset();
  state.mediaIsLive = false;
  fileStatus.textContent = 'No file chosen';
  mediaPreviewBox.classList.add('hidden');
  renderFeed();
  renderProfile();
};

function renderCommentsList(id) {
  const r = state.reports.find(x => x.id === id);
  const list = getPostComments(id, r?.comments || []);
  document.getElementById('commentList').innerHTML = list.length
    ? list.map(c => `<div class="comment"><strong>${escapeHtml(c.user)}:</strong> ${escapeHtml(c.text)}</div>`).join('')
    : '<div class="comment">Pehla opinion likho.</div>';
}

window.openComments = id => {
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
  const r = state.reports.find(x => x.id === state.activeCommentId); if (!r) return;
  const text = commentInput.value.trim();
  if (!text) return;

  const entry = { user: state.user.id, text };
  r.comments.push(entry);
  const key = String(r.id);
  if (!state.social.commentsByPost[key]) state.social.commentsByPost[key] = [];
  state.social.commentsByPost[key].push(entry);

  if (supabaseClient && state.auth.loggedIn && state.auth.userId) {
    try {
      await supabaseClient.from('post_comments').insert({
        post_id: key,
        user_id: state.auth.userId,
        author_username: state.user.id || state.auth.email || 'user',
        body: text
      });
      const recipientId = resolveTargetAuthId(r.userId, r);
      await sendSocialNotification(recipientId, 'comment', key, `@${state.user.id} ne comment kiya: "${text}"`);
    } catch (err) {
      console.warn('Comment sync warning:', err);
    }
  }

  commentInput.value = '';
  save();
  renderCommentsList(r.id);
  renderFeed();
  if (state.activePostId === r.id && !postModal.classList.contains('hidden')) renderPostModalActions(r.id);
};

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
      if (state.auth?.loggedIn && state.auth?.userId && typeof hydrateProfileFromSupabase === 'function') {
        await hydrateProfileFromSupabase(state.auth.userId, state.auth.email);
      }
      if (typeof fetchSharedReports === 'function') {
        await fetchSharedReports();
      } else if (typeof hydrateSocialFromSupabase === 'function') {
        await hydrateSocialFromSupabase();
      }

      if (targetName === 'profile' && typeof renderProfile === 'function') {
        renderProfile();
      } else if (targetName === 'creator' && state.activeCreatorId && typeof renderCreatorProfile === 'function') {
        renderCreatorProfile(state.activeCreatorId);
      } else if (typeof renderFeed === 'function') {
        renderFeed();
      }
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
      if (dy > 18 && container.scrollTop <= 0) {
        const pullHeight = Math.min(72, dy * 0.45);
        if (indicator) {
          indicator.style.height = `${pullHeight}px`;
          indicator.classList.add('active');
        }
      }
    }, { passive: true });

    const finishPull = async (e) => {
      if (!pulling || isRefreshing) return;
      pulling = false;
      const endY = e.changedTouches?.[0]?.clientY ?? startY;
      const dy = endY - startY;

      if (dy >= 65 && container.scrollTop <= 0) {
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
initSupabaseAuth();

let audioUnlocked = false;
const unlockFeedAudio = () => {
  if (audioUnlocked) return;
  audioUnlocked = true;
  state.isMuted = false;
  feedEl.querySelectorAll('video').forEach(v => {
    v.muted = false;
    v.play().catch(() => {});
  });
  feedEl.querySelectorAll('.mute-toggle-btn').forEach(b => {
    b.textContent = '🔊';
  });
};
document.addEventListener('pointerdown', unlockFeedAudio, { once: true });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
```[cite: 3, 4]

### Quick Push Checklist
* `index.html` aur `app.js` dono ko ek saath GitHub par replace/push karo[cite: 3, 4].
* Deploy ke baad `Ctrl + Shift + R` se hard refresh kar lena taaki `sw.js` purana cache na dikhaye[cite: 3, 4].
