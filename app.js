import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, onSnapshot, deleteField } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const STANDALONE_FIREBASE_CONFIG = {
  apiKey: "AIzaSyAnJEIH-IftnFGJ8nQVtQl-HXrH-V0waxw",
  authDomain: "bunny-points-sa.firebaseapp.com",
  projectId: "bunny-points-sa",
  storageBucket: "bunny-points-sa.firebasestorage.app",
  messagingSenderId: "901252887296",
  appId: "1:901252887296:web:67582e9abf2d9b7f1439e5"
};

const PUSH_CONFIG = {
  workerUrl: 'https://bunnypoints-push.bunnypoints.workers.dev',
  vapidPublicKey: 'BCGgUKMDu7v0fQgzffd_0mfFz-GAicH5hr3JCHRdHwXeuZpvvSZLLy01SrU2Ov4tdULROHLLVxVCWRIlYuD7UTY'
};

const appId = typeof __app_id !== 'undefined' ? __app_id : 'bunnypoints-shared';
let firebaseConfig = null;
if (typeof __firebase_config !== 'undefined') {
  try {
    firebaseConfig = JSON.parse(__firebase_config);
  } catch (e) {
    console.warn('Config rara en __firebase_config', e);
  }
} else if (
  STANDALONE_FIREBASE_CONFIG.projectId &&
  !STANDALONE_FIREBASE_CONFIG.projectId.startsWith('YOUR_')
) {
  firebaseConfig = STANDALONE_FIREBASE_CONFIG;
}

// Datos base cuando se crea una sala nueva
const DEFAULT_ROOM_DATA = {
  userName: 'BunBun',
  partnerName: 'Owner',
  partnerRole: 'Caretaker',
  ownerPin: '1234',
  points: 0,
  tasks: [
    {
      id: 101,
      emoji: '💧',
      title: 'Drink 3 bottles of water (500ml)',
      points: 15,
      penalty: 5,
      scheduledTime: '',
      requireProof: true,
      proofHint: 'Photo',
      repeatable: true,
      status: 'todo',
      proofDataUrl: '',
      proofMediaType: '',
      proofNote: '',
      submittedAt: ''
    },
    {
      id: 102,
      emoji: '🍽️',
      title: 'Lunch',
      points: 10,
      penalty: 5,
      scheduledTime: '13:00',
      requireProof: true,
      proofHint: 'Photo',
      repeatable: true,
      status: 'todo',
      proofDataUrl: '',
      proofMediaType: '',
      proofNote: '',
      submittedAt: ''
    },
    {
      id: 103,
      emoji: '🛌',
      title: 'Bedtime',
      points: 15,
      penalty: 10,
      scheduledTime: '22:00',
      requireProof: true,
      proofHint: 'Photo',
      repeatable: true,
      status: 'todo',
      proofDataUrl: '',
      proofMediaType: '',
      proofNote: '',
      submittedAt: ''
    }
  ],
  rewards: [
    { id: 1, emoji: '🐰', title: 'Head Pats & Cuddles', cost: 25 },
    { id: 2, emoji: '🍰', title: 'Sweet Treat', cost: 75 },
    { id: 3, emoji: '🎬', title: 'Cozy Movie Night Pick', cost: 120 }
  ],
  activity: [],
  notifications: [],
  bunnyAvatar: '',
  ownerAvatar: '',
  bunnyLastSeen: 0,
  ownerLastSeen: 0,
  messages: [],
  bunnyPushPrefs: { enabled: false, tasks: true, addedTasks: true, points: true, redeems: true, chat: true },
  ownerPushPrefs: { enabled: false, tasks: true, addedTasks: true, points: true, redeems: true, chat: true }
};

let db = null;
let auth = null;
let currentUser = null;
let isCloudReady = false;
let unsubscribeSnapshot = null;
let scheduleTickerInterval = null;
let presenceHeartbeatInterval = null;

let activeRoomCode = null;
let isOwnerMode = false;
let manualThemeOverride = null;
let state = JSON.parse(JSON.stringify(DEFAULT_ROOM_DATA));
let currentPointsMode = 'add';
let currentActiveTab = 'home';

let seenNotificationIds = new Set();
let isInitialSnapshotLoaded = false;

let newTaskRequireProof = false;
let newTaskRepeatable = true;
let activeProofTaskId = null;
let pendingProofDataUrl = '';
let pendingProofMediaType = '';
let activeReviewTaskId = null;
let swRegistrationPromise = null;
let toastTimeout;

function getRoomDocRef(roomCode) {
  return doc(db, 'artifacts', appId, 'public', 'data', 'bunnySpaces', roomCode);
}

function normalizeRoomCode(raw) {
  return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

function generateRandomRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `BUNNY-${suffix}`;
}

// Respaldo local en el navegador por si falla el internet
function saveLocalRoomBackup(roomCode, data) {
  try {
    localStorage.setItem('bunnyPoints_activeRoomCode', roomCode);
    localStorage.setItem(`bunnyPoints_space_${roomCode}`, JSON.stringify(data));
  } catch (e) {}
}

function loadLocalRoomBackup(roomCode) {
  try {
    const raw = localStorage.getItem(`bunnyPoints_space_${roomCode}`);
    return raw ? sanitizeRoomData(JSON.parse(raw)) : null;
  } catch (e) {
    return null;
  }
}

function saveSavedRoleForRoom(roomCode, ownerFlag) {
  if (!roomCode) return;
  try {
    localStorage.setItem(`bunnyPoints_role_${roomCode}`, ownerFlag ? 'owner' : 'bunny');
  } catch (e) {}
}

function getSavedRoleForRoom(roomCode) {
  if (!roomCode) return null;
  try {
    return localStorage.getItem(`bunnyPoints_role_${roomCode}`);
  } catch (e) {
    return null;
  }
}

function clearSavedRoleForRoom(roomCode) {
  if (!roomCode) return;
  try {
    localStorage.removeItem(`bunnyPoints_role_${roomCode}`);
  } catch (e) {}
}

function sanitizeRoomData(raw) {
  const parsed = raw || {};
  const { bunnyEmailPrefs, ownerEmailPrefs, emailJsConfig, ...cleanParsed } = parsed;
  return {
    ...DEFAULT_ROOM_DATA,
    ...cleanParsed,
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : JSON.parse(JSON.stringify(DEFAULT_ROOM_DATA.tasks)),
    rewards: Array.isArray(parsed.rewards) ? parsed.rewards : JSON.parse(JSON.stringify(DEFAULT_ROOM_DATA.rewards)),
    activity: Array.isArray(parsed.activity) ? parsed.activity : [],
    notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    bunnyPushPrefs: { ...DEFAULT_ROOM_DATA.bunnyPushPrefs, ...(parsed.bunnyPushPrefs || {}) },
    ownerPushPrefs: { ...DEFAULT_ROOM_DATA.ownerPushPrefs, ...(parsed.ownerPushPrefs || {}) }
  };
}

// Avisos internos y lectura
function getReadNotifKey() {
  return `bunnyPoints_readNotifs_${activeRoomCode || 'default'}_${isOwnerMode ? 'owner' : 'bunny'}`;
}

function getReadNotifIds() {
  try {
    const raw = localStorage.getItem(getReadNotifKey());
    return new Set(raw ? JSON.parse(raw) : []);
  } catch (e) {
    return new Set();
  }
}

function markCurrentRoleAlertsRead() {
  const currentAlerts = (state.notifications || []).filter(n => n.target === (isOwnerMode ? 'owner' : 'bunny'));
  const readSet = getReadNotifIds();
  currentAlerts.forEach(a => readSet.add(a.id));
  try {
    localStorage.setItem(getReadNotifKey(), JSON.stringify([...readSet]));
  } catch (e) {}
}

// Guardar en localStorage qué avisos programados ya se mostraron hoy para que no vuelvan al darle Clear
function getDismissedSchedKey() {
  return `bunnyPoints_dismissedSched_${activeRoomCode || 'default'}_${getLocalDateKey()}`;
}

function getDismissedSchedKeys() {
  try {
    const raw = localStorage.getItem(getDismissedSchedKey());
    return new Set(raw ? JSON.parse(raw) : []);
  } catch (e) {
    return new Set();
  }
}

function markSchedKeysDismissed(keys) {
  if (!keys || keys.length === 0) return;
  const set = getDismissedSchedKeys();
  keys.forEach(k => set.add(k));
  try {
    localStorage.setItem(getDismissedSchedKey(), JSON.stringify([...set]));
  } catch (e) {}
}

function pushSharedNotification(target, icon, title, body, eventKey = null) {
  if (!Array.isArray(state.notifications)) state.notifications = [];
  if (eventKey && state.notifications.some(n => n.eventKey === eventKey)) {
    return false;
  }
  state.notifications.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    target,
    icon,
    title,
    body,
    createdAt: formatNow(),
    eventKey: eventKey || null
  });
  state.notifications = state.notifications.slice(0, 40);
  return true;
}

// Push notifications via Cloudflare Worker
function getRolePushPrefsKey(role = null) {
  const r = role || (isOwnerMode ? 'owner' : 'bunny');
  return r === 'owner' ? 'ownerPushPrefs' : 'bunnyPushPrefs';
}

function setSwitchUi(btnId, knobId, activeClass, enabled) {
  const btn = document.getElementById(btnId);
  const knob = document.getElementById(knobId);
  if (!btn || !knob) return;
  btn.setAttribute('aria-checked', String(Boolean(enabled)));
  btn.classList.toggle(activeClass, Boolean(enabled));
  btn.classList.toggle('bg-[#E5CED7]', !enabled);
  knob.classList.toggle('translate-x-5', Boolean(enabled));
  knob.classList.toggle('translate-x-0', !enabled);
}

function renderPushNotificationSettings() {
  const roleKey = getRolePushPrefsKey();
  const prefs = state[roleKey] || { enabled: false, tasks: true, addedTasks: true, points: true, redeems: true, chat: true };
  const roleLabel = isOwnerMode ? `${state.partnerName} (Owner)` : `${state.userName} (Bunny)`;
  const titleEl = document.getElementById('pushNotifCardTitle');
  if (!titleEl) return;

  titleEl.textContent = `Push Notifications (${roleLabel}) 🔔`;
  document.getElementById('pushNotifCardSubtitle').textContent = prefs.enabled
    ? 'Push alerts enabled for this role on subscribed devices'
    : 'Off — enable to receive push alerts on this role';

  setSwitchUi('pushNotifToggleBtn', 'pushNotifToggleKnob', 'bg-[#98D8B5]', Boolean(prefs.enabled));
  document.getElementById('pushPrefTasks').checked = prefs.tasks !== false;
  document.getElementById('pushPrefAddedTasks').checked = prefs.addedTasks !== false;
  document.getElementById('pushPrefPoints').checked = prefs.points !== false;
  document.getElementById('pushPrefRedeems').checked = prefs.redeems !== false;
  document.getElementById('pushPrefChat').checked = prefs.chat !== false;
  document.getElementById('pushPrefTasksLabel').textContent = isOwnerMode
    ? 'Tasks completed by Bunny'
    : 'Tasks approved / rejected';
}

async function toggleRolePushNotifications() {
  const roleKey = getRolePushPrefsKey();
  const current = state[roleKey] || {};
  state[roleKey] = { ...current, enabled: !current.enabled };
  renderPushNotificationSettings();
  await saveState();
  showToast(state[roleKey].enabled ? 'Push alerts enabled for this role 🔔' : 'Push alerts paused for this role');
}

async function saveRolePushPreferences(silent = false) {
  const roleKey = getRolePushPrefsKey();
  const current = state[roleKey] || { enabled: false };
  state[roleKey] = {
    ...current,
    tasks: document.getElementById('pushPrefTasks').checked,
    addedTasks: document.getElementById('pushPrefAddedTasks').checked,
    points: document.getElementById('pushPrefPoints').checked,
    redeems: document.getElementById('pushPrefRedeems').checked,
    chat: document.getElementById('pushPrefChat').checked
  };
  await saveState();
  if (!silent) showToast('Push preferences saved 🔔');
}

function pushEndpointUrl(path) {
  return `${String(PUSH_CONFIG.workerUrl || '').replace(/\/$/, '')}${path}`;
}

function isPushConfigured() {
  return /^https:\/\//.test(PUSH_CONFIG.workerUrl) &&
    !PUSH_CONFIG.workerUrl.includes('YOUR-WORKER') &&
    PUSH_CONFIG.vapidPublicKey && !PUSH_CONFIG.vapidPublicKey.includes('YOUR_VAPID');
}

function base64UrlToUint8Array(value) {
  const padding = '='.repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

async function callPushWorker(path, payload) {
  if (!isPushConfigured()) throw new Error('Push service is not configured yet.');
  if (!currentUser) throw new Error('Connect to your BunnyPoints room first.');
  const token = await currentUser.getIdToken();
  const response = await fetch(pushEndpointUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
    body: JSON.stringify(payload)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || `Push service error (${response.status})`);
  return result;
}

async function subscribeCurrentDeviceToPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('This browser does not support Web Push.');
  }
  if (!activeRoomCode || !currentUser) throw new Error('Join a BunnyPoints room before enabling push.');
  if (!isPushConfigured()) throw new Error('Missing Worker URL or VAPID public key.');

  const registration = await getServiceWorkerRegistration();
  if (!registration) throw new Error('Could not register sw.js.');

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToUint8Array(PUSH_CONFIG.vapidPublicKey)
    });
  }
  await callPushWorker('/subscribe', {
    roomCode: activeRoomCode,
    role: isOwnerMode ? 'owner' : 'bunny',
    appId,
    subscription: subscription.toJSON()
  });
  return subscription;
}

async function dispatchRolePushNotification(targetRole, category, subject, messageBody) {
  const prefs = state[getRolePushPrefsKey(targetRole)];
  const preferenceKey = category === 'scheduled' ? 'tasks' : category;
  if (!prefs || !prefs.enabled || (preferenceKey && prefs[preferenceKey] === false)) return false;
  if (!activeRoomCode || !currentUser || !isPushConfigured()) return false;
  try {
    await callPushWorker('/notify', {
      roomCode: activeRoomCode,
      targetRole,
      senderRole: isOwnerMode ? 'owner' : 'bunny',
      appId,
      category: category || 'general',
      title: subject,
      body: messageBody
    });
    return true;
  } catch (err) {
    console.warn('No se pudo mandar el push:', err);
    return false;
  }
}

function getServiceWorkerRegistration() {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null);
  if (swRegistrationPromise) return swRegistrationPromise;
  const swUrl = new URL('./sw.js', window.location.href);
  const swScope = new URL('./', window.location.href);
  swRegistrationPromise = navigator.serviceWorker.register(swUrl, { scope: swScope })
    .then(() => navigator.serviceWorker.ready)
    .catch((err) => {
      console.warn('Error registrando sw.js:', err);
      swRegistrationPromise = null;
      return null;
    });
  return swRegistrationPromise;
}

async function triggerDeviceNotification(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const options = { body, silent: false, vibrate: [120, 60, 120] };
  try {
    const reg = await getServiceWorkerRegistration();
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(title, options);
      return;
    }
  } catch (e) {}
  try {
    new Notification(title, options);
  } catch (e) {}
}

function detectAndAlertNewIncomingNotifications() {
  const roleTarget = isOwnerMode ? 'owner' : 'bunny';
  const matching = (state.notifications || []).filter(n => n.target === roleTarget);

  if (!isInitialSnapshotLoaded) {
    matching.forEach(n => seenNotificationIds.add(n.id));
    isInitialSnapshotLoaded = true;
    return;
  }

  const freshOnes = matching.filter(n => !seenNotificationIds.has(n.id));
  matching.forEach(n => seenNotificationIds.add(n.id));

  if (freshOnes.length > 0) {
    const newest = freshOnes[0];
    showToast(`${newest.icon} ${newest.title}`);
  }
}

async function requestSystemNotificationPermission() {
  if (!('Notification' in window)) {
    showToast('This browser does not support system notifications.');
    updateNotifPermissionLabel();
    return;
  }
  try {
    const permission = Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();
    updateNotifPermissionLabel();
    if (permission !== 'granted') {
      showToast('Allow notifications in your browser settings to receive push alerts.');
      return;
    }
    await subscribeCurrentDeviceToPush();
    await triggerDeviceNotification('BunnyPoints Push Ready 🐰', 'This device is subscribed to BunnyPoints push alerts.');
    showToast('This device is subscribed to push alerts! 🔔✨');
  } catch (err) {
    console.warn('Fallo al activar push:', err);
    showToast(err.message || 'Could not enable push alerts ⚠️');
  }
}

function updateNotifPermissionLabel() {
  const el = document.getElementById('notifPermissionStatusText');
  if (!el) return;
  if (!('Notification' in window)) {
    el.textContent = 'In-app banner alerts active';
  } else if (Notification.permission === 'granted') {
    el.textContent = 'System notifications allowed';
  } else if (Notification.permission === 'denied') {
    el.textContent = 'Browser blocked — using in-app alerts';
  } else {
    el.textContent = 'Tap Enable Alerts to subscribe this device';
  }
}

function openAlertsModal() {
  markCurrentRoleAlertsRead();
  renderAlertsModalList();
  renderAll();
  document.getElementById('alertsModal').classList.remove('hidden');
}

function renderAlertsModalList() {
  const roleTarget = isOwnerMode ? 'owner' : 'bunny';
  document.getElementById('alertsRoleSubtitle').textContent = isOwnerMode
    ? `Showing notifications for ${state.partnerName} (Owner)`
    : `Showing notifications for ${state.userName} (Bunny)`;

  const list = (state.notifications || []).filter(n => n.target === roleTarget);
  const container = document.getElementById('alertsListContainer');

  if (list.length === 0) {
    container.innerHTML = `
      <div class="surface-soft rounded-2xl p-5 text-center space-y-1">
        <div class="text-2xl">🔔</div>
        <div class="text-xs font-bold">No notifications yet</div>
        <div class="text-[11px] opacity-70">${isOwnerMode
          ? `You'll be notified when ${escapeHtml(state.userName)} completes tasks or redeems rewards.`
          : `You'll be notified when ${escapeHtml(state.partnerName)} adds tasks, updates points, or when scheduled task times arrive.`
        }</div>
      </div>`;
    return;
  }

  container.innerHTML = list.map(item => `
    <div class="surface-soft rounded-2xl p-3 flex items-start gap-2.5">
      <div class="w-8 h-8 rounded-full bg-white/80 text-[#5A434B] flex items-center justify-center text-base shrink-0">
        ${escapeHtml(item.icon || '🔔')}
      </div>
      <div class="min-w-0 flex-1">
        <div class="text-xs font-bold leading-snug">${escapeHtml(item.title)}</div>
        <div class="text-[11px] opacity-80 leading-snug mt-0.5">${escapeHtml(item.body)}</div>
        <div class="text-[10px] opacity-60 mt-1">${escapeHtml(item.createdAt)}</div>
      </div>
    </div>
  `).join('');
}

async function clearAlertsForCurrentRole() {
  const roleTarget = isOwnerMode ? 'owner' : 'bunny';
  const toClear = (state.notifications || []).filter(n => n.target === roleTarget);
  const schedKeys = toClear.map(n => n.eventKey).filter(Boolean);
  markSchedKeysDismissed(schedKeys);

  state.notifications = (state.notifications || []).filter(n => n.target !== roleTarget);
  await saveState();
  renderAlertsModalList();
  showToast('Notifications cleared 🧹');
}

// Revisar tareas programadas segun la hora local
function getLocalDateKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getLocalCurrentHHMM() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

async function checkScheduledTaskTimes() {
  if (!activeRoomCode || !Array.isArray(state.tasks) || state.tasks.length === 0) return;
  const nowHHMM = getLocalCurrentHHMM();
  const dateKey = getLocalDateKey();
  const dismissedSet = getDismissedSchedKeys();
  let addedAny = false;

  for (const task of state.tasks) {
    if (!task.scheduledTime) continue;
    if (task.status !== 'todo' && task.status !== 'rejected') continue;
    if (task.scheduledTime <= nowHHMM) {
      const eventKey = `sched_${task.id}_${dateKey}_${task.scheduledTime}`;
      if (dismissedSet.has(eventKey)) continue;

      const created = pushSharedNotification(
        'bunny',
        '⏰',
        `Time for: ${task.emoji} ${task.title}`,
        `Scheduled for ${task.scheduledTime} (your local time) • +${task.points} BunnyPoints`,
        eventKey
      );
      if (created) {
        addedAny = true;
        dispatchRolePushNotification(
          'bunny',
          'scheduled',
          `Time for: ${task.emoji} ${task.title}`,
          `Scheduled for ${task.scheduledTime} (your local time) • +${task.points} BunnyPoints`
        );
      }
    }
  }

  if (addedAny) {
    await saveState();
  }
}

function startScheduleTicker() {
  if (scheduleTickerInterval) clearInterval(scheduleTickerInterval);
  checkScheduledTaskTimes();
  scheduleTickerInterval = setInterval(checkScheduledTaskTimes, 25000);
}

// Conexion con Firebase y salas
async function initApp() {
  const dot = document.getElementById('welcomeSyncDot');
  const label = document.getElementById('welcomeSyncLabel');
  updateNotifPermissionLabel();
  getServiceWorkerRegistration();

  if (firebaseConfig) {
    try {
      const app = initializeApp(firebaseConfig);
      auth = getAuth(app);
      db = getFirestore(app);

      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        const cred = await signInWithCustomToken(auth, __initial_auth_token);
        currentUser = cred.user;
      } else {
        const cred = await signInAnonymously(auth);
        currentUser = cred.user;
      }

      isCloudReady = Boolean(currentUser && db);
      dot.className = 'w-2 h-2 rounded-full bg-[#5EB589]';
      label.textContent = 'Real-Time Cloud Sync Ready';
    } catch (err) {
      console.warn('Aviso al iniciar Firebase:', err);
      isCloudReady = false;
      dot.className = 'w-2 h-2 rounded-full bg-[#FFACC7]';
      label.textContent = 'Local Device Mode (Add Firebase Config to Sync)';
    }
  } else {
    dot.className = 'w-2 h-2 rounded-full bg-[#FFACC7]';
    label.textContent = 'Local Device Mode (Paste Firebase Config to Sync)';
  }

  const params = new URLSearchParams(window.location.search);
  const targetRoom = normalizeRoomCode(params.get('room')) || normalizeRoomCode(localStorage.getItem('bunnyPoints_activeRoomCode'));

  if (targetRoom) {
    await connectToRoom(targetRoom, getSavedRoleForRoom(targetRoom) === 'owner');
  } else {
    showWelcomeOverlay();
  }
}

function showWelcomeOverlay() {
  document.getElementById('welcomeOverlay').classList.remove('hidden');
  document.getElementById('mainAppContainer').classList.add('hidden');
  document.getElementById('bottomNavBar').classList.add('hidden');
}

function showMainApp() {
  document.getElementById('welcomeOverlay').classList.add('hidden');
  document.getElementById('mainAppContainer').classList.remove('hidden');
  document.getElementById('bottomNavBar').classList.remove('hidden');
}

async function handleWelcomeCreate() {
  const bunnyName = document.getElementById('welcomeBunnyNameInput').value.trim() || 'BunBun';
  const ownerTitle = document.getElementById('welcomeOwnerTitleInput').value.trim() || 'Owner';
  const rawPin = document.getElementById('welcomeOwnerPinInput').value.trim();

  if (!/^\d{4}$/.test(rawPin)) {
    showToast('Please enter a 4-digit Owner PIN (e.g. 1234) 🔐');
    return;
  }

  const newCode = generateRandomRoomCode();
  const newSpaceData = {
    ...JSON.parse(JSON.stringify(DEFAULT_ROOM_DATA)),
    userName: bunnyName,
    partnerName: ownerTitle,
    ownerPin: rawPin,
    ownerUid: currentUser ? currentUser.uid : '',
    createdAt: Date.now()
  };

  if (isCloudReady && currentUser) {
    try {
      await setDoc(getRoomDocRef(newCode), newSpaceData);
    } catch (err) {
      console.error('Error creando sala:', err);
      showToast('Could not create cloud room, saved locally 🐰');
    }
  }

  saveLocalRoomBackup(newCode, newSpaceData);
  state = newSpaceData;
  await connectToRoom(newCode, true);
  showToast(`Created ${newCode}! Share it with ${bunnyName} ✨`);
}

async function handleWelcomeJoin() {
  const code = normalizeRoomCode(document.getElementById('welcomeJoinCodeInput').value);
  if (!code) {
    showToast('Enter a valid Room Code first 🏠');
    return;
  }

  if (isCloudReady && currentUser) {
    try {
      const snap = await getDoc(getRoomDocRef(code));
      if (!snap.exists()) {
        showToast(`Space "${code}" not found—check the code! 🐰`);
        return;
      }
      state = sanitizeRoomData(snap.data());
      saveLocalRoomBackup(code, state);
    } catch (err) {
      console.error('Error buscando sala:', err);
      showToast('Error connecting to space 🐾');
      return;
    }
  } else {
    const local = loadLocalRoomBackup(code);
    if (!local) {
      showToast(`Space "${code}" not found locally 🐰`);
      return;
    }
    state = local;
  }

  await connectToRoom(code, false);
  showToast(`Joined ${code} as ${state.userName}!`);
}

async function connectToRoom(roomCode, startAsOwner = false) {
  if (typeof unsubscribeSnapshot === 'function') {
    unsubscribeSnapshot();
    unsubscribeSnapshot = null;
  }

  activeRoomCode = roomCode;
  isOwnerMode = startAsOwner;
  saveSavedRoleForRoom(roomCode, isOwnerMode);
  manualThemeOverride = null;
  seenNotificationIds = new Set();
  isInitialSnapshotLoaded = false;

  try {
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('room', roomCode);
    window.history.replaceState({}, '', nextUrl.toString());
  } catch (e) {}

  const cached = loadLocalRoomBackup(roomCode);
  if (cached) state = cached;

  saveLocalRoomBackup(roomCode, state);
  applyEffectiveTheme();
  renderAll();
  showMainApp();
  startScheduleTicker();
  startPresenceHeartbeat();

  if (isCloudReady && currentUser) {
    const roomRef = getRoomDocRef(roomCode);
    try {
      const initialSnap = await getDoc(roomRef);
      if (initialSnap.exists()) {
        state = sanitizeRoomData(initialSnap.data());
        if (!getSavedRoleForRoom(roomCode) && state.ownerUid && state.ownerUid === currentUser.uid) {
          isOwnerMode = true;
          saveSavedRoleForRoom(roomCode, true);
        }
        saveLocalRoomBackup(roomCode, state);
        applyEffectiveTheme();
        renderAll();
        detectAndAlertNewIncomingNotifications();
        checkScheduledTaskTimes();
      }
    } catch (e) {
      console.warn('Aviso en lectura inicial:', e);
    }

    unsubscribeSnapshot = onSnapshot(
      roomRef,
      (snapshot) => {
        if (snapshot.exists()) {
          state = sanitizeRoomData(snapshot.data());
          saveLocalRoomBackup(roomCode, state);
          renderAll();
          detectAndAlertNewIncomingNotifications();
        }
      },
      (error) => {
        console.error('Error en snapshot:', error);
      }
    );
  } else {
    isInitialSnapshotLoaded = true;
  }
}

async function saveState() {
  if (!activeRoomCode) return;
  (state.notifications || []).forEach(n => seenNotificationIds.add(n.id));
  saveLocalRoomBackup(activeRoomCode, state);
  renderAll();

  if (isCloudReady && currentUser) {
    try {
      await updateDoc(getRoomDocRef(activeRoomCode), {
        ...state,
        bunnyEmailPrefs: deleteField(),
        ownerEmailPrefs: deleteField(),
        emailJsConfig: deleteField()
      });
    } catch (err) {
      try {
        await setDoc(getRoomDocRef(activeRoomCode), { ...state });
      } catch (e) {
        console.error('No se pudo guardar en Firestore:', e);
        showToast('Sync warning: attachment may be too large for cloud 🐾');
      }
    }
  }
}

function leaveSpaceToWelcome() {
  if (typeof unsubscribeSnapshot === 'function') {
    unsubscribeSnapshot();
    unsubscribeSnapshot = null;
  }
  if (scheduleTickerInterval) {
    clearInterval(scheduleTickerInterval);
    scheduleTickerInterval = null;
  }
  if (presenceHeartbeatInterval) {
    clearInterval(presenceHeartbeatInterval);
    presenceHeartbeatInterval = null;
  }
  clearSavedRoleForRoom(activeRoomCode);
  activeRoomCode = null;
  isOwnerMode = false;
  manualThemeOverride = null;
  document.body.classList.remove('starlight-mode');
  try {
    localStorage.removeItem('bunnyPoints_activeRoomCode');
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete('room');
    window.history.replaceState({}, '', nextUrl.toString());
  } catch (e) {}
  showWelcomeOverlay();
}

// Roles y tema
function handleRoleToggle() {
  if (isOwnerMode) {
    isOwnerMode = false;
    saveSavedRoleForRoom(activeRoomCode, false);
    manualThemeOverride = null;
    applyEffectiveTheme();
    renderAll();
    showToast(`Switched back to ${state.userName}'s Bunny Mode 🐰`);
  } else {
    document.getElementById('pinUnlockInput').value = '';
    document.getElementById('pinModal').classList.remove('hidden');
    setTimeout(() => document.getElementById('pinUnlockInput').focus(), 80);
  }
}

function submitOwnerPin() {
  const entered = document.getElementById('pinUnlockInput').value.trim();
  const expected = String(state.ownerPin || '1234');
  if (entered === expected) {
    isOwnerMode = true;
    saveSavedRoleForRoom(activeRoomCode, true);
    if (currentUser && !state.ownerUid) {
      state.ownerUid = currentUser.uid;
      saveState();
    }
    manualThemeOverride = null;
    closeModal('pinModal');
    applyEffectiveTheme();
    renderAll();
    showToast(`Hello, ${state.partnerName}! Owner Mode unlocked 👑`);
  } else {
    showToast('Incorrect 4-digit PIN 🔐');
  }
}

function getEffectiveTheme() {
  return manualThemeOverride || (isOwnerMode ? 'starlight' : 'daylight');
}

function applyEffectiveTheme() {
  const isDark = getEffectiveTheme() === 'starlight';
  document.body.classList.toggle('starlight-mode', isDark);
  document.getElementById('moonIcon').classList.toggle('hidden', isDark);
  document.getElementById('sunIcon').classList.toggle('hidden', !isDark);
  const label = document.getElementById('themeModeLabel');
  if (label) {
    label.textContent = isDark ? 'Starlight Dark Mode' : 'Daylight Pastel';
  }
}

function toggleTheme() {
  manualThemeOverride = getEffectiveTheme() === 'daylight' ? 'starlight' : 'daylight';
  applyEffectiveTheme();
  showToast(manualThemeOverride === 'starlight' ? '🌙 Starlight Dark mode' : '☀️ Daylight Pastel mode');
}

function handleGreetingClick() {
  if (isOwnerMode) switchTab('settings');
  else handleRoleToggle();
}

function handleProfileBadgeClick() {
  switchTab('settings');
}

function copyTextFallback(text, successMsg) {
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'absolute';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    showToast(successMsg);
  } catch (e) {
    showToast(`Code: ${activeRoomCode}`);
  }
}

function copyRoomCode() {
  if (!activeRoomCode) return;
  copyTextFallback(activeRoomCode, `Copied Room Code: ${activeRoomCode} 📋`);
}

function copyInviteLink() {
  if (!activeRoomCode) return;
  const shareUrl = new URL(window.location.href);
  shareUrl.searchParams.set('room', activeRoomCode);
  copyTextFallback(shareUrl.toString(), 'Copied invite link to send to your partner! 🔗');
}

function showToast(message) {
  const toast = document.getElementById('toast');
  document.getElementById('toastText').textContent = message;
  toast.classList.remove('opacity-0', '-translate-y-3');
  toast.classList.add('opacity-100', 'translate-y-0');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove('opacity-100', 'translate-y-0');
    toast.classList.add('opacity-0', '-translate-y-3');
  }, 2600);
}

function switchTab(tabName) {
  currentActiveTab = tabName;
  const views = ['home', 'tasks', 'chat', 'ledger', 'shop', 'settings'];
  views.forEach(v => {
    document.getElementById(`view-${v}`).classList.toggle('hidden', v !== tabName);

    const navBtn = document.getElementById(`nav-${v}`);
    if (navBtn) {
      navBtn.classList.toggle('text-[#E07A9E]', v === tabName);
      navBtn.classList.toggle('font-bold', v === tabName);
      navBtn.classList.toggle('opacity-60', v !== tabName);
      navBtn.classList.toggle('font-semibold', v !== tabName);
    }

    const sideBtn = document.getElementById(`side-nav-${v}`);
    if (sideBtn) {
      sideBtn.classList.toggle('bg-[#FFD6E5]/55', v === tabName);
      sideBtn.classList.toggle('text-[#E07A9E]', v === tabName);
      sideBtn.classList.toggle('font-bold', v === tabName);
      sideBtn.classList.toggle('opacity-75', v !== tabName);
      sideBtn.classList.toggle('font-semibold', v !== tabName);
    }
  });

  if (tabName === 'settings') {
    populateSettingsInputs();
    updateNotifPermissionLabel();
  }
  if (tabName === 'chat') {
    markChatRead();
    renderAll();
    setTimeout(scrollChatToBottom, 50);
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function populateSettingsInputs() {
  document.getElementById('settingsUserNameInput').value = state.userName;
  document.getElementById('settingsPartnerNameInput').value = state.partnerName;
  document.getElementById('settingsPartnerRoleInput').value = state.partnerRole;
  document.getElementById('settingsOwnerPinInput').value = state.ownerPin || '1234';
  renderPushNotificationSettings();
}

// Tareas y pruebas
function openAddTaskModal() {
  if (!isOwnerMode) {
    handleRoleToggle();
    return;
  }
  document.getElementById('taskEmojiInput').value = '💧';
  document.getElementById('taskTitleInput').value = '';
  document.getElementById('taskPointsInput').value = 15;
  document.getElementById('taskPenaltyInput').value = 0;
  document.getElementById('taskScheduledTimeInput').value = '';

  newTaskRequireProof = false;
  updateProofSwitchUI();
  document.getElementById('taskProofHintInput').value = 'Photo / Screenshot';

  newTaskRepeatable = true;
  updateRepeatableSwitchUI();

  document.getElementById('addTaskModal').classList.remove('hidden');
}

function setScheduledTimePreset(hhmm) {
  document.getElementById('taskScheduledTimeInput').value = hhmm;
}

function toggleTaskProofSwitch() {
  newTaskRequireProof = !newTaskRequireProof;
  updateProofSwitchUI();
}

function updateProofSwitchUI() {
  setSwitchUi('taskRequireProofToggle', 'taskRequireProofKnob', 'bg-[#FFACC7]', newTaskRequireProof);
  document.getElementById('taskProofHintWrapper').classList.toggle('hidden', !newTaskRequireProof);
}

function setProofPreset(text) {
  document.getElementById('taskProofHintInput').value = text;
}

function toggleTaskRepeatableSwitch() {
  newTaskRepeatable = !newTaskRepeatable;
  updateRepeatableSwitchUI();
}

function updateRepeatableSwitchUI() {
  setSwitchUi('taskRepeatableToggle', 'taskRepeatableKnob', 'bg-[#98D8B5]', newTaskRepeatable);
}

async function submitNewTask() {
  if (!isOwnerMode) return;
  const emoji = document.getElementById('taskEmojiInput').value.trim() || '✅';
  const title = document.getElementById('taskTitleInput').value.trim();
  const points = parseInt(document.getElementById('taskPointsInput').value, 10);
  const penalty = Math.max(0, parseInt(document.getElementById('taskPenaltyInput').value, 10) || 0);
  const scheduledTime = document.getElementById('taskScheduledTimeInput').value.trim() || '';
  const proofHint = newTaskRequireProof
    ? (document.getElementById('taskProofHintInput').value.trim() || 'Photo or short video')
    : '';

  if (!title) {
    showToast('Enter a task description first! ✅');
    return;
  }
  if (isNaN(points) || points <= 0) {
    showToast('Set a point reward above 0 🥕');
    return;
  }

  state.tasks.unshift({
    id: Date.now(),
    emoji,
    title,
    points,
    penalty,
    scheduledTime,
    requireProof: newTaskRequireProof,
    proofHint,
    repeatable: newTaskRepeatable,
    status: 'todo',
    proofDataUrl: '',
    proofMediaType: '',
    proofNote: '',
    submittedAt: ''
  });

  const timeNote = scheduledTime ? ` at ${scheduledTime}` : '';
  const addedTaskBody = `${state.partnerName} added a task${timeNote} (+${points} pts)${newTaskRequireProof ? ` • Proof: ${proofHint}` : ''}`;
  pushSharedNotification('bunny', '📋', `New Task: ${emoji} ${title}`, addedTaskBody);
  dispatchRolePushNotification('bunny', 'addedTasks', `New Task: ${emoji} ${title}`, addedTaskBody);

  closeModal('addTaskModal');
  await saveState();
  await checkScheduledTaskTimes();
  showToast(`Added task for ${state.userName}! ✨`);
}

async function deleteTask(taskId) {
  if (!isOwnerMode) {
    showToast('Only Owner can delete tasks 👑');
    return;
  }
  state.tasks = state.tasks.filter(t => t.id !== taskId);
  await saveState();
  showToast('Task removed 🐾');
}

async function resetTaskToTodo(taskId) {
  if (!isOwnerMode) return;
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) return;
  task.status = 'todo';
  task.proofDataUrl = '';
  task.proofMediaType = '';
  task.proofNote = '';
  task.submittedAt = '';
  await saveState();
  await checkScheduledTaskTimes();
  showToast(`Reset "${task.title}" for ${state.userName}! 🔄`);
}

async function handleBunnyTaskAction(taskId) {
  const task = state.tasks.find(t => t.id === taskId);
  if (!task || (task.status !== 'todo' && task.status !== 'rejected')) return;

  if (!task.requireProof) {
    task.status = 'review';
    task.proofDataUrl = '';
    task.proofMediaType = '';
    task.proofNote = '';
    task.submittedAt = formatNow();

    const doneNoProofBody = `${state.userName} completed "${task.title}" — ready for your review (+${task.points} pts)`;
    pushSharedNotification('owner', '✅', `${state.userName} completed: ${task.emoji} ${task.title}`, `Ready for your review (+${task.points} pts)`);
    dispatchRolePushNotification('owner', 'tasks', `${state.userName} completed: ${task.emoji} ${task.title}`, doneNoProofBody);

    await saveState();
    showToast(`Sent "${task.title}" to ${state.partnerName} for review! ⏳`);
  } else {
    openSubmitProofModal(task);
  }
}

function openSubmitProofModal(task) {
  activeProofTaskId = task.id;
  pendingProofDataUrl = '';
  pendingProofMediaType = '';

  document.getElementById('proofModalTaskTitle').textContent = `${task.emoji} ${task.title}`;
  document.getElementById('proofModalRequirementHint').textContent = `Required proof: ${task.proofHint || 'Photo or short video'}`;
  document.getElementById('proofFileInput').value = '';
  document.getElementById('proofFileLabelText').textContent = 'Tap to choose photo or short video';
  document.getElementById('proofBunnyNoteInput').value = '';
  document.getElementById('proofPreviewContainer').classList.add('hidden');
  document.getElementById('proofImagePreview').classList.add('hidden');
  document.getElementById('proofVideoPreview').classList.add('hidden');

  document.getElementById('submitProofModal').classList.remove('hidden');
}

// Achicar foto para que entre liviana en Firestore
function compressImageFile(file, maxWidth = 480, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handleProofFileSelected(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const previewBox = document.getElementById('proofPreviewContainer');
  const imgEl = document.getElementById('proofImagePreview');
  const vidEl = document.getElementById('proofVideoPreview');
  const metaEl = document.getElementById('proofFileMetaText');
  const labelEl = document.getElementById('proofFileLabelText');

  imgEl.classList.add('hidden');
  vidEl.classList.add('hidden');

  if (file.type.startsWith('image/')) {
    try {
      labelEl.textContent = 'Compressing photo... ✨';
      const compressedDataUrl = await compressImageFile(file, 480, 0.7);
      pendingProofDataUrl = compressedDataUrl;
      pendingProofMediaType = 'image';

      imgEl.src = compressedDataUrl;
      imgEl.classList.remove('hidden');
      previewBox.classList.remove('hidden');
      labelEl.textContent = file.name;
      metaEl.textContent = '📷 Photo ready to send!';
    } catch (err) {
      showToast('Could not read photo—try another image 🐰');
      labelEl.textContent = 'Tap to choose photo or short video';
    }
  } else if (file.type.startsWith('video/')) {
    const maxVideoBytes = 700 * 1024;
    if (file.size > maxVideoBytes) {
      pendingProofDataUrl = '';
      pendingProofMediaType = '';
      previewBox.classList.add('hidden');
      labelEl.textContent = 'Video too large—record a shorter 3–5 sec clip! 🎥';
      showToast('Video exceeds 700KB cloud limit—keep it to 3–5 seconds! 🎥');
      return;
    }
    try {
      labelEl.textContent = 'Preparing video clip... 🎥';
      const videoDataUrl = await readFileAsDataUrl(file);
      pendingProofDataUrl = videoDataUrl;
      pendingProofMediaType = 'video';

      vidEl.src = videoDataUrl;
      vidEl.classList.remove('hidden');
      previewBox.classList.remove('hidden');
      labelEl.textContent = file.name;
      metaEl.textContent = `🎥 Video ready (${Math.round(file.size / 1024)} KB)`;
    } catch (err) {
      showToast('Could not load video clip 🐰');
      labelEl.textContent = 'Tap to choose photo or short video';
    }
  } else {
    showToast('Please select a photo or video file 📷');
  }
}

async function confirmSubmitProof() {
  const task = state.tasks.find(t => t.id === activeProofTaskId);
  if (!task) return;

  if (task.requireProof && !pendingProofDataUrl) {
    showToast('Please attach a photo or short video first! 📷');
    return;
  }

  const note = document.getElementById('proofBunnyNoteInput').value.trim();
  task.status = 'review';
  task.proofDataUrl = pendingProofDataUrl;
  task.proofMediaType = pendingProofMediaType;
  task.proofNote = note;
  task.submittedAt = formatNow();

  const mediaTag = pendingProofMediaType === 'video' ? '🎥 video' : (pendingProofMediaType === 'image' ? '📷 photo' : 'completion');
  const doneProofBody = `${state.userName} finished "${task.title}" and attached ${mediaTag} proof for review (+${task.points} pts)${note ? ` • Note: "${note}"` : ''}`;
  pushSharedNotification('owner', '📷', `${state.userName} finished: ${task.emoji} ${task.title}`, `Attached ${mediaTag} proof for review (+${task.points} pts)`);
  dispatchRolePushNotification('owner', 'tasks', `${state.userName} finished: ${task.emoji} ${task.title}`, doneProofBody);

  closeModal('submitProofModal');
  await saveState();
  showToast(`Proof sent! Waiting for ${state.partnerName} to review ⏳`);
}

function openReviewTaskModal(taskId) {
  if (!isOwnerMode) {
    showToast(`Only ${state.partnerName} can approve or reject tasks 👑`);
    return;
  }
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) return;

  activeReviewTaskId = task.id;
  document.getElementById('reviewTaskTitle').textContent = `${task.emoji} ${task.title}`;
  document.getElementById('reviewTaskMeta').textContent = `Worth +${task.points} BunnyPoints • Submitted ${task.submittedAt || 'recently'}`;

  const noteEl = document.getElementById('reviewBunnyNote');
  if (task.proofNote) {
    noteEl.textContent = `"${task.proofNote}" — ${state.userName}`;
    noteEl.classList.remove('hidden');
  } else {
    noteEl.classList.add('hidden');
  }

  const imgEl = document.getElementById('reviewImageDisplay');
  const vidEl = document.getElementById('reviewVideoDisplay');
  const noMediaEl = document.getElementById('reviewNoMediaNotice');
  const zoomHintEl = document.getElementById('reviewTapZoomHint');

  imgEl.classList.add('hidden');
  vidEl.classList.add('hidden');
  noMediaEl.classList.add('hidden');
  zoomHintEl.classList.add('hidden');

  if (task.proofDataUrl && task.proofMediaType === 'image') {
    imgEl.src = task.proofDataUrl;
    imgEl.classList.remove('hidden');
    zoomHintEl.classList.remove('hidden');
  } else if (task.proofDataUrl && task.proofMediaType === 'video') {
    vidEl.src = task.proofDataUrl;
    vidEl.classList.remove('hidden');
  } else {
    noMediaEl.classList.remove('hidden');
  }

  document.getElementById('reviewAcceptPointsInput').value = task.points;
  document.getElementById('reviewRejectPenaltyInput').value = task.penalty || 0;
  document.getElementById('reviewTaskModal').classList.remove('hidden');
}

function openFullscreenImage(src) {
  if (!src) return;
  document.getElementById('fullscreenImageEl').src = src;
  document.getElementById('fullscreenImageModal').classList.remove('hidden');
}

async function handleOwnerAcceptTask() {
  if (!isOwnerMode) return;
  const task = state.tasks.find(t => t.id === activeReviewTaskId);
  if (!task) return;

  const awarded = Math.max(0, parseInt(document.getElementById('reviewAcceptPointsInput').value, 10) || 0);
  state.points += awarded;
  state.activity.unshift({
    id: Date.now(),
    type: 'earn',
    amount: awarded,
    note: `Completed task: ${task.emoji} ${task.title}`,
    time: formatNow()
  });

  task.status = 'approved';
  task.proofDataUrl = '';
  task.proofMediaType = '';

  const acceptBody = `${state.partnerName} accepted "${task.title}" and rewarded +${awarded} BunnyPoints! New balance: ${state.points} pts.`;
  pushSharedNotification('bunny', '🎉', `Task Approved: +${awarded} BunnyPoints!`, `${state.partnerName} accepted "${task.title}"`);
  dispatchRolePushNotification('bunny', 'tasks', `Task Approved: +${awarded} BunnyPoints!`, acceptBody);

  closeModal('reviewTaskModal');
  await saveState();
  showToast(`Approved! +${awarded} BunnyPoints awarded to ${state.userName} 🎉`);
}

async function handleOwnerRejectTask() {
  if (!isOwnerMode) return;
  const task = state.tasks.find(t => t.id === activeReviewTaskId);
  if (!task) return;

  const penalty = Math.max(0, parseInt(document.getElementById('reviewRejectPenaltyInput').value, 10) || 0);
  if (penalty > 0) {
    state.points = Math.max(0, state.points - penalty);
  }
  state.activity.unshift({
    id: Date.now(),
    type: 'spend',
    amount: -penalty,
    note: penalty > 0 ? `Task rejected: ${task.emoji} ${task.title}` : `Task needs redo: ${task.emoji} ${task.title}`,
    time: formatNow()
  });

  task.status = 'rejected';
  task.proofDataUrl = '';
  task.proofMediaType = '';
  task.proofNote = '';
  task.submittedAt = '';

  const rejectTitle = penalty > 0 ? `Task Rejected (-${penalty} pts)` : 'Task Needs Redo';
  const rejectBody = `${state.partnerName} rejected "${task.title}"${penalty > 0 ? ` and penalized -${penalty} pts (Balance: ${state.points} pts)` : ' — tap to try again'}`;
  pushSharedNotification('bunny', '🐾', rejectTitle, rejectBody);
  dispatchRolePushNotification('bunny', 'tasks', rejectTitle, rejectBody);

  closeModal('reviewTaskModal');
  await saveState();
  showToast(penalty > 0
    ? `Rejected (-${penalty} pts). ${state.userName} can redo it 🐾`
    : `Rejected—${state.userName} can redo the task 🔄`
  );
}

// Puntos y tienda
function notifyPointsChange(delta, note) {
  const title = delta >= 0 ? `+${delta} BunnyPoints from ${state.partnerName}!` : `${delta} BunnyPoints from ${state.partnerName}`;
  const body = `${note} • Balance: ${state.points} pts`;
  pushSharedNotification('bunny', delta >= 0 ? '🥕' : '💔', title, body);
  dispatchRolePushNotification('bunny', 'points', title, body);
}

async function quickAdjustPoints(delta, note) {
  if (!isOwnerMode) {
    showToast('Unlock Owner Mode to adjust points ♕');
    return;
  }
  state.points = Math.max(0, state.points + delta);
  state.activity.unshift({
    id: Date.now(),
    type: delta >= 0 ? 'earn' : 'spend',
    amount: delta,
    note,
    time: formatNow()
  });
  notifyPointsChange(delta, note);
  await saveState();
  showToast(`${delta >= 0 ? '+' : ''}${delta} BunnyPoints! 🥕`);
}

function openPointsModal() {
  if (!isOwnerMode) {
    handleRoleToggle();
    return;
  }
  setPointsMode('add');
  document.getElementById('pointsAmountInput').value = 15;
  document.getElementById('pointsReasonInput').value = '';
  document.getElementById('pointsModal').classList.remove('hidden');
}

function setPointsMode(mode) {
  currentPointsMode = mode;
  const addBtn = document.getElementById('modeAddBtn');
  const subBtn = document.getElementById('modeSubBtn');
  if (mode === 'add') {
    addBtn.className = 'py-2 rounded-xl bg-[#D4F0E0] text-[#3F6350] font-bold text-xs transition cursor-pointer';
    subBtn.className = 'py-2 rounded-xl opacity-70 font-bold text-xs transition cursor-pointer';
  } else {
    subBtn.className = 'py-2 rounded-xl bg-[#FFD6E5] text-[#5A434B] font-bold text-xs transition cursor-pointer';
    addBtn.className = 'py-2 rounded-xl opacity-70 font-bold text-xs transition cursor-pointer';
  }
}

async function submitPointsModal() {
  if (!isOwnerMode) return;
  const rawVal = parseInt(document.getElementById('pointsAmountInput').value, 10);
  if (isNaN(rawVal) || rawVal <= 0) {
    showToast('Please enter a valid number 🐰');
    return;
  }
  const delta = currentPointsMode === 'add' ? rawVal : -rawVal;
  const note = document.getElementById('pointsReasonInput').value.trim() || (currentPointsMode === 'add' ? 'Earned BunnyPoints 🥕' : 'Points deducted 🐾');

  state.points = Math.max(0, state.points + delta);
  state.activity.unshift({
    id: Date.now(),
    type: delta >= 0 ? 'earn' : 'spend',
    amount: delta,
    note,
    time: formatNow()
  });
  notifyPointsChange(delta, note);

  closeModal('pointsModal');
  await saveState();
  showToast(`${delta >= 0 ? '+' : ''}${delta} pts logged! ✨`);
}

async function redeemReward(rewardId) {
  if (isOwnerMode) {
    showToast(`Switch to ${state.userName}'s Bunny Mode to redeem rewards 🐰`);
    return;
  }

  const reward = state.rewards.find(r => r.id === rewardId);
  if (!reward) return;

  if (state.points < reward.cost) {
    showToast(`Need ${reward.cost - state.points} more BunnyPoints! 🥕`);
    return;
  }

  state.points -= reward.cost;
  state.activity.unshift({
    id: Date.now(),
    type: 'spend',
    amount: -reward.cost,
    note: `Redeemed: ${reward.emoji} ${reward.title}`,
    time: formatNow()
  });

  const redeemTitle = `${state.userName} redeemed: ${reward.emoji} ${reward.title}`;
  const redeemBody = `Spent ${reward.cost} BunnyPoints • ${state.points} pts remaining`;
  pushSharedNotification('owner', '🎁', redeemTitle, redeemBody);
  dispatchRolePushNotification('owner', 'redeems', redeemTitle, redeemBody);

  await saveState();
  showToast(`Redeemed ${reward.title}! 🎉`);
}

function openAddRewardModal() {
  if (!isOwnerMode) {
    handleRoleToggle();
    return;
  }
  document.getElementById('rewardEmojiInput').value = '🍓';
  document.getElementById('rewardTitleInput').value = '';
  document.getElementById('rewardCostInput').value = 50;
  document.getElementById('addRewardModal').classList.remove('hidden');
}

async function submitNewReward() {
  if (!isOwnerMode) return;
  const emoji = document.getElementById('rewardEmojiInput').value.trim() || '🎀';
  const title = document.getElementById('rewardTitleInput').value.trim();
  const cost = parseInt(document.getElementById('rewardCostInput').value, 10);

  if (!title) {
    showToast('Give your reward a cute name! 🎀');
    return;
  }
  if (isNaN(cost) || cost <= 0) {
    showToast('Set a point cost above 0 🥕');
    return;
  }

  state.rewards.push({ id: Date.now(), emoji, title, cost });
  closeModal('addRewardModal');
  await saveState();
  showToast("Added to Owner's Shop! ✨");
}

async function deleteReward(rewardId) {
  if (!isOwnerMode) {
    showToast('Only Owner can remove rewards ♕');
    return;
  }
  state.rewards = state.rewards.filter(r => r.id !== rewardId);
  await saveState();
  showToast('Reward removed 🐾');
}

async function saveSettingsFromTab() {
  if (!isOwnerMode) {
    showToast('Unlock Owner Mode first ♕');
    return;
  }
  const nextPin = document.getElementById('settingsOwnerPinInput').value.trim();
  if (!/^\d{4}$/.test(nextPin)) {
    showToast('Owner PIN must be 4 digits 🔐');
    return;
  }

  state.userName = document.getElementById('settingsUserNameInput').value.trim() || 'BunBun';
  state.partnerName = document.getElementById('settingsPartnerNameInput').value.trim() || 'Owner';
  state.partnerRole = document.getElementById('settingsPartnerRoleInput').value.trim() || 'Caretaker';
  state.ownerPin = nextPin;
  await saveState();
  showToast('Space settings saved! ✨');
}

async function clearHistory() {
  if (!isOwnerMode) return;
  state.activity = [];
  await saveState();
  showToast('Activity ledger cleared 🧹');
}

function openConfirmResetModal() {
  if (!isOwnerMode) return;
  document.getElementById('resetModal').classList.remove('hidden');
}

async function confirmResetApp() {
  if (!isOwnerMode) return;
  state = {
    ...JSON.parse(JSON.stringify(DEFAULT_ROOM_DATA)),
    userName: state.userName,
    partnerName: state.partnerName,
    partnerRole: state.partnerRole,
    ownerPin: state.ownerPin
  };
  closeModal('resetModal');
  await saveState();
  switchTab('home');
  showToast('Points, tasks & shop reset to fresh defaults! 🐰');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function formatNow() {
  const d = new Date();
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' • ' +
         d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Chat, estado en linea y fotos de perfil
function getReadChatKey() {
  return `bunnyPoints_readChat_${activeRoomCode || 'default'}_${isOwnerMode ? 'owner' : 'bunny'}`;
}

function getLastReadChatId() {
  try {
    return Number(localStorage.getItem(getReadChatKey()) || 0);
  } catch (e) {
    return 0;
  }
}

function markChatRead() {
  const msgs = state.messages || [];
  if (msgs.length === 0) return;
  try {
    localStorage.setItem(getReadChatKey(), String(msgs[msgs.length - 1].id));
  } catch (e) {}
}

async function sendChatMessage() {
  const input = document.getElementById('chatMessageInput');
  const text = input.value.trim();
  if (!text) return;

  const senderRole = isOwnerMode ? 'owner' : 'bunny';
  const senderName = isOwnerMode ? state.partnerName : state.userName;

  if (!Array.isArray(state.messages)) state.messages = [];
  state.messages.push({
    id: Date.now(),
    sender: senderRole,
    senderName,
    text,
    time: formatNow()
  });

  state.messages = state.messages.slice(-70);
  state[isOwnerMode ? 'ownerLastSeen' : 'bunnyLastSeen'] = Date.now();

  dispatchRolePushNotification(
    isOwnerMode ? 'bunny' : 'owner',
    'chat',
    `New message from ${senderName} 💬`,
    `${senderName}: "${text}"`
  );

  input.value = '';
  markChatRead();
  await saveState();
  scrollChatToBottom();
}

async function clearChatHistory() {
  if (!isOwnerMode) return;
  state.messages = [];
  await saveState();
  showToast('Chat cleared 🧹');
}

function scrollChatToBottom() {
  const box = document.getElementById('chatMessagesContainer');
  if (box) box.scrollTop = box.scrollHeight;
}

async function sendPresenceHeartbeat(isLeaving = false) {
  if (!activeRoomCode) return;
  const field = isOwnerMode ? 'ownerLastSeen' : 'bunnyLastSeen';
  const val = isLeaving ? 0 : Date.now();
  state[field] = val;
  saveLocalRoomBackup(activeRoomCode, state);

  if (isCloudReady && currentUser) {
    try {
      await updateDoc(getRoomDocRef(activeRoomCode), { [field]: val });
    } catch (e) {}
  }
}

function startPresenceHeartbeat() {
  if (presenceHeartbeatInterval) clearInterval(presenceHeartbeatInterval);
  sendPresenceHeartbeat(false);
  presenceHeartbeatInterval = setInterval(() => {
    if (document.visibilityState === 'visible') {
      sendPresenceHeartbeat(false);
    }
    renderAll();
  }, 20000);
}

function formatPresenceStatus(lastSeenMs) {
  if (!lastSeenMs) return { online: false, label: 'Offline' };
  const diffSec = Math.floor((Date.now() - lastSeenMs) / 1000);
  if (diffSec < 40) return { online: true, label: 'Online now 🟢' };
  if (diffSec < 3600) return { online: false, label: `Active ${Math.max(1, Math.floor(diffSec / 60))}m ago` };
  if (diffSec < 86400) return { online: false, label: `Active ${Math.floor(diffSec / 3600)}h ago` };
  return { online: false, label: 'Offline' };
}

async function handleProfileAvatarUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const compressedAvatar = await compressImageFile(file, 160, 0.72);
    if (isOwnerMode) state.ownerAvatar = compressedAvatar;
    else state.bunnyAvatar = compressedAvatar;
    await saveState();
    showToast('Profile photo updated! ✨');
  } catch (e) {
    showToast('Could not process image 🐰');
  }
  event.target.value = '';
}

async function removeCurrentProfileAvatar() {
  if (isOwnerMode) state.ownerAvatar = '';
  else state.bunnyAvatar = '';
  await saveState();
  showToast('Profile photo removed 🐾');
}

// Dibujar pantalla
const pawSvgMini = `
  <svg class="w-4 h-4 text-[#5A434B]" viewBox="0 0 24 24" fill="currentColor">
    <ellipse cx="12" cy="15.5" rx="4.3" ry="3.3"/>
    <circle cx="6.8" cy="10.8" r="1.7"/>
    <circle cx="10.1" cy="8.4" r="1.8"/>
    <circle cx="13.9" cy="8.4" r="1.8"/>
    <circle cx="17.2" cy="10.8" r="1.7"/>
  </svg>`;

function renderAll() {
  const greetingHtml = isOwnerMode
    ? `Hello, <span class="underline decoration-[#FFACC7] decoration-wavy decoration-2 underline-offset-4">${escapeHtml(state.partnerName)}</span>`
    : `Hi, <span class="underline decoration-[#FFACC7] decoration-wavy decoration-2 underline-offset-4">${escapeHtml(state.userName)}</span>`;

  document.getElementById('greetingContainer').innerHTML = greetingHtml;
  const desktopGreetingEl = document.getElementById('desktopGreetingContainer');
  if (desktopGreetingEl) desktopGreetingEl.innerHTML = greetingHtml;

  document.getElementById('headerRoleEmoji').textContent = isOwnerMode ? '👑' : '🐰';
  document.getElementById('headerRoleText').textContent = isOwnerMode ? 'Owner Mode' : 'Bunny Mode';
  document.getElementById('headerLockIcon').textContent = isOwnerMode ? '🔓' : '🔒';
  document.getElementById('headerRoomCodeText').textContent = activeRoomCode || 'BUNNY-0000';
  document.getElementById('sideRoomCodeText').textContent = activeRoomCode || 'BUNNY-0000';
  document.getElementById('settingsRoomCodeDisplay').textContent = activeRoomCode || 'BUNNY-0000';

  const roleTarget = isOwnerMode ? 'owner' : 'bunny';
  const roleAlerts = (state.notifications || []).filter(n => n.target === roleTarget);
  const readSet = getReadNotifIds();
  const unreadAlerts = roleAlerts.filter(n => !readSet.has(n.id));

  const alertDot = document.getElementById('headerAlertDot');
  const bannerEl = document.getElementById('liveAlertBanner');
  if (roleAlerts.length > 0) {
    const latest = roleAlerts[0];
    document.getElementById('liveAlertBannerIcon').textContent = latest.icon || '🔔';
    document.getElementById('liveAlertBannerTitle').textContent = latest.title;
    document.getElementById('liveAlertBannerSub').textContent = latest.body;
    const unreadPill = document.getElementById('liveAlertUnreadPill');
    if (unreadAlerts.length > 0) {
      alertDot.classList.remove('hidden');
      unreadPill.textContent = unreadAlerts.length > 1 ? `${unreadAlerts.length} New` : 'New';
      unreadPill.className = 'text-[10px] md:text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FFD6E5] text-[#5A434B] shrink-0';
    } else {
      alertDot.classList.add('hidden');
      unreadPill.textContent = 'Alerts';
      unreadPill.className = 'text-[10px] md:text-xs font-bold px-2.5 py-0.5 rounded-full surface-soft opacity-75 shrink-0';
    }
    bannerEl.classList.remove('hidden');
  } else {
    alertDot.classList.add('hidden');
    bannerEl.classList.add('hidden');
  }

  const syncBadge = document.getElementById('settingsSyncStatusBadge');
  const syncDot = document.getElementById('syncIndicatorDot');
  const sideSyncDot = document.getElementById('sideSyncDot');
  if (isCloudReady) {
    syncBadge.textContent = '☁️ Cloud Synced';
    syncBadge.className = 'text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#D4F0E0] text-[#3F6350]';
    syncDot.className = 'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#D4F0E0] border-2 border-white';
    if (sideSyncDot) sideSyncDot.className = 'w-2 h-2 rounded-full bg-[#5EB589]';
  } else {
    syncBadge.textContent = '📱 Local Mode';
    syncBadge.className = 'text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#E6D9FF] text-[#4C3D6B]';
    syncDot.className = 'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#FFCCA8] border-2 border-white';
    if (sideSyncDot) sideSyncDot.className = 'w-2 h-2 rounded-full bg-[#FFACC7]';
  }

  document.getElementById('heroBalanceLabel').firstChild.textContent = isOwnerMode
    ? `${state.userName}'s BunnyPoints `
    : 'Your BunnyPoints ';
  document.getElementById('pointsBalanceDisplay').textContent = state.points;
  document.getElementById('shopBalanceDisplay').textContent = state.points;

  document.getElementById('homeLogCarrotsBtn').classList.toggle('hidden', !isOwnerMode);
  const quickControls = document.getElementById('homeQuickAddControls');
  quickControls.classList.toggle('hidden', !isOwnerMode);
  quickControls.classList.toggle('flex', isOwnerMode);
  document.getElementById('homeBunnyHint').classList.toggle('hidden', isOwnerMode);

  document.getElementById('partnerNameDisplay').textContent = state.partnerName;
  document.getElementById('partnerCardActionBtn').textContent = isOwnerMode ? 'Bunny Mode' : 'Owner Mode';

  document.getElementById('homeAddTaskBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('tasksAddBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('ledgerLogEntryBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('clearHistoryBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('shopAddRewardBtn').classList.toggle('hidden', !isOwnerMode);

  document.getElementById('tasksTabSubtitle').textContent = isOwnerMode
    ? `Assign tasks & review ${state.userName}'s proof submissions`
    : 'Complete tasks & attach proof to earn carrots';

  document.getElementById('settingsRoleTitle').textContent = isOwnerMode
    ? `Owner Mode Active (${state.partnerName}) 👑`
    : `Bunny Mode Active (${state.userName}) 🐰`;
  document.getElementById('settingsRoleSubtitle').textContent = isOwnerMode
    ? 'Lock to return to Bunny Mode & Daylight Pastel theme'
    : 'Unlock Owner Mode with your 4-digit PIN';
  document.getElementById('settingsRoleToggleBtn').textContent = isOwnerMode ? 'Lock Bunny Mode' : 'Unlock Owner';
  document.getElementById('ownerRoomEditCard').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('ownerResetCard').classList.toggle('hidden', !isOwnerMode);
  renderPushNotificationSettings();

  const reviewTasks = state.tasks.filter(t => t.status === 'review');
  const activeTodoTasks = state.tasks.filter(t => t.status === 'todo' || t.status === 'rejected');
  const badgeCount = isOwnerMode ? reviewTasks.length : activeTodoTasks.length;

  const navTasksBadge = document.getElementById('navTasksBadge');
  const sideNavTasksBadge = document.getElementById('sideNavTasksBadge');
  const homeTasksCountBadge = document.getElementById('homeTasksCountBadge');
  if (badgeCount > 0) {
    navTasksBadge.textContent = badgeCount;
    navTasksBadge.classList.remove('hidden');
    if (sideNavTasksBadge) {
      sideNavTasksBadge.textContent = badgeCount;
      sideNavTasksBadge.classList.remove('hidden');
    }
    homeTasksCountBadge.textContent = isOwnerMode ? `${reviewTasks.length} to review` : `${activeTodoTasks.length} to do`;
    homeTasksCountBadge.classList.remove('hidden');
  } else {
    navTasksBadge.classList.add('hidden');
    if (sideNavTasksBadge) sideNavTasksBadge.classList.add('hidden');
    homeTasksCountBadge.classList.add('hidden');
  }

  const reviewBanner = document.getElementById('tasksReviewSummaryBanner');
  if (reviewTasks.length > 0) {
    reviewBanner.classList.remove('hidden');
    document.getElementById('tasksReviewSummaryText').textContent = isOwnerMode
      ? `${reviewTasks.length} task${reviewTasks.length > 1 ? 's' : ''} awaiting your review!`
      : `${reviewTasks.length} task${reviewTasks.length > 1 ? 's' : ''} under revision by ${state.partnerName}`;
  } else {
    reviewBanner.classList.add('hidden');
  }

  const orderMap = { review: 0, rejected: 1, todo: 2, approved: 3 };
  const sortedTasks = [...state.tasks].sort((a, b) => (orderMap[a.status] ?? 9) - (orderMap[b.status] ?? 9));

  const homeTasksEl = document.getElementById('homeTasksPreview');
  homeTasksEl.innerHTML = sortedTasks.length === 0
    ? `<p class="text-sm opacity-65 py-1">No tasks yet.</p>`
    : sortedTasks.slice(0, 3).map(t => renderTaskCard(t, false)).join('');

  const fullTasksEl = document.getElementById('fullTasksList');
  fullTasksEl.innerHTML = sortedTasks.length === 0
    ? `
      <div class="surface-card rounded-[24px] p-6 text-center space-y-2 md:col-span-2">
        <div class="text-2xl">✅</div>
        <p class="text-sm font-bold">No tasks assigned yet</p>
        <p class="text-xs opacity-70">${isOwnerMode ? 'Tap "+ Add Task" above to create tasks for your bunny!' : `Ask ${escapeHtml(state.partnerName)} to add tasks for you!`}</p>
      </div>`
    : sortedTasks.map(t => renderTaskCard(t, true)).join('');

  const homeShopEl = document.getElementById('homeShopPreview');
  homeShopEl.innerHTML = state.rewards.length === 0
    ? `<p class="text-sm opacity-65 py-1">No rewards yet.</p>`
    : state.rewards.slice(0, 2).map(r => renderRewardCard(r, false)).join('');

  const fullShopEl = document.getElementById('fullShopList');
  fullShopEl.innerHTML = state.rewards.length === 0
    ? `
      <div class="surface-card rounded-[24px] p-6 text-center space-y-2 lg:col-span-2">
        <div class="text-2xl">🛍️</div>
        <p class="text-sm font-bold">No rewards in your shop yet</p>
        <p class="text-xs opacity-70">${isOwnerMode ? 'Tap "+ Add Reward" above to create custom treats!' : `Ask ${escapeHtml(state.partnerName)} to add rewards to the shop!`}</p>
      </div>`
    : state.rewards.map(r => renderRewardCard(r, isOwnerMode)).join('');

  const homeActEl = document.getElementById('homeActivityList');
  const homeLedgerLink = document.getElementById('homeClearHistoryBtn');
  if (state.activity.length === 0) {
    homeActEl.innerHTML = `<p class="text-sm opacity-65 py-1">No activity yet.</p>`;
    homeLedgerLink.classList.add('hidden');
  } else {
    homeLedgerLink.classList.remove('hidden');
    homeActEl.innerHTML = state.activity.slice(0, 3).map(item => renderActivityItem(item)).join('');
  }

  const fullLedgerEl = document.getElementById('fullLedgerList');
  const clearWrapper = document.getElementById('clearLedgerWrapper');
  if (state.activity.length === 0) {
    const emptyLedgerSubtitle = isOwnerMode
      ? `Your ${escapeHtml(state.userName)} hasn't earned or redeemed any BunnyPoints yet.`
      : 'Earn or redeem BunnyPoints to see your history here.';
    fullLedgerEl.innerHTML = `
      <div class="surface-card rounded-[24px] p-6 text-center space-y-1.5 md:col-span-2">
        <div class="text-2xl">🥕</div>
        <p class="text-sm font-bold">No activity yet</p>
        <p class="text-xs opacity-70">${emptyLedgerSubtitle}</p>
      </div>`;
    clearWrapper.classList.add('hidden');
  } else {
    clearWrapper.classList.remove('hidden');
    fullLedgerEl.innerHTML = state.activity.map(item => renderActivityItem(item)).join('');
  }

  const myAvatar = isOwnerMode ? state.ownerAvatar : state.bunnyAvatar;
  const otherAvatar = isOwnerMode ? state.bunnyAvatar : state.ownerAvatar;
  const otherName = isOwnerMode ? state.userName : state.partnerName;
  const otherLastSeen = isOwnerMode ? state.bunnyLastSeen : state.ownerLastSeen;
  const presence = formatPresenceStatus(otherLastSeen);

  const headerImg = document.getElementById('headerProfileImg');
  const headerPaw = document.getElementById('headerDefaultPawIcon');
  headerImg.classList.toggle('hidden', !myAvatar);
  headerPaw.classList.toggle('hidden', Boolean(myAvatar));
  if (myAvatar) headerImg.src = myAvatar;

  const settingsImg = document.getElementById('settingsAvatarPreviewImg');
  const settingsEmoji = document.getElementById('settingsAvatarFallbackEmoji');
  const removeAvatarBtn = document.getElementById('removeAvatarBtn');
  document.getElementById('settingsAvatarTitle').textContent = isOwnerMode
    ? `${state.partnerName}'s Profile Photo`
    : `${state.userName}'s Profile Photo`;
  settingsImg.classList.toggle('hidden', !myAvatar);
  settingsEmoji.classList.toggle('hidden', Boolean(myAvatar));
  removeAvatarBtn.classList.toggle('hidden', !myAvatar);
  if (myAvatar) settingsImg.src = myAvatar;
  else settingsEmoji.textContent = isOwnerMode ? '👑' : '🐰';

  const partnerImg = document.getElementById('partnerCardAvatarImg');
  const partnerPaw = document.getElementById('partnerCardDefaultPaw');
  partnerImg.classList.toggle('hidden', !state.ownerAvatar);
  partnerPaw.classList.toggle('hidden', Boolean(state.ownerAvatar));
  if (state.ownerAvatar) partnerImg.src = state.ownerAvatar;

  const ownerPresence = formatPresenceStatus(state.ownerLastSeen);
  document.getElementById('partnerPresenceText').textContent = `${state.partnerRole} • ${ownerPresence.label}`;
  document.getElementById('partnerOnlineDot').className = `absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
    ownerPresence.online ? 'bg-[#5EB589]' : 'bg-[#B59CA5]'
  }`;

  document.getElementById('chatHeaderPartnerName').textContent = otherName;
  document.getElementById('chatHeaderPresenceText').textContent = presence.label;
  document.getElementById('chatHeaderOnlineDot').className = `absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
    presence.online ? 'bg-[#5EB589]' : 'bg-[#B59CA5]'
  }`;

  const chatHeadImg = document.getElementById('chatHeaderAvatarImg');
  const chatHeadEmoji = document.getElementById('chatHeaderAvatarEmoji');
  chatHeadImg.classList.toggle('hidden', !otherAvatar);
  chatHeadEmoji.classList.toggle('hidden', Boolean(otherAvatar));
  if (otherAvatar) chatHeadImg.src = otherAvatar;
  else chatHeadEmoji.textContent = isOwnerMode ? '🐰' : '👑';
  document.getElementById('clearChatBtn').classList.toggle('hidden', !isOwnerMode);

  const myRole = isOwnerMode ? 'owner' : 'bunny';
  if (currentActiveTab === 'chat') markChatRead();
  const lastReadId = getLastReadChatId();
  const unreadChats = (state.messages || []).filter(m => m.sender !== myRole && m.id > lastReadId).length;

  const navChatBadge = document.getElementById('navChatBadge');
  const sideNavChatBadge = document.getElementById('sideNavChatBadge');
  const showChatBadge = unreadChats > 0 && currentActiveTab !== 'chat';
  navChatBadge.classList.toggle('hidden', !showChatBadge);
  if (showChatBadge) navChatBadge.textContent = unreadChats;
  if (sideNavChatBadge) {
    sideNavChatBadge.classList.toggle('hidden', !showChatBadge);
    if (showChatBadge) sideNavChatBadge.textContent = unreadChats;
  }

  const chatBox = document.getElementById('chatMessagesContainer');
  const msgs = state.messages || [];
  if (msgs.length === 0) {
    chatBox.innerHTML = `
      <div class="my-auto text-center space-y-1.5 py-8">
        <div class="text-3xl">💌</div>
        <div class="text-sm font-bold">No messages yet</div>
        <div class="text-xs opacity-70">Say hi to ${escapeHtml(otherName)}!</div>
      </div>`;
  } else {
    const wasNearBottom = chatBox.scrollHeight - chatBox.scrollTop - chatBox.clientHeight < 90;
    chatBox.innerHTML = msgs.map(m => {
      const isMe = m.sender === myRole;
      const avatarUrl = m.sender === 'owner' ? state.ownerAvatar : state.bunnyAvatar;
      const fallbackEmoji = m.sender === 'owner' ? '👑' : '🐰';
      const avatarHtml = avatarUrl
        ? `<img src="${avatarUrl}" class="w-7 h-7 rounded-full object-cover border border-white shrink-0" alt="" />`
        : `<div class="w-7 h-7 rounded-full bg-[#FFF0F5] border border-[#F9DCE6] flex items-center justify-center text-xs shrink-0">${fallbackEmoji}</div>`;

      return `
        <div class="flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}">
          ${!isMe ? avatarHtml : ''}
          <div class="max-w-[78%] space-y-0.5">
            <div class="px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold leading-snug break-words ${
              isMe
                ? 'bg-[#FFD6E5] text-[#5A434B] rounded-br-xs'
                : 'surface-soft rounded-bl-xs'
            }">
              ${escapeHtml(m.text)}
            </div>
            <div class="text-[10px] opacity-60 px-1 ${isMe ? 'text-right' : 'text-left'}">
              ${escapeHtml(m.time)}
            </div>
          </div>
          ${isMe ? avatarHtml : ''}
        </div>`;
    }).join('');
    if (wasNearBottom) scrollChatToBottom();
  }
}

function renderTaskCard(t, showOwnerManageControls) {
  const timeBadge = t.scheduledTime
    ? `<span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFCCA8]/75 text-[#5A434B]">⏰ ${escapeHtml(t.scheduledTime)}</span>`
    : '';

  const proofBadge = t.requireProof
    ? `<span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E6D9FF] text-[#4C3D6B]">📷 ${escapeHtml(t.proofHint || 'Proof required')}</span>`
    : `<span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D4F0E0]/80 text-[#3F6350]">✨ No proof needed</span>`;

  const penaltyBadge = (isOwnerMode && t.penalty > 0)
    ? `<span class="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFD6E5]/80 text-[#8F4360]">-${t.penalty} pts if rejected</span>`
    : '';

  const rejectedBadge = (t.status === 'rejected')
    ? `<span class="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFD6E5] text-[#8F4360]">✕ Rejected — Redo</span>`
    : '';

  let actionHtml = '';
  if (t.status === 'todo' || t.status === 'rejected') {
    if (isOwnerMode) {
      actionHtml = `
        <span class="px-3 py-1.5 rounded-full surface-soft text-[11px] font-bold opacity-75">
          ${t.status === 'rejected' ? 'Needs Redo' : `Waiting on ${escapeHtml(state.userName)}`}
        </span>`;
    } else {
      actionHtml = `
        <button onclick="handleBunnyTaskAction(${t.id})"
          class="px-3.5 py-1.5 rounded-full text-xs font-bold transition active:scale-95 cursor-pointer ${
            t.requireProof
              ? 'bg-[#FFD6E5] text-[#5A434B] shadow-xs'
              : 'bg-[#D4F0E0] text-[#3F6350] shadow-xs'
          }">
          ${t.requireProof ? '📷 Attach Proof' : '✓ Complete'}
        </button>`;
    }
  } else if (t.status === 'review') {
    actionHtml = isOwnerMode
      ? `<button onclick="openReviewTaskModal(${t.id})" class="px-3.5 py-1.5 rounded-full bg-[#FFCCA8] text-[#5A434B] text-xs font-bold shadow-xs active:scale-95 transition animate-pulse cursor-pointer">⏳ Review Proof</button>`
      : `<span class="px-3 py-1.5 rounded-full bg-[#FFCCA8]/65 text-[#5A434B] text-[11px] font-bold">⏳ Under Revision</span>`;
  } else if (t.status === 'approved') {
    actionHtml = (isOwnerMode && t.repeatable)
      ? `<button onclick="resetTaskToTodo(${t.id})" class="px-3.5 py-1.5 rounded-full bg-[#D4F0E0] text-[#3F6350] text-[11px] font-bold active:scale-95 transition cursor-pointer">🔄 Reset Again</button>`
      : `<span class="px-3 py-1.5 rounded-full bg-[#D4F0E0]/80 text-[#3F6350] text-[11px] font-bold">✓ Accepted (+${t.points})</span>`;
  }

  let ownerInlineProofHtml = '';
  if (isOwnerMode && t.status === 'review' && t.proofDataUrl) {
    ownerInlineProofHtml = t.proofMediaType === 'video'
      ? `<div class="pt-1"><video src="${t.proofDataUrl}" class="w-full max-h-40 rounded-xl bg-black" controls playsinline></video></div>`
      : `<div onclick="openReviewTaskModal(${t.id})" class="pt-1 cursor-pointer"><img src="${t.proofDataUrl}" class="w-full max-h-40 object-cover rounded-xl border border-[#F9DCE6]" alt="Submitted proof preview" /></div>`;
  }

  return `
    <div class="surface-card rounded-[22px] p-3.5 md:p-4 space-y-2.5 ${t.status === 'approved' ? 'opacity-80' : ''}">
      <div class="flex items-start justify-between gap-2.5">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-11 h-11 rounded-2xl bg-[#FFF0F5] border border-[#F9DCE6] flex items-center justify-center text-xl shrink-0 mt-0.5">
            ${escapeHtml(t.emoji)}
          </div>
          <div class="min-w-0 space-y-1">
            <div class="font-bold text-sm leading-snug ${t.status === 'approved' ? 'line-through opacity-75' : ''}">
              ${escapeHtml(t.title)}
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-xs font-bold text-[#E07A9E]">+${t.points} pts</span>
              ${timeBadge}
              ${proofBadge}
              ${penaltyBadge}
              ${rejectedBadge}
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          ${actionHtml}
          ${showOwnerManageControls && isOwnerMode ? `
            <button onclick="deleteTask(${t.id})" aria-label="Delete task"
              class="w-7 h-7 rounded-full surface-soft text-xs opacity-60 hover:opacity-100 flex items-center justify-center cursor-pointer">
              ✕
            </button>` : ''}
        </div>
      </div>
      ${ownerInlineProofHtml}
    </div>
  `;
}

function renderRewardCard(r, showDelete) {
  const canAfford = state.points >= r.cost;
  const actionButtonHtml = isOwnerMode
    ? `<span class="px-3 py-1 rounded-full surface-soft text-[11px] font-bold opacity-75">Bunny only</span>`
    : `<button onclick="redeemReward(${r.id})"
        class="px-3.5 py-1.5 rounded-full text-xs font-bold transition active:scale-95 cursor-pointer ${
          canAfford ? 'bg-[#D4F0E0] text-[#3F6350] shadow-xs' : 'surface-soft opacity-60'
        }">
        Redeem
      </button>`;

  return `
    <div class="surface-card rounded-[22px] p-3.5 md:p-4 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0 flex-1">
        <div class="w-11 h-11 rounded-2xl bg-[#FFF0F5] border border-[#F9DCE6] flex items-center justify-center text-xl shrink-0">
          ${escapeHtml(r.emoji)}
        </div>
        <div class="min-w-0 flex-1">
          <div class="font-bold text-sm leading-snug break-words">${escapeHtml(r.title)}</div>
          <div class="text-xs font-bold text-[#E07A9E] mt-0.5">${r.cost} BunnyPoints</div>
        </div>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        ${actionButtonHtml}
        ${showDelete ? `
          <button onclick="deleteReward(${r.id})" aria-label="Delete reward"
            class="w-7 h-7 rounded-full surface-soft text-xs opacity-60 hover:opacity-100 flex items-center justify-center cursor-pointer">
            ✕
          </button>` : ''}
      </div>
    </div>
  `;
}

function renderActivityItem(item) {
  const isEarn = item.amount > 0;
  const isNeutral = item.amount === 0;
  const badgeStyle = isEarn
    ? 'bg-[#D4F0E0]/70 text-[#3F6350]'
    : (isNeutral ? 'bg-[#E6D9FF]/80 text-[#4C3D6B]' : 'bg-[#FFD6E5]/70 text-[#8F4360]');
  const iconBg = isEarn ? 'bg-[#D4F0E0]' : (isNeutral ? 'bg-[#E6D9FF]' : 'bg-[#FFD6E5]');

  return `
    <div class="surface-card rounded-[20px] px-4 py-3 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-9 h-9 rounded-full ${iconBg} flex items-center justify-center shrink-0">
          ${pawSvgMini}
        </div>
        <div class="min-w-0 flex-1">
          <div class="font-bold text-xs sm:text-sm leading-snug break-words">${escapeHtml(item.note)}</div>
          <div class="text-[11px] opacity-65 mt-0.5">${escapeHtml(item.time)}</div>
        </div>
      </div>
      <span class="font-bold text-xs px-2.5 py-1 rounded-full shrink-0 ${badgeStyle}">
        ${isEarn ? '+' : ''}${item.amount}
      </span>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

Object.assign(window, {
  handleWelcomeCreate,
  handleWelcomeJoin,
  leaveSpaceToWelcome,
  handleRoleToggle,
  submitOwnerPin,
  toggleTheme,
  handleGreetingClick,
  handleProfileBadgeClick,
  copyRoomCode,
  copyInviteLink,
  switchTab,
  openAddTaskModal,
  setScheduledTimePreset,
  toggleTaskProofSwitch,
  setProofPreset,
  toggleTaskRepeatableSwitch,
  submitNewTask,
  deleteTask,
  resetTaskToTodo,
  handleBunnyTaskAction,
  handleProofFileSelected,
  confirmSubmitProof,
  openReviewTaskModal,
  openFullscreenImage,
  handleOwnerAcceptTask,
  handleOwnerRejectTask,
  quickAdjustPoints,
  openPointsModal,
  setPointsMode,
  submitPointsModal,
  redeemReward,
  openAddRewardModal,
  submitNewReward,
  deleteReward,
  saveSettingsFromTab,
  clearHistory,
  openConfirmResetModal,
  confirmResetApp,
  openAlertsModal,
  clearAlertsForCurrentRole,
  requestSystemNotificationPermission,
  closeModal,
  sendChatMessage,
  clearChatHistory,
  handleProfileAvatarUpload,
  removeCurrentProfileAvatar,
  toggleRolePushNotifications,
  saveRolePushPreferences,
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    sendPresenceHeartbeat(false);
  }
});

window.addEventListener('beforeunload', () => {
  sendPresenceHeartbeat(true);
});

window.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('form').forEach(f => f.setAttribute('autocomplete', 'off'));
  document.querySelectorAll('input:not([type="file"])').forEach(inp => {
    inp.setAttribute('autocomplete', inp.type === 'password' ? 'one-time-code' : 'off');
  });
  getServiceWorkerRegistration();
  initApp();
});
