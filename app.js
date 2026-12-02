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
    console.warn('Configuración rara en __firebase_config', e);
  }
} else if (
  STANDALONE_FIREBASE_CONFIG.projectId &&
  !STANDALONE_FIREBASE_CONFIG.projectId.startsWith('YOUR_')
) {
  firebaseConfig = STANDALONE_FIREBASE_CONFIG;
}

// Ejemplos iniciales de tareas (solo 2). Se borran automáticamente cuando Owner agrega una tarea real.
const EXAMPLE_TASKS = [
  {
    id: 101,
    emoji: '💧',
    title: 'Example: Drink 3 bottles of water',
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
    submittedAt: '',
    isPlaceholder: true
  },
  {
    id: 102,
    emoji: '🛌',
    title: 'Example: Bedtime on time',
    points: 15,
    penalty: 5,
    scheduledTime: '22:00',
    requireProof: false,
    proofHint: '',
    repeatable: true,
    status: 'todo',
    proofDataUrl: '',
    proofMediaType: '',
    proofNote: '',
    submittedAt: '',
    isPlaceholder: true
  }
];

// Ejemplos iniciales de recompensas (solo 2). Se borran automáticamente cuando Owner agrega una recompensa real.
const EXAMPLE_REWARDS = [
  { id: 1, emoji: '🐰', title: 'Example: Head Pats & Cuddles', cost: 25, isPlaceholder: true },
  { id: 2, emoji: '🍰', title: 'Example: Sweet Treat', cost: 75, isPlaceholder: true }
];

// Datos base cuando se crea una sala nueva
const DEFAULT_ROOM_DATA = {
  userName: 'BunBun',
  partnerName: 'Owner',
  partnerRole: 'Caretaker',
  ownerPin: '1234',
  points: 0,
  tasks: JSON.parse(JSON.stringify(EXAMPLE_TASKS)),
  rewards: JSON.parse(JSON.stringify(EXAMPLE_REWARDS)),
  activity: [],
  notifications: [],
  bunnyAvatar: '',
  ownerAvatar: '',
  bunnyLastSeen: 0,
  ownerLastSeen: 0,
  messages: [],
  bunnyReadChatId: 0,
  ownerReadChatId: 0,
  bunnyTimezone: '',
  bunnyCountry: '',
  bunnyCity: '',
  ownerTimezone: '',
  ownerCountry: '',
  ownerCity: '',
  dailyPenaltyDate: '',
  dailyTaskSnapshotDate: '',
  dailyTaskSnapshot: [],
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
// Guardamos qué paleta de colores eligió la persona ('blush', 'neutral', 'softboy') y si forzó día/noche
let currentPalette = localStorage.getItem('bunnyPoints_palette') || 'blush';
let manualThemeOverride = null;
let state = JSON.parse(JSON.stringify(DEFAULT_ROOM_DATA));
let currentPointsMode = 'add';
let currentActiveTab = 'home';
let currentLanguage = localStorage.getItem('bunnyPoints_language') || 'en';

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

function t(en, es) {
  return currentLanguage === 'es' ? es : en;
}

function getLocalizedRoleLabel(role) {
  if (role === 'owner') return t('Owner', 'Dueño');
  return t('Bunny', 'Conejito');
}

function getDisplayPartnerName() {
  const raw = String(state.partnerName || '').trim();
  if (!raw || raw.toLowerCase() === 'owner') return t('Owner', 'Dueño');
  return raw;
}

function getDisplayUserName() {
  const raw = String(state.userName || '').trim();
  if (!raw || raw.toLowerCase() === 'bunbun') return t('BunBun', 'Conejito');
  return raw;
}

function getDisplayPartnerRole() {
  const raw = String(state.partnerRole || '').trim();
  if (!raw || raw.toLowerCase() === 'caretaker') return t('Caretaker', 'Cuidador');
  return raw;
}

function localizeDynamicText(text) {
  if (currentLanguage !== 'es' || !text) return text;
  return String(text)
    .replace(/^Example:\s*Drink 3 bottles of water$/i, 'Ejemplo: Tomar 3 botellas de agua')
    .replace(/^Example:\s*Bedtime on time$/i, 'Ejemplo: Ir a dormir a horario')
    .replace(/^Example:\s*Head Pats & Cuddles$/i, 'Ejemplo: Mimos y caricias')
    .replace(/^Example:\s*Sweet Treat$/i, 'Ejemplo: Dulce favorito')
    .replace(/^Example:\s*/i, 'Ejemplo: ')
    .replace(/^Photo$/i, 'Foto')
    .replace(/^Photo \/ Screenshot$/i, 'Foto / captura')
    .replace(/^5 sec video$/i, 'Video de 5 s');
}

// Obtiene la referencia del documento de la sala en Firebase
function getRoomDocRef(roomCode) {
  return doc(db, 'artifacts', appId, 'public', 'data', 'bunnySpaces', roomCode);
}

// Limpia el código de sala para que siempre esté en mayúsculas y sin caracteres raros
function normalizeRoomCode(raw) {
  return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

// Crea un código aleatorio tipo BUNNY-A7K2
function generateRandomRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `BUNNY-${suffix}`;
}

// Guarda una copia local en el dispositivo por si falla internet
function saveLocalRoomBackup(roomCode, data) {
  try {
    localStorage.setItem('bunnyPoints_activeRoomCode', roomCode);
    localStorage.setItem(`bunnyPoints_space_${roomCode}`, JSON.stringify(data));
  } catch (e) {}
}

// Carga la copia local guardada en este navegador
function loadLocalRoomBackup(roomCode) {
  try {
    const raw = localStorage.getItem(`bunnyPoints_space_${roomCode}`);
    return raw ? sanitizeRoomData(JSON.parse(raw)) : null;
  } catch (e) {
    return null;
  }
}

// Recuerda si este dispositivo entró como Owner o Bunny en esta sala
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

// Asegura que todos los campos existan aunque la sala venga vieja de la nube
function sanitizeRoomData(raw) {
  const parsed = raw || {};
  const { bunnyEmailPrefs, ownerEmailPrefs, emailJsConfig, ...cleanParsed } = parsed;
  return {
    ...DEFAULT_ROOM_DATA,
    ...cleanParsed,
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : JSON.parse(JSON.stringify(EXAMPLE_TASKS)),
    rewards: Array.isArray(parsed.rewards) ? parsed.rewards : JSON.parse(JSON.stringify(EXAMPLE_REWARDS)),
    activity: Array.isArray(parsed.activity) ? parsed.activity : [],
    notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    bunnyPushPrefs: { ...DEFAULT_ROOM_DATA.bunnyPushPrefs, ...(parsed.bunnyPushPrefs || {}) },
    ownerPushPrefs: { ...DEFAULT_ROOM_DATA.ownerPushPrefs, ...(parsed.ownerPushPrefs || {}) }
  };
}

// Manejo de avisos leídos en la campanita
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

// Guarda qué avisos de horario ya se cerraron hoy para que no vuelvan a aparecer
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

// Agrega una notificación compartida para Owner o Bunny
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

// Configuración de notificaciones Push mediante Cloudflare Worker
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
  btn.classList.toggle('themed-toggle-off', !enabled);
  knob.classList.toggle('translate-x-5', Boolean(enabled));
  knob.classList.toggle('translate-x-0', !enabled);
}

function renderPushNotificationSettings() {
  const roleKey = getRolePushPrefsKey();
  const prefs = state[roleKey] || { enabled: false, tasks: true, addedTasks: true, points: true, redeems: true, chat: true };
  const roleLabel = isOwnerMode
    ? `${getDisplayPartnerName()} (${getLocalizedRoleLabel('owner')})`
    : `${getDisplayUserName()} (${getLocalizedRoleLabel('bunny')})`;
  const titleEl = document.getElementById('pushNotifCardTitle');
  if (!titleEl) return;

  titleEl.textContent = t(`Push Notifications (${roleLabel}) 🔔`, `Notificaciones push (${roleLabel}) 🔔`);
  document.getElementById('pushNotifCardSubtitle').textContent = prefs.enabled
    ? t('Push alerts enabled for this role on subscribed devices', 'Alertas push activadas para este rol en dispositivos suscritos')
    : t('Off — enable to receive push alerts on this role', 'Desactivado — activalo para recibir alertas push en este rol');

  setSwitchUi('pushNotifToggleBtn', 'pushNotifToggleKnob', 'themed-toggle-on', Boolean(prefs.enabled));
  document.getElementById('pushPrefTasks').checked = prefs.tasks !== false;
  document.getElementById('pushPrefAddedTasks').checked = prefs.addedTasks !== false;
  document.getElementById('pushPrefPoints').checked = prefs.points !== false;
  document.getElementById('pushPrefRedeems').checked = prefs.redeems !== false;
  document.getElementById('pushPrefChat').checked = prefs.chat !== false;
  document.getElementById('pushPrefTasksLabel').textContent = isOwnerMode
    ? t('Tasks completed by Bunny', 'Tareas completadas por Conejito')
    : t('Tasks approved / rejected', 'Tareas aprobadas o rechazadas');
}

async function toggleRolePushNotifications() {
  const roleKey = getRolePushPrefsKey();
  const current = state[roleKey] || {};
  state[roleKey] = { ...current, enabled: !current.enabled };
  renderPushNotificationSettings();
  await saveState();
  showToast(state[roleKey].enabled
    ? t('Push alerts enabled for this role 🔔', 'Alertas push activadas para este rol 🔔')
    : t('Push alerts paused for this role', 'Alertas push pausadas para este rol'));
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
  if (!silent) showToast(t('Push preferences saved 🔔', 'Preferencias push guardadas 🔔'));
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
    console.warn('No se pudo enviar la notificación push:', err);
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
    showToast(t('This browser does not support system notifications.', 'Este navegador no soporta notificaciones del sistema.'));
    updateNotifPermissionLabel();
    return;
  }
  try {
    const permission = Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();
    updateNotifPermissionLabel();
    if (permission !== 'granted') {
      showToast(t('Allow notifications in your browser settings to receive push alerts.', 'Permití las notificaciones en tu navegador para recibir alertas push.'));
      return;
    }
    await subscribeCurrentDeviceToPush();
    await triggerDeviceNotification(
      t('BunnyPoints Push Ready 🐰', 'Alertas push de BunnyPoints listas 🐰'),
      t('This device is subscribed to BunnyPoints push alerts.', 'Este dispositivo está suscrito a las alertas push de BunnyPoints.')
    );
    showToast(t('This device is subscribed to push alerts! 🔔✨', '¡Este dispositivo quedó suscrito a las alertas push! 🔔✨'));
  } catch (err) {
    console.warn('Fallo al activar push:', err);
    showToast(err.message || t('Could not enable push alerts ⚠️', 'No se pudieron activar las alertas push ⚠️'));
  }
}

function updateNotifPermissionLabel() {
  const el = document.getElementById('notifPermissionStatusText');
  if (!el) return;
  if (!('Notification' in window)) {
    el.textContent = t('In-app banner alerts active', 'Avisos internos de la app activos');
  } else if (Notification.permission === 'granted') {
    el.textContent = t('System notifications allowed', 'Notificaciones del sistema activadas');
  } else if (Notification.permission === 'denied') {
    el.textContent = t('Browser blocked — using in-app alerts', 'Bloqueadas en el navegador — usando avisos en la app');
  } else {
    el.textContent = t('Tap Enable Alerts to subscribe this device', 'Tocá «Activar avisos» para suscribir este dispositivo');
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
    ? t(`Showing notifications for ${getDisplayPartnerName()} (Owner)`, `Mostrando notificaciones de ${getDisplayPartnerName()} (Dueño)`)
    : t(`Showing notifications for ${getDisplayUserName()} (Bunny)`, `Mostrando notificaciones de ${getDisplayUserName()} (Conejito)`);

  const list = (state.notifications || []).filter(n => n.target === roleTarget);
  const container = document.getElementById('alertsListContainer');

  if (list.length === 0) {
    container.innerHTML = `
      <div class="surface-soft rounded-2xl p-5 text-center space-y-1">
        <div class="text-2xl">🔔</div>
        <div class="text-xs font-bold">${t('No notifications yet', 'Todavía no hay notificaciones')}</div>
        <div class="text-[11px] opacity-70">${isOwnerMode
          ? t(`You'll be notified when ${escapeHtml(getDisplayUserName())} completes tasks or redeems rewards.`, `Te vamos a avisar cuando ${escapeHtml(getDisplayUserName())} complete tareas o canjee premios.`)
          : t(`You'll be notified when ${escapeHtml(getDisplayPartnerName())} adds tasks, updates points, or when scheduled task times arrive.`, `Te vamos a avisar cuando ${escapeHtml(getDisplayPartnerName())} agregue tareas, actualice puntos o llegue la hora programada de una tarea.`)
        }</div>
      </div>`;
    return;
  }

  container.innerHTML = list.map(item => `
    <div class="surface-soft rounded-2xl p-3 flex items-start gap-2.5">
      <div class="w-8 h-8 rounded-full bg-white/80 text-[#394A44] flex items-center justify-center text-base shrink-0">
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
  showToast(t('Notifications cleared 🧹', 'Notificaciones borradas 🧹'));
}

// Revisa si llegó la hora programada de alguna tarea (ignorando los ejemplos de relleno)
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
    if (task.isPlaceholder) continue;
    if (!task.scheduledTime) continue;
    if (task.status !== 'todo' && task.status !== 'rejected') continue;
    if (task.scheduledTime <= nowHHMM) {
      const eventKey = `sched_${task.id}_${dateKey}_${task.scheduledTime}`;
      if (dismissedSet.has(eventKey)) continue;

      const created = pushSharedNotification(
        'bunny',
        '⏰',
        t(`Time for: ${task.emoji} ${task.title}`, `Hora de: ${task.emoji} ${task.title}`),
        t(`Scheduled for ${task.scheduledTime} (your local time) • +${task.points} BunnyPoints`, `Programada para las ${task.scheduledTime} (tu hora local) • +${task.points} BunnyPoints`),
        eventKey
      );
      if (created) {
        addedAny = true;
        dispatchRolePushNotification(
          'bunny',
          'scheduled',
          t(`Time for: ${task.emoji} ${task.title}`, `Hora de: ${task.emoji} ${task.title}`),
          t(`Scheduled for ${task.scheduledTime} (your local time) • +${task.points} BunnyPoints`, `Programada para las ${task.scheduledTime} (tu hora local) • +${task.points} BunnyPoints`)
        );
      }
    }
  }

  if (addedAny) {
    await saveState();
  }
}

// Penalización diaria si quedaron tareas reales sin hacer el día anterior (ignorando ejemplos)
async function applyDailyTaskPenalty() {
  if (isOwnerMode || !activeRoomCode || !Array.isArray(state.tasks)) return;
  const today = getLocalDateKey();
  const realTasks = state.tasks.filter(t => !t.isPlaceholder);

  if (!state.dailyPenaltyDate) {
    state.dailyPenaltyDate = today;
    state.dailyTaskSnapshotDate = today;
    state.dailyTaskSnapshot = realTasks.map(task => ({ id: task.id, status: task.status }));
    await saveState();
    return;
  }

  if (state.dailyPenaltyDate === today) return;

  const previousDayTasks = Array.isArray(state.dailyTaskSnapshot) ? state.dailyTaskSnapshot : [];
  const incomplete = previousDayTasks.some(task => task.status === 'todo' || task.status === 'rejected');

  state.dailyPenaltyDate = today;
  state.dailyTaskSnapshotDate = today;
  state.dailyTaskSnapshot = realTasks.map(task => ({ id: task.id, status: task.status }));

  if (incomplete) {
    state.points = Number(state.points || 0) - 5;
    state.activity.unshift({
      id: Date.now(),
      type: 'spend',
      amount: -5,
      note: currentLanguage === 'es' ? 'Penalización diaria por tareas incompletas' : 'Daily incomplete tasks penalty',
      time: formatNow()
    });
    pushSharedNotification(
      'bunny',
      '🥕',
      currentLanguage === 'es' ? 'Penalización diaria: -5 BunnyPoints' : 'Daily penalty: -5 BunnyPoints',
      currentLanguage === 'es' ? 'Quedaron tareas sin completar ayer.' : 'Some tasks were not completed yesterday.'
    );
  }

  await saveState();
}

function startScheduleTicker() {
  if (scheduleTickerInterval) clearInterval(scheduleTickerInterval);
  checkScheduledTaskTimes();
  applyDailyTaskPenalty();
  scheduleTickerInterval = setInterval(() => { checkScheduledTaskTimes(); applyDailyTaskPenalty(); }, 25000);
}

let welcomeSyncMode = 'connecting';

function refreshWelcomeSyncStatusLabel() {
  const dot = document.getElementById('welcomeSyncDot');
  const label = document.getElementById('welcomeSyncLabel');
  if (!dot || !label) return;

  if (welcomeSyncMode === 'cloud') {
    dot.className = 'w-2 h-2 rounded-full bg-[#5EB589]';
    label.textContent = t('Real-Time Cloud Sync Ready', 'Sincronización en la nube lista');
  } else if (welcomeSyncMode === 'local') {
    dot.className = 'w-2 h-2 rounded-full bg-[#FFACC7]';
    label.textContent = t('Local Device Mode', 'Modo local en este dispositivo');
  } else {
    dot.className = 'w-2 h-2 rounded-full bg-[#FFACC7]';
    label.textContent = t('Connecting...', 'Conectando...');
  }
}

// Inicio de la aplicación y conexión con Firebase
async function initApp() {
  const dot = document.getElementById('welcomeSyncDot');
  const label = document.getElementById('welcomeSyncLabel');
  updateNotifPermissionLabel();
  getServiceWorkerRegistration();
  applyEffectiveTheme();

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
      welcomeSyncMode = 'cloud';
      refreshWelcomeSyncStatusLabel();
    } catch (err) {
      console.warn('Aviso al iniciar Firebase:', err);
      isCloudReady = false;
      welcomeSyncMode = 'local';
      refreshWelcomeSyncStatusLabel();
    }
  } else {
    welcomeSyncMode = 'local';
    refreshWelcomeSyncStatusLabel();
  }

  const params = new URLSearchParams(window.location.search);
  const targetRoom = normalizeRoomCode(params.get('room')) || normalizeRoomCode(localStorage.getItem('bunnyPoints_activeRoomCode'));

  if (targetRoom) {
    await connectToRoom(targetRoom, getSavedRoleForRoom(targetRoom) === 'owner');
  } else {
    showWelcomeOverlay();
  }
}

// Diccionario de traducción Inglés <-> Español
const UI_TRANSLATIONS = {
  'Language': 'Idioma',
  'Theme': 'Tema',
  'Color Theme': 'Tema de colores',
  'Home': 'Inicio',
  'Tasks': 'Tareas',
  'Chat': 'Chat',
  'Settings': 'Configuración',
  'Ledger': 'Historial',
  'Shop': 'Tienda',
  'Language / Idioma': 'Idioma',
  'Your local time 🌍': 'Tu hora local 🌍',
  'Optional: let your partner see your current local time.': 'Opcional: permite que tu pareja vea tu hora local.',
  'Country (optional)': 'País (opcional)',
  'City (optional)': 'Ciudad (opcional)',
  'Choose time zone': 'Elegí una zona horaria',
  'Save time zone': 'Guardar zona horaria',
  'No messages yet': 'Todavía no hay mensajes',
  'Say hi to': 'Saludá a',
  'Clear chat': 'Borrar chat',
  'Write a cute message...': 'Escribí un mensaje...',
  'Save Space Settings 🐾': 'Guardar configuración 🐾',
  'Tasks & rewards for dynamics': 'Tareas y recompensas para dinámicas',
  'Rewards & Tasks': 'Recompensas y tareas',
  'Complete tasks & redeem treats ₊˚⊹ᰔ': 'Completá tareas y canjeá premios ₊˚⊹ᰔ',
  'Bunny Tasks ✿': 'Tareas para Conejito ✿',
  'Complete tasks & attach proof to earn carrots': 'Completá tareas y adjuntá pruebas para ganar zanahorias',
  '+ Add Task': '+ Agregar tarea',
  '+ Add': '+ Agregar',
  'Push & Sound Alerts 🔔': 'Avisos push y sonido 🔔',
  'Seen': 'Visto',
  'Offline': 'Desconectado',
  'Online now 🟢': 'En línea 🟢',
  'Settings ⋆˙⟡': 'Configuración ⋆˙⟡',
  'Connecting...': 'Conectando...',
  'Real-Time Cloud Sync Ready': 'Sincronización en la nube lista',
  'Local Device Mode (Add Firebase Config to Sync)': 'Modo local en este dispositivo',
  'Local Device Mode (Paste Firebase Config to Sync)': 'Modo local en este dispositivo',
  'Join Existing Space ഒ·˚': 'Unirse a un espacio existente ഒ·˚',
  'Partner': 'Pareja',
  'Enter the Room Code shared by your partner to connect to your shared Bunny Space in real time across phones, tablets, or PC.': 'Ingresá el código de sala que compartió tu pareja para conectarse en tiempo real desde celular, tablet o PC.',
  'Join': 'Unirse',
  'Create a New Space 🥕': 'Crear un espacio nuevo 🥕',
  'New': 'Nuevo',
  'Bunny Name': 'Nombre de Conejito',
  'Owner Title': 'Nombre del Dueño',
  '4-Digit Owner PIN (protects tasks & points)': 'PIN de 4 dígitos del Dueño (protege tareas y puntos)',
  'Create Space & Get Room Code ☆': 'Crear espacio y obtener código ☆',
  'Carrot Ledger': 'Historial de zanahorias',
  "Owner's Shop": 'Tienda del Dueño',
  'Active Space': 'Espacio activo',
  'Copy 📋': 'Copiar 📋',
  'Bunny Mode': 'Modo Conejito',
  'New update': 'Novedades',
  'Tap to view notifications': 'Tocá para ver las notificaciones',
  'Your BunnyPoints': 'Tus BunnyPoints',
  '+ Log Carrots': '+ Registrar zanahorias',
  'See all': 'Ver todo',
  'Latest activity': 'Actividad reciente',
  'recent': 'reciente',
  'Full ledger': 'Historial completo',
  'Your partner': 'Tu pareja',
  'Owner Mode': 'Modo Dueño',
  'Under Revision': 'En revisión',
  'Checking status...': 'Comprobando estado...',
  'Send ❤︎': 'Enviar ❤︎',
  'Every hop, treat & reward logged': 'Cada salto, premio y recompensa queda registrado',
  '+ Log Entry': '+ Registrar movimiento',
  'Clear activity history': 'Borrar historial de actividad',
  'Spend BunnyPoints on treats': 'Canjeá BunnyPoints por premios',
  '+ Add Reward': '+ Agregar recompensa',
  'Available Balance': 'Saldo disponible',
  'pts 🥕': 'puntos 🥕',
  'Shared space, notifications, Owner Mode & theme': 'Espacio compartido, notificaciones, Modo Dueño y tema',
  'Alerts ready in-app': 'Avisos disponibles en la app',
  'Tap Enable Alerts to subscribe this device': 'Tocá «Activar avisos» para suscribir este dispositivo',
  'System notifications allowed': 'Notificaciones del sistema activadas',
  'Browser blocked — using in-app alerts': 'Bloqueadas en el navegador — usando avisos en la app',
  'In-app banner alerts active': 'Avisos internos de la app activos',
  'Enable Alerts': 'Activar avisos',
  "Sends live alerts when tasks are completed, scheduled task times arrive (in each person's local time!), rewards are redeemed, or points change.": 'Envía alertas en vivo cuando se completan tareas, llega la hora programada (¡en la hora local de cada uno!), se canjean premios o cambian los puntos.',
  'Push Notifications 🔔': 'Notificaciones push 🔔',
  'Choose which updates reach this device': 'Elegí qué avisos recibe este dispositivo',
  'Push alerts are sent to devices subscribed to this role, even when BunnyPoints is closed. Enable system alerts above on every phone or browser you want to receive them on.': 'Las alertas push se envían a los dispositivos suscritos a este rol, incluso con BunnyPoints cerrado. Activá los avisos del sistema arriba en cada celular o navegador donde quieras recibirlas.',
  'Notify this device when:': 'Avisarme en este dispositivo cuando:',
  'Tasks completed / reviewed': 'Tareas completadas o revisadas',
  'Tasks completed by Bunny': 'Tareas completadas por Conejito',
  'Tasks approved / rejected': 'Tareas aprobadas o rechazadas',
  'New tasks added': 'Se agreguen tareas',
  'Rewards & penalties (+/- pts)': 'Recompensas y penalizaciones (+/- puntos)',
  'Shop redeems': 'Canjes de la tienda',
  'New Chat messages': 'Nuevos mensajes del chat',
  'Each device must enable notifications separately. On iPhone/iPad, add the site to the Home Screen first (iOS/iPadOS 16.4+).': 'Cada dispositivo debe activar las notificaciones por separado. En iPhone/iPad, primero agregá el sitio a la pantalla de inicio (iOS/iPadOS 16.4+).',
  'Bunny Profile Photo': 'Foto de perfil de Conejito',
  'Auto-compressed for fast cloud sync': 'Se comprime automáticamente para sincronizar más rápido',
  '📷 Upload': '📷 Subir',
  'Shared Space Code': 'Código del espacio compartido',
  '☁️ Synced': '☁️ Sincronizado',
  '☁️ Cloud Synced': '☁️ Sincronizado',
  'Share your invite link or Room Code so your partner connects to this exact space.': 'Compartí tu enlace de invitación o código para que tu pareja se conecte a este espacio.',
  '🔗 Copy Invite Link': '🔗 Copiar enlace de invitación',
  '🚪 Switch / Leave Space': '🚪 Cambiar / salir del espacio',
  'Bunny Mode Active 🐰': 'Modo Conejito activo 🐰',
  'Unlock Owner Mode with your 4-digit PIN': 'Desbloqueá el Modo Dueño con tu PIN de 4 dígitos',
  'Unlock Owner': 'Desbloquear Dueño',
  'Lock Bunny Mode': 'Bloquear Modo Conejito',
  'Lock to return to Bunny Mode & Day theme': 'Bloquear para volver al Modo Conejito y tema Día',
  'Day / Night Mode': 'Modo Día / Noche',
  'Switch Day/Night': 'Cambiar Día/Noche',
  'Owner Controls & Names ♕': 'Controles y nombres del Dueño ♕',
  'Owner Only': 'Solo Dueño',
  'Owner Subtitle': 'Subtítulo del Dueño',
  'Reset Space Data': 'Restablecer datos del espacio',
  'Reset points to 0 & restore defaults': 'Restablecer puntos a 0 y restaurar valores iniciales',
  'Reset': 'Restablecer',
  'Log BunnyPoints 🥕': 'Registrar BunnyPoints 🥕',
  '+ Earn Points': '+ Sumar puntos',
  '- Deduct Points': '- Descontar puntos',
  'Amount': 'Cantidad',
  'Note / Reason': 'Nota / motivo',
  'Confirm Points ⋆˙⟡': 'Confirmar puntos ⋆˙⟡',
  'New Shop Reward ˚. ᵎᵎ': 'Nueva recompensa de tienda ˚. ᵎᵎ',
  'Icon': 'Ícono',
  'Reward Title': 'Nombre de la recompensa',
  'Cost (BunnyPoints)': 'Costo (BunnyPoints)',
  'Add to the Shop': 'Agregar a la tienda',
  'New Bunny Task .☘︎ ݁˖': 'Nueva tarea de Conejito .☘︎ ݁˖',
  'Task Description': 'Descripción de la tarea',
  'Reward (+ pts)': 'Recompensa (+ puntos)',
  'Penalty if Rejected (pts)': 'Penalización si se rechaza (puntos)',
  'Scheduled Time (Optional) ⏰': 'Hora programada (opcional) ⏰',
  'Notifies bunny at that clock time in their local time zone': 'Le avisa a Conejito a esa hora local',
  'Clear time': 'Borrar hora',
  'Require Proof? 📷': '¿Requiere prueba? 📷',
  'Bunny must attach photo or short video': 'Conejito debe adjuntar una foto o video corto',
  'What proof is needed?': '¿Qué prueba se necesita?',
  'Daily / Repeatable Habit 🔄': 'Hábito diario / repetible 🔄',
  'Easily reset task after approval': 'La tarea se reinicia fácilmente tras aprobarla',
  'Add Task for Bunny .✦ ݁˖': 'Agregar tarea para Conejito .✦ ݁˖',
  'Attach Proof 📷✨': 'Adjuntar prueba 📷✨',
  'Required: Photo / Screenshot': 'Requerido: foto / captura de pantalla',
  'Select Photo or Short Video (max ~5 sec)': 'Elegí una foto o video corto (máx. ~5 s)',
  'Tap to choose photo or short video': 'Tocá para elegir foto o video corto',
  'Images auto-compress • Keep videos short (3–5s)': 'Las imágenes se comprimen • Videos cortos (3–5 s)',
  'Optional Note for Owner': 'Nota opcional para el Dueño',
  'Send for Owner Review ⏳': 'Enviar para revisión del Dueño ⏳',
  'Review Task Submission ♕': 'Revisar entrega de tarea ♕',
  'Task Name': 'Nombre de la tarea',
  '✨ No attachment required for this task': '✨ Esta tarea no requiere adjunto',
  'Tap photo to view full screen': 'Tocá la foto para verla en pantalla completa',
  'Accept Reward (+ pts)': 'Aceptar recompensa (+ puntos)',
  'Reject Penalty (- pts)': 'Penalización por rechazo (- puntos)',
  '✕ Reject': '✕ Rechazar',
  '✓ Accept & Award': '✓ Aceptar y premiar',
  'Unlock Owner Mode 🔐': 'Desbloquear Modo Dueño 🔐',
  "Enter this space's 4-digit Owner PIN to switch to dark mode and manage tasks & BunnyPoints.": 'Ingresá el PIN de 4 dígitos del Dueño para activar el modo oscuro y administrar tareas y BunnyPoints.',
  'Enter Owner Mode ♕': 'Entrar al Modo Dueño ♕',
  'Notifications 🔔': 'Notificaciones 🔔',
  'Alerts for your current mode': 'Avisos para tu modo actual',
  'Clear': 'Borrar',
  'Reset all BunnyPoints?': '¿Restablecer todos los BunnyPoints?',
  'This will set the balance back to 0 and restore default tasks & rewards for this space.': 'Esto restablecerá el saldo a 0 y restaurará las tareas y recompensas iniciales.',
  'Cancel': 'Cancelar',
  'Yes, Reset': 'Sí, restablecer',
  '✨ Saved!': '✨ ¡Guardado!',
  'Your partner has not shared a time zone.': 'Tu pareja todavía no compartió su zona horaria.',
  'Carrot Ledger 🥕': 'Historial de zanahorias 🥕',
  "Owner's Shop ݁ ˖Ი𐑼⋆": 'Tienda del Dueño ݁ ˖Ი𐑼⋆',
  'Owner Title (Greeting Name)': 'Nombre del Dueño (saludo)',
  '4-Digit Owner PIN': 'PIN de 4 dígitos del Dueño',
  '🍽️ 13:00 Lunch': '🍽️ 13:00 Almuerzo',
  '🛌 22:00 Bedtime': '🛌 22:00 Hora de dormir',
  '📷 Photo / Screenshot': '📷 Foto / captura de pantalla',
  '🎥 5 sec video': '🎥 Video de 5 segundos',
  'Example': 'Ejemplo',
  'Sample': 'Ejemplo',
  'No notifications yet': 'Todavía no hay notificaciones',
  'No activity yet.': 'Todavía no hay actividad.',
  'No activity yet': 'Todavía no hay actividad',
  'No tasks yet.': 'Todavía no hay tareas.',
  'No rewards yet.': 'Todavía no hay recompensas.',
  'Redeem': 'Canjear',
  'Bunny only': 'Solo Conejito',
  '✓ Complete': '✓ Completar',
  '📷 Attach Proof': '📷 Adjuntar prueba',
  '⏳ Under Revision': '⏳ En revisión',
  '⏳ Review Proof': '⏳ Revisar prueba',
  '🔄 Reset Again': '🔄 Reiniciar tarea',
  '✨ No proof needed': '✨ Sin prueba requerida',
  '✕ Rejected — Redo': '✕ Rechazada — Reintentar',
  'Needs Redo': 'Debe reintentar',
  'Alerts': 'Avisos',
  'e.g. BunBun': 'ej. Conejito',
  'e.g. Owner': 'ej. Dueño',
  'e.g. Caretaker': 'ej. Cuidador',
  'e.g. Finished chores, Extra cute today!': 'ej. Hizo las tareas, ¡se portó muy bien!',
  'e.g. Strawberry Matcha': 'ej. Postre favorito',
  'e.g. Lunch or Paint a bit': 'ej. Almorzar o dibujar un rato',
  'e.g. Photo / Screenshot or 5 sec video': 'ej. Foto / captura o video de 5 s',
  'e.g. All done! 🐰💧': 'ej. ¡Listo! 🐰💧',
  'BunBun': 'Conejito',
  'Owner': 'Dueño',
  'Caretaker': 'Cuidador'
};

const originalTextNodes = new WeakMap();
function translatePage() {
  const translate = (node) => {
    if (node.nodeType !== Node.TEXT_NODE) return;
    if (!originalTextNodes.has(node)) originalTextNodes.set(node, node.nodeValue);
    const original = originalTextNodes.get(node).trim();
    if (!original) return;
    const translated = currentLanguage === 'es' ? UI_TRANSLATIONS[original] : original;
    if (translated !== undefined && node.nodeValue !== translated) {
      const leading = node.nodeValue.match(/^\s*/)?.[0] || '';
      const trailing = node.nodeValue.match(/\s*$/)?.[0] || '';
      node.nodeValue = leading + translated + trailing;
    }
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) translate(walker.currentNode);
  document.querySelectorAll('[placeholder]').forEach(el => {
    if (!el.dataset.originalPlaceholder) el.dataset.originalPlaceholder = el.placeholder;
    el.placeholder = currentLanguage === 'es'
      ? (UI_TRANSLATIONS[el.dataset.originalPlaceholder] || el.dataset.originalPlaceholder)
      : el.dataset.originalPlaceholder;
  });
}

function setLanguage(language) {
  currentLanguage = language === 'es' ? 'es' : 'en';
  try { localStorage.setItem('bunnyPoints_language', currentLanguage); } catch (e) {}
  const welcome = document.getElementById('welcomeLanguageSelect');
  const settings = document.getElementById('settingsLanguageSelect');
  if (welcome) welcome.value = currentLanguage;
  if (settings) settings.value = currentLanguage;
  document.documentElement.lang = currentLanguage;
  translatePage();
  refreshWelcomeSyncStatusLabel();
  if (activeRoomCode) renderAll();
}

function showWelcomeOverlay() {
  setLanguage(currentLanguage);
  applyEffectiveTheme();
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
    showToast(t('Please enter a 4-digit Owner PIN (e.g. 1234) 🔐', 'Ingresá un PIN de 4 dígitos para el Dueño (ej. 1234) 🔐'));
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
      showToast(t('Could not create cloud room, saved locally 🐰', 'No se pudo crear en la nube, guardado localmente 🐰'));
    }
  }

  saveLocalRoomBackup(newCode, newSpaceData);
  state = newSpaceData;
  await connectToRoom(newCode, true);
  showToast(t(`Created ${newCode}! Share it with ${bunnyName} ✨`, `¡Espacio ${newCode} creado! Compartilo con ${bunnyName} ✨`));
}

async function handleWelcomeJoin() {
  const code = normalizeRoomCode(document.getElementById('welcomeJoinCodeInput').value);
  if (!code) {
    showToast(t('Enter a valid Room Code first 🏠', 'Ingresá un código de sala válido 🏠'));
    return;
  }

  if (isCloudReady && currentUser) {
    try {
      const snap = await getDoc(getRoomDocRef(code));
      if (!snap.exists()) {
        showToast(t(`Space "${code}" not found—check the code! 🐰`, `No se encontró el espacio "${code}"—revisá el código 🐰`));
        return;
      }
      state = sanitizeRoomData(snap.data());
      saveLocalRoomBackup(code, state);
    } catch (err) {
      console.error('Error buscando sala:', err);
      showToast(t('Error connecting to space 🐾', 'Error al conectar con el espacio 🐾'));
      return;
    }
  } else {
    const local = loadLocalRoomBackup(code);
    if (!local) {
      showToast(t(`Space "${code}" not found locally 🐰`, `No se encontró el espacio "${code}" localmente 🐰`));
      return;
    }
    state = local;
  }

  await connectToRoom(code, false);
  showToast(t(`Joined ${code} as ${getDisplayUserName()}!`, `¡Te uniste a ${code} como ${getDisplayUserName()}!`));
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
  switchTab('home');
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
  const todayForSnapshot = getLocalDateKey();
  const realTasks = (state.tasks || []).filter(t => !t.isPlaceholder);
  if (state.dailyPenaltyDate === todayForSnapshot) {
    state.dailyTaskSnapshotDate = todayForSnapshot;
    state.dailyTaskSnapshot = realTasks.map(task => ({ id: task.id, status: task.status }));
  }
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
        showToast(t('Sync warning: attachment may be too large for cloud 🐾', 'Aviso de sincronización: el archivo puede ser muy pesado 🐾'));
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
  applyEffectiveTheme();
  try {
    localStorage.removeItem('bunnyPoints_activeRoomCode');
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete('room');
    window.history.replaceState({}, '', nextUrl.toString());
  } catch (e) {}
  showWelcomeOverlay();
}

// Roles, paletas de color y modo día/noche
function handleRoleToggle() {
  if (isOwnerMode) {
    isOwnerMode = false;
    saveSavedRoleForRoom(activeRoomCode, false);
    manualThemeOverride = null;
    applyEffectiveTheme();
    renderAll();
    showToast(t(`Switched back to ${getDisplayUserName()}'s Bunny Mode 🐰`, `Volviste al Modo Conejito de ${getDisplayUserName()} 🐰`));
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
    showToast(t(`Hello, ${getDisplayPartnerName()}! Owner Mode unlocked 👑`, `¡Hola, ${getDisplayPartnerName()}! Modo Dueño desbloqueado 👑`));
  } else {
    showToast(t('Incorrect 4-digit PIN 🔐', 'PIN de 4 dígitos incorrecto 🔐'));
  }
}

// Cambia la paleta de colores ('blush', 'neutral', 'softboy')
function setThemePalette(palette) {
  const allowed = ['blush', 'neutral', 'softboy'];
  currentPalette = allowed.includes(palette) ? palette : 'blush';
  try { localStorage.setItem('bunnyPoints_palette', currentPalette); } catch (e) {}
  applyEffectiveTheme();
}

function getEffectiveMode() {
  return manualThemeOverride || (isOwnerMode ? 'dark' : 'light');
}

function applyEffectiveTheme() {
  const mode = getEffectiveMode();
  const isDark = mode === 'dark';
  document.body.setAttribute('data-palette', currentPalette);
  document.body.setAttribute('data-mode', mode);

  const welcomeSelect = document.getElementById('welcomePaletteSelect');
  const settingsSelect = document.getElementById('settingsPaletteSelect');
  if (welcomeSelect) welcomeSelect.value = currentPalette;
  if (settingsSelect) settingsSelect.value = currentPalette;

  document.getElementById('moonIcon').classList.toggle('hidden', isDark);
  document.getElementById('sunIcon').classList.toggle('hidden', !isDark);

  const label = document.getElementById('themeModeLabel');
  if (label) {
    const paletteNames = currentLanguage === 'es' ? {
      blush: isDark ? 'Rosa Pastel (Noche)' : 'Rosa Pastel (Día)',
      neutral: isDark ? 'Salvia Neutro (Noche)' : 'Salvia Neutro (Día)',
      softboy: isDark ? 'Azul Pizarra (Noche)' : 'Azul Pizarra (Día)'
    } : {
      blush: isDark ? 'Pastel Pink (Night)' : 'Pastel Pink (Day)',
      neutral: isDark ? 'Neutral Sage (Night)' : 'Neutral Sage (Day)',
      softboy: isDark ? 'Soft Slate (Night)' : 'Soft Slate (Day)'
    };
    label.textContent = paletteNames[currentPalette] || (isDark ? 'Night Mode' : 'Day Mode');
  }
}

function toggleTheme() {
  manualThemeOverride = getEffectiveMode() === 'light' ? 'dark' : 'light';
  applyEffectiveTheme();
  showToast(manualThemeOverride === 'dark' ? t('🌙 Night mode', '🌙 Modo noche') : t('☀️ Day mode', '☀️ Modo día'));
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
    showToast(`${t('Code', 'Código')}: ${activeRoomCode}`);
  }
}

function copyRoomCode() {
  if (!activeRoomCode) return;
  copyTextFallback(activeRoomCode, t(`Copied Room Code: ${activeRoomCode} 📋`, `Código copiado: ${activeRoomCode} 📋`));
}

function copyInviteLink() {
  if (!activeRoomCode) return;
  const shareUrl = new URL(window.location.href);
  shareUrl.searchParams.set('room', activeRoomCode);
  copyTextFallback(shareUrl.toString(), t('Copied invite link to send to your partner! 🔗', '¡Enlace de invitación copiado para enviar a tu pareja! 🔗'));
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
      navBtn.classList.toggle('bottom-nav-active', v === tabName);
      navBtn.classList.toggle('opacity-60', v !== tabName);
      navBtn.classList.toggle('font-semibold', v !== tabName);
    }

    const sideBtn = document.getElementById(`side-nav-${v}`);
    if (sideBtn) {
      sideBtn.classList.toggle('side-nav-active', v === tabName);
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
  setLanguage(currentLanguage);
  applyEffectiveTheme();
  document.getElementById('profileCountryInput').value = state[isOwnerMode ? 'ownerCountry' : 'bunnyCountry'] || '';
  document.getElementById('profileCityInput').value = state[isOwnerMode ? 'ownerCity' : 'bunnyCity'] || '';
  document.getElementById('profileTimezoneInput').value = state[isOwnerMode ? 'ownerTimezone' : 'bunnyTimezone'] || '';
  document.getElementById('settingsUserNameInput').value = getDisplayUserName();
  document.getElementById('settingsPartnerNameInput').value = getDisplayPartnerName();
  document.getElementById('settingsPartnerRoleInput').value = getDisplayPartnerRole();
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
  document.getElementById('taskPenaltyInput').value = 5;
  document.getElementById('taskScheduledTimeInput').value = '';

  newTaskRequireProof = false;
  updateProofSwitchUI();
  document.getElementById('taskProofHintInput').value = t('Photo / Screenshot', 'Foto / captura de pantalla');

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
  setSwitchUi('taskRequireProofToggle', 'taskRequireProofKnob', 'themed-toggle-on', newTaskRequireProof);
  document.getElementById('taskProofHintWrapper').classList.toggle('hidden', !newTaskRequireProof);
}

function setProofPreset(text) {
  document.getElementById('taskProofHintInput').value = currentLanguage === 'es'
    ? (UI_TRANSLATIONS[text] || text)
    : text;
}

function toggleTaskRepeatableSwitch() {
  newTaskRepeatable = !newTaskRepeatable;
  updateRepeatableSwitchUI();
}

function updateRepeatableSwitchUI() {
  setSwitchUi('taskRepeatableToggle', 'taskRepeatableKnob', 'themed-toggle-on', newTaskRepeatable);
}

async function submitNewTask() {
  if (!isOwnerMode) return;
  const emoji = document.getElementById('taskEmojiInput').value.trim() || '✅';
  const title = document.getElementById('taskTitleInput').value.trim();
  const points = parseInt(document.getElementById('taskPointsInput').value, 10);
  const penalty = Math.max(0, parseInt(document.getElementById('taskPenaltyInput').value, 10) || 0);
  const scheduledTime = document.getElementById('taskScheduledTimeInput').value.trim() || '';
  const proofHint = newTaskRequireProof
    ? (document.getElementById('taskProofHintInput').value.trim() || t('Photo or short video', 'Foto o video corto'))
    : '';

  if (!title) {
    showToast(t('Enter a task description first! ✅', '¡Escribí primero una descripción de la tarea! ✅'));
    return;
  }
  if (isNaN(points) || points <= 0) {
    showToast(t('Set a point reward above 0 🥕', 'Poné una recompensa mayor a 0 🥕'));
    return;
  }

  state.tasks = (state.tasks || []).filter(t => !t.isPlaceholder);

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
    submittedAt: '',
    isPlaceholder: false
  });

  const timeNote = scheduledTime ? t(` at ${scheduledTime}`, ` a las ${scheduledTime}`) : '';
  const addedTaskBody = t(
    `${getDisplayPartnerName()} added a task${timeNote} (+${points} pts)${newTaskRequireProof ? ` • Proof: ${proofHint}` : ''}`,
    `${getDisplayPartnerName()} agregó una tarea${timeNote} (+${points} pts)${newTaskRequireProof ? ` • Prueba: ${proofHint}` : ''}`
  );
  pushSharedNotification('bunny', '📋', t(`New Task: ${emoji} ${title}`, `Nueva tarea: ${emoji} ${title}`), addedTaskBody);
  dispatchRolePushNotification('bunny', 'addedTasks', t(`New Task: ${emoji} ${title}`, `Nueva tarea: ${emoji} ${title}`), addedTaskBody);

  closeModal('addTaskModal');
  await saveState();
  await checkScheduledTaskTimes();
  showToast(t(`Added task for ${getDisplayUserName()}! ✨`, `¡Tarea agregada para ${getDisplayUserName()}! ✨`));
}

async function deleteTask(taskId) {
  if (!isOwnerMode) {
    showToast(t('Only Owner can delete tasks 👑', 'Solo el Dueño puede eliminar tareas 👑'));
    return;
  }
  state.tasks = state.tasks.filter(t => t.id !== taskId);
  await saveState();
  showToast(t('Task removed 🐾', 'Tarea eliminada 🐾'));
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
  showToast(t(`Reset "${task.title}" for ${getDisplayUserName()}! 🔄`, `¡Tarea "${task.title}" reiniciada para ${getDisplayUserName()}! 🔄`));
}

async function handleBunnyTaskAction(taskId) {
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) return;

  if (task.isPlaceholder) {
    showToast(t('This is just an example task — ask Owner to add real ones! 🐰', 'Esta es una tarea de ejemplo — pedile al Dueño que agregue reales 🐰'));
    return;
  }

  if (task.status !== 'todo' && task.status !== 'rejected') return;

  if (!task.requireProof) {
    task.status = 'review';
    task.proofDataUrl = '';
    task.proofMediaType = '';
    task.proofNote = '';
    task.submittedAt = formatNow();

    const doneNoProofBody = t(
      `${getDisplayUserName()} completed "${task.title}" — ready for your review (+${task.points} pts)`,
      `${getDisplayUserName()} completó "${task.title}" — lista para revisar (+${task.points} pts)`
    );
    pushSharedNotification(
      'owner',
      '✅',
      t(`${getDisplayUserName()} completed: ${task.emoji} ${task.title}`, `${getDisplayUserName()} completó: ${task.emoji} ${task.title}`),
      t(`Ready for your review (+${task.points} pts)`, `Lista para revisar (+${task.points} pts)`)
    );
    dispatchRolePushNotification(
      'owner',
      'tasks',
      t(`${getDisplayUserName()} completed: ${task.emoji} ${task.title}`, `${getDisplayUserName()} completó: ${task.emoji} ${task.title}`),
      doneNoProofBody
    );

    await saveState();
    showToast(t(`Sent "${task.title}" to ${getDisplayPartnerName()} for review! ⏳`, `¡"${task.title}" enviada a ${getDisplayPartnerName()} para revisar! ⏳`));
  } else {
    openSubmitProofModal(task);
  }
}

function openSubmitProofModal(task) {
  activeProofTaskId = task.id;
  pendingProofDataUrl = '';
  pendingProofMediaType = '';

  document.getElementById('proofModalTaskTitle').textContent = `${task.emoji} ${localizeDynamicText(task.title)}`;
  document.getElementById('proofModalRequirementHint').textContent = t(
    `Required proof: ${task.proofHint || 'Photo or short video'}`,
    `Prueba requerida: ${localizeDynamicText(task.proofHint) || 'Foto o video corto'}`
  );
  document.getElementById('proofFileInput').value = '';
  document.getElementById('proofFileLabelText').textContent = t('Tap to choose photo or short video', 'Tocá para elegir foto o video corto');
  document.getElementById('proofBunnyNoteInput').value = '';
  document.getElementById('proofPreviewContainer').classList.add('hidden');
  document.getElementById('proofImagePreview').classList.add('hidden');
  document.getElementById('proofVideoPreview').classList.add('hidden');

  document.getElementById('submitProofModal').classList.remove('hidden');
}

// Reduce el tamaño de la foto para guardarla rápido en Firestore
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
      labelEl.textContent = t('Compressing photo... ✨', 'Comprimiendo foto... ✨');
      const compressedDataUrl = await compressImageFile(file, 480, 0.7);
      pendingProofDataUrl = compressedDataUrl;
      pendingProofMediaType = 'image';

      imgEl.src = compressedDataUrl;
      imgEl.classList.remove('hidden');
      previewBox.classList.remove('hidden');
      labelEl.textContent = file.name;
      metaEl.textContent = t('📷 Photo ready to send!', '📷 ¡Foto lista para enviar!');
    } catch (err) {
      showToast(t('Could not read photo—try another image 🐰', 'No se pudo leer la foto—probá con otra imagen 🐰'));
      labelEl.textContent = t('Tap to choose photo or short video', 'Tocá para elegir foto o video corto');
    }
  } else if (file.type.startsWith('video/')) {
    const maxVideoBytes = 700 * 1024;
    if (file.size > maxVideoBytes) {
      pendingProofDataUrl = '';
      pendingProofMediaType = '';
      previewBox.classList.add('hidden');
      labelEl.textContent = t('Video too large—record a shorter 3–5 sec clip! 🎥', 'Video muy pesado—grabá un clip corto de 3 a 5 s 🎥');
      showToast(t('Video exceeds 700KB cloud limit—keep it to 3–5 seconds! 🎥', 'El video supera los 700 KB—grabá un clip de 3 a 5 segundos 🎥'));
      return;
    }
    try {
      labelEl.textContent = t('Preparing video clip... 🎥', 'Preparando video... 🎥');
      const videoDataUrl = await readFileAsDataUrl(file);
      pendingProofDataUrl = videoDataUrl;
      pendingProofMediaType = 'video';

      vidEl.src = videoDataUrl;
      vidEl.classList.remove('hidden');
      previewBox.classList.remove('hidden');
      labelEl.textContent = file.name;
      metaEl.textContent = t(`🎥 Video ready (${Math.round(file.size / 1024)} KB)`, `🎥 Video listo (${Math.round(file.size / 1024)} KB)`);
    } catch (err) {
      showToast(t('Could not load video clip 🐰', 'No se pudo cargar el video 🐰'));
      labelEl.textContent = t('Tap to choose photo or short video', 'Tocá para elegir foto o video corto');
    }
  } else {
    showToast(t('Please select a photo or video file 📷', 'Seleccioná una foto o un video 📷'));
  }
}

async function confirmSubmitProof() {
  const task = state.tasks.find(t => t.id === activeProofTaskId);
  if (!task) return;

  if (task.requireProof && !pendingProofDataUrl) {
    showToast(t('Please attach a photo or short video first! 📷', '¡Adjuntá primero una foto o video corto! 📷'));
    return;
  }

  const note = document.getElementById('proofBunnyNoteInput').value.trim();
  task.status = 'review';
  task.proofDataUrl = pendingProofDataUrl;
  task.proofMediaType = pendingProofMediaType;
  task.proofNote = note;
  task.submittedAt = formatNow();

  const mediaTag = pendingProofMediaType === 'video'
    ? t('🎥 video', '🎥 video')
    : (pendingProofMediaType === 'image' ? t('📷 photo', '📷 foto') : t('completion', 'entrega'));
  const doneProofBody = t(
    `${getDisplayUserName()} finished "${task.title}" and attached ${mediaTag} proof for review (+${task.points} pts)${note ? ` • Note: "${note}"` : ''}`,
    `${getDisplayUserName()} terminó "${task.title}" y adjuntó ${mediaTag} para revisar (+${task.points} pts)${note ? ` • Nota: "${note}"` : ''}`
  );
  pushSharedNotification(
    'owner',
    '📷',
    t(`${getDisplayUserName()} finished: ${task.emoji} ${task.title}`, `${getDisplayUserName()} terminó: ${task.emoji} ${task.title}`),
    t(`Attached ${mediaTag} proof for review (+${task.points} pts)`, `Adjuntó ${mediaTag} para revisar (+${task.points} pts)`)
  );
  dispatchRolePushNotification(
    'owner',
    'tasks',
    t(`${getDisplayUserName()} finished: ${task.emoji} ${task.title}`, `${getDisplayUserName()} terminó: ${task.emoji} ${task.title}`),
    doneProofBody
  );

  closeModal('submitProofModal');
  await saveState();
  showToast(t(`Proof sent! Waiting for ${getDisplayPartnerName()} to review ⏳`, `¡Prueba enviada! Esperando revisión de ${getDisplayPartnerName()} ⏳`));
}

function openReviewTaskModal(taskId) {
  if (!isOwnerMode) {
    showToast(t(`Only ${getDisplayPartnerName()} can approve or reject tasks 👑`, `Solo ${getDisplayPartnerName()} puede aprobar o rechazar tareas 👑`));
    return;
  }
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) return;

  activeReviewTaskId = task.id;
  document.getElementById('reviewTaskTitle').textContent = `${task.emoji} ${localizeDynamicText(task.title)}`;
  document.getElementById('reviewTaskMeta').textContent = t(
    `Worth +${task.points} BunnyPoints • Submitted ${task.submittedAt || 'recently'}`,
    `Vale +${task.points} BunnyPoints • Enviada ${task.submittedAt || 'recientemente'}`
  );

  const noteEl = document.getElementById('reviewBunnyNote');
  if (task.proofNote) {
    noteEl.textContent = `"${task.proofNote}" — ${getDisplayUserName()}`;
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
    note: t(`Completed task: ${task.emoji} ${task.title}`, `Tarea completada: ${task.emoji} ${task.title}`),
    time: formatNow()
  });

  task.status = 'approved';
  task.proofDataUrl = '';
  task.proofMediaType = '';

  const acceptBody = t(
    `${getDisplayPartnerName()} accepted "${task.title}" and rewarded +${awarded} BunnyPoints! New balance: ${state.points} pts.`,
    `${getDisplayPartnerName()} aprobó "${task.title}" y otorgó +${awarded} BunnyPoints. Nuevo saldo: ${state.points} pts.`
  );
  pushSharedNotification('bunny', '🎉', t(`Task Approved: +${awarded} BunnyPoints!`, `¡Tarea aprobada: +${awarded} BunnyPoints!`), `${getDisplayPartnerName()} ${t('accepted', 'aprobó')} "${task.title}"`);
  dispatchRolePushNotification('bunny', 'tasks', t(`Task Approved: +${awarded} BunnyPoints!`, `¡Tarea aprobada: +${awarded} BunnyPoints!`), acceptBody);

  closeModal('reviewTaskModal');
  await saveState();
  showToast(t(`Approved! +${awarded} BunnyPoints awarded to ${getDisplayUserName()} 🎉`, `¡Aprobada! +${awarded} BunnyPoints para ${getDisplayUserName()} 🎉`));
}

async function handleOwnerRejectTask() {
  if (!isOwnerMode) return;
  const task = state.tasks.find(t => t.id === activeReviewTaskId);
  if (!task) return;

  const penalty = Math.max(0, parseInt(document.getElementById('reviewRejectPenaltyInput').value, 10) || 0);
  if (penalty > 0) {
    state.points = Number(state.points || 0) - penalty;
  }
  state.activity.unshift({
    id: Date.now(),
    type: 'spend',
    amount: -penalty,
    note: penalty > 0
      ? t(`Task rejected: ${task.emoji} ${task.title}`, `Tarea rechazada: ${task.emoji} ${task.title}`)
      : t(`Task needs redo: ${task.emoji} ${task.title}`, `Tarea para rehacer: ${task.emoji} ${task.title}`),
    time: formatNow()
  });

  task.status = 'rejected';
  task.proofDataUrl = '';
  task.proofMediaType = '';
  task.proofNote = '';
  task.submittedAt = '';

  const rejectTitle = penalty > 0
    ? t(`Task Rejected (-${penalty} pts)`, `Tarea rechazada (-${penalty} pts)`)
    : t('Task Needs Redo', 'Tarea para rehacer');
  const rejectBody = t(
    `${getDisplayPartnerName()} rejected "${task.title}"${penalty > 0 ? ` and penalized -${penalty} pts (Balance: ${state.points} pts)` : ' — tap to try again'}`,
    `${getDisplayPartnerName()} rechazó "${task.title}"${penalty > 0 ? ` y descontó -${penalty} pts (Saldo: ${state.points} pts)` : ' — tocá para volver a intentarlo'}`
  );
  pushSharedNotification('bunny', '🐾', rejectTitle, rejectBody);
  dispatchRolePushNotification('bunny', 'tasks', rejectTitle, rejectBody);

  closeModal('reviewTaskModal');
  await saveState();
  showToast(penalty > 0
    ? t(`Rejected (-${penalty} pts). ${getDisplayUserName()} can redo it 🐾`, `Rechazada (-${penalty} pts). ${getDisplayUserName()} puede rehacerla 🐾`)
    : t(`Rejected—${getDisplayUserName()} can redo the task 🔄`, `Rechazada—${getDisplayUserName()} puede rehacer la tarea 🔄`)
  );
}

// Puntos y tienda de recompensas
function notifyPointsChange(delta, note) {
  const title = delta >= 0
    ? t(`+${delta} BunnyPoints from ${getDisplayPartnerName()}!`, `¡+${delta} BunnyPoints de ${getDisplayPartnerName()}!`)
    : t(`${delta} BunnyPoints from ${getDisplayPartnerName()}`, `${delta} BunnyPoints de ${getDisplayPartnerName()}`);
  const body = `${note} • ${t('Balance', 'Saldo')}: ${state.points} pts`;
  pushSharedNotification('bunny', delta >= 0 ? '🥕' : '💔', title, body);
  dispatchRolePushNotification('bunny', 'points', title, body);
}

async function quickAdjustPoints(delta, note) {
  if (!isOwnerMode) {
    showToast(t('Unlock Owner Mode to adjust points ♕', 'Desbloqueá el Modo Dueño para ajustar puntos ♕'));
    return;
  }
  const localizedNote = currentLanguage === 'es'
    ? (delta === 10 ? '¡Premio por portarse bien! 🥕' : (delta === 20 ? '¡Bonus extra dulce! ✨' : note))
    : note;
  state.points = Number(state.points || 0) + delta;
  state.activity.unshift({
    id: Date.now(),
    type: delta >= 0 ? 'earn' : 'spend',
    amount: delta,
    note: localizedNote,
    time: formatNow()
  });
  notifyPointsChange(delta, localizedNote);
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
    addBtn.className = 'py-2 rounded-xl themed-secondary-btn font-bold text-xs transition cursor-pointer';
    subBtn.className = 'py-2 rounded-xl opacity-70 font-bold text-xs transition cursor-pointer';
  } else {
    subBtn.className = 'py-2 rounded-xl themed-accent-btn font-bold text-xs transition cursor-pointer';
    addBtn.className = 'py-2 rounded-xl opacity-70 font-bold text-xs transition cursor-pointer';
  }
}

async function submitPointsModal() {
  if (!isOwnerMode) return;
  const rawVal = parseInt(document.getElementById('pointsAmountInput').value, 10);
  if (isNaN(rawVal) || rawVal <= 0) {
    showToast(t('Please enter a valid number 🐰', 'Ingresá un número válido 🐰'));
    return;
  }
  const delta = currentPointsMode === 'add' ? rawVal : -rawVal;
  const note = document.getElementById('pointsReasonInput').value.trim() || (
    currentPointsMode === 'add'
      ? t('Earned BunnyPoints 🥕', 'BunnyPoints ganados 🥕')
      : t('Points deducted 🐾', 'Puntos descontados 🐾')
  );

  state.points = Number(state.points || 0) + delta;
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
  showToast(t(`${delta >= 0 ? '+' : ''}${delta} pts logged! ✨`, `¡${delta >= 0 ? '+' : ''}${delta} pts registrados! ✨`));
}

async function redeemReward(rewardId) {
  if (isOwnerMode) {
    showToast(t(`Switch to ${getDisplayUserName()}'s Bunny Mode to redeem rewards 🐰`, `Cambiá al Modo Conejito de ${getDisplayUserName()} para canjear premios 🐰`));
    return;
  }

  const reward = state.rewards.find(r => r.id === rewardId);
  if (!reward) return;

  if (reward.isPlaceholder) {
    showToast(t('This is just an example reward — ask Owner to add real ones! 🛍️', 'Esta es una recompensa de ejemplo — pedile al Dueño que agregue reales 🛍️'));
    return;
  }

  if (state.points < reward.cost) {
    showToast(t(`Need ${reward.cost - state.points} more BunnyPoints! 🥕`, `¡Necesitás ${reward.cost - state.points} BunnyPoints más! 🥕`));
    return;
  }

  state.points -= reward.cost;
  state.activity.unshift({
    id: Date.now(),
    type: 'spend',
    amount: -reward.cost,
    note: t(`Redeemed: ${reward.emoji} ${reward.title}`, `Canjeado: ${reward.emoji} ${reward.title}`),
    time: formatNow()
  });

  const redeemTitle = t(`${getDisplayUserName()} redeemed: ${reward.emoji} ${reward.title}`, `${getDisplayUserName()} canjeó: ${reward.emoji} ${reward.title}`);
  const redeemBody = t(`Spent ${reward.cost} BunnyPoints • ${state.points} pts remaining`, `Gastó ${reward.cost} BunnyPoints • Quedan ${state.points} pts`);
  pushSharedNotification('owner', '🎁', redeemTitle, redeemBody);
  dispatchRolePushNotification('owner', 'redeems', redeemTitle, redeemBody);

  await saveState();
  showToast(t(`Redeemed ${reward.title}! 🎉`, `¡Canjeaste ${reward.title}! 🎉`));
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
    showToast(t('Give your reward a cute name! 🎀', '¡Poné un nombre lindo a la recompensa! 🎀'));
    return;
  }
  if (isNaN(cost) || cost <= 0) {
    showToast(t('Set a point cost above 0 🥕', 'Poné un costo mayor a 0 🥕'));
    return;
  }

  state.rewards = (state.rewards || []).filter(r => !r.isPlaceholder);

  state.rewards.push({ id: Date.now(), emoji, title, cost, isPlaceholder: false });
  closeModal('addRewardModal');
  await saveState();
  showToast(t("Added to Owner's Shop! ✨", '¡Agregada a la Tienda del Dueño! ✨'));
}

async function deleteReward(rewardId) {
  if (!isOwnerMode) {
    showToast(t('Only Owner can remove rewards ♕', 'Solo el Dueño puede quitar recompensas ♕'));
    return;
  }
  state.rewards = state.rewards.filter(r => r.id !== rewardId);
  await saveState();
  showToast(t('Reward removed 🐾', 'Recompensa eliminada 🐾'));
}

async function saveLocalTimeProfile() {
  const prefix = isOwnerMode ? 'owner' : 'bunny';
  state[`${prefix}Country`] = document.getElementById('profileCountryInput').value.trim();
  state[`${prefix}City`] = document.getElementById('profileCityInput').value.trim();
  state[`${prefix}Timezone`] = document.getElementById('profileTimezoneInput').value;
  await saveState();
  showToast(t('Local time settings saved 🌍', 'Configuración de hora local guardada 🌍'));
}

async function saveSettingsFromTab() {
  if (!isOwnerMode) {
    showToast(t('Unlock Owner Mode first ♕', 'Desbloqueá primero el Modo Dueño ♕'));
    return;
  }
  const nextPin = document.getElementById('settingsOwnerPinInput').value.trim();
  if (!/^\d{4}$/.test(nextPin)) {
    showToast(t('Owner PIN must be 4 digits 🔐', 'El PIN del Dueño debe tener 4 dígitos 🔐'));
    return;
  }

  state.userName = document.getElementById('settingsUserNameInput').value.trim() || 'BunBun';
  state.partnerName = document.getElementById('settingsPartnerNameInput').value.trim() || 'Owner';
  state.partnerRole = document.getElementById('settingsPartnerRoleInput').value.trim() || 'Caretaker';
  state.ownerPin = nextPin;
  await saveState();
  showToast(t('Space settings saved! ✨', '¡Configuración guardada! ✨'));
}

async function clearHistory() {
  if (!isOwnerMode) return;
  state.activity = [];
  await saveState();
  showToast(t('Activity ledger cleared 🧹', 'Historial borrado 🧹'));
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
  showToast(t('Points, tasks & shop reset to fresh defaults! 🐰', '¡Puntos, tareas y tienda restablecidos! 🐰'));
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function formatNow() {
  const d = new Date();
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' • ' +
         d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Chat, estado en línea y fotos de perfil
function formatChatTime(message) {
  const role = message.sender === 'owner' ? 'owner' : 'bunny';
  const zone = state[`${role}Timezone`];
  if (message.timestamp && zone) {
    try { return new Intl.DateTimeFormat([], { timeZone: zone, hour: '2-digit', minute: '2-digit' }).format(new Date(message.timestamp)); } catch (e) {}
  }
  return message.timestamp ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (message.time || '');
}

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
  const field = isOwnerMode ? 'ownerReadChatId' : 'bunnyReadChatId';
  const lastId = msgs[msgs.length - 1].id;
  state[field] = Math.max(Number(state[field] || 0), Number(lastId || 0));
  try { localStorage.setItem(getReadChatKey(), String(state[field])); } catch (e) {}
  if (activeRoomCode && isCloudReady && currentUser) updateDoc(getRoomDocRef(activeRoomCode), { [field]: state[field] }).catch(() => {});
}

async function sendChatMessage() {
  const input = document.getElementById('chatMessageInput');
  const text = input.value.trim();
  if (!text) return;

  const senderRole = isOwnerMode ? 'owner' : 'bunny';
  const senderName = isOwnerMode ? getDisplayPartnerName() : getDisplayUserName();

  if (!Array.isArray(state.messages)) state.messages = [];
  state.messages.push({
    id: Date.now(),
    sender: senderRole,
    senderName,
    text,
    time: formatNow(),
    timestamp: Date.now()
  });

  state.messages = state.messages.slice(-70);
  state[isOwnerMode ? 'ownerLastSeen' : 'bunnyLastSeen'] = Date.now();

  dispatchRolePushNotification(
    isOwnerMode ? 'bunny' : 'owner',
    'chat',
    t(`New message from ${senderName} 💬`, `Nuevo mensaje de ${senderName} 💬`),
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
  showToast(t('Chat cleared 🧹', 'Chat borrado 🧹'));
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
  if (!lastSeenMs) return { online: false, label: t('Offline', 'Desconectado') };
  const diffSec = Math.floor((Date.now() - lastSeenMs) / 1000);
  if (diffSec < 40) return { online: true, label: t('Online now 🟢', 'En línea 🟢') };
  if (diffSec < 3600) {
    const mins = Math.max(1, Math.floor(diffSec / 60));
    return { online: false, label: t(`Active ${mins}m ago`, `Activo hace ${mins} min`) };
  }
  if (diffSec < 86400) {
    const hrs = Math.floor(diffSec / 3600);
    return { online: false, label: t(`Active ${hrs}h ago`, `Activo hace ${hrs} h`) };
  }
  return { online: false, label: t('Offline', 'Desconectado') };
}

async function handleProfileAvatarUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const compressedAvatar = await compressImageFile(file, 160, 0.72);
    if (isOwnerMode) state.ownerAvatar = compressedAvatar;
    else state.bunnyAvatar = compressedAvatar;
    await saveState();
    showToast(t('Profile photo updated! ✨', '¡Foto de perfil actualizada! ✨'));
  } catch (e) {
    showToast(t('Could not process image 🐰', 'No se pudo procesar la imagen 🐰'));
  }
  event.target.value = '';
}

async function removeCurrentProfileAvatar() {
  if (isOwnerMode) state.ownerAvatar = '';
  else state.bunnyAvatar = '';
  await saveState();
  showToast(t('Profile photo removed 🐾', 'Foto de perfil eliminada 🐾'));
}

// Dibuja toda la pantalla con el estado actual
const pawSvgMini = `
  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
    <ellipse cx="12" cy="15.5" rx="4.3" ry="3.3"/>
    <circle cx="6.8" cy="10.8" r="1.7"/>
    <circle cx="10.1" cy="8.4" r="1.8"/>
    <circle cx="13.9" cy="8.4" r="1.8"/>
    <circle cx="17.2" cy="10.8" r="1.7"/>
  </svg>`;

function renderAll() {
  const displayUser = getDisplayUserName();
  const displayPartner = getDisplayPartnerName();
  const displayPartnerRole = getDisplayPartnerRole();

  const greetingHtml = isOwnerMode
    ? `${t('Hello', 'Hola')}, <span class="underline decoration-wavy decoration-2 underline-offset-4">${escapeHtml(displayPartner)}</span>`
    : `${t('Hi', 'Hola')}, <span class="underline decoration-wavy decoration-2 underline-offset-4">${escapeHtml(displayUser)}</span>`;

  document.getElementById('greetingContainer').innerHTML = greetingHtml;
  const desktopGreetingEl = document.getElementById('desktopGreetingContainer');
  if (desktopGreetingEl) desktopGreetingEl.innerHTML = greetingHtml;

  document.getElementById('headerRoleEmoji').textContent = isOwnerMode ? '👑' : '🐰';
  document.getElementById('headerRoleText').textContent = isOwnerMode ? t('Owner Mode', 'Modo Dueño') : t('Bunny Mode', 'Modo Conejito');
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
      unreadPill.textContent = unreadAlerts.length > 1
        ? t(`${unreadAlerts.length} New`, `${unreadAlerts.length} nuevas`)
        : t('New', 'Nuevo');
      unreadPill.className = 'text-[10px] md:text-xs font-bold px-2.5 py-0.5 rounded-full themed-accent-btn shrink-0';
    } else {
      alertDot.classList.add('hidden');
      unreadPill.textContent = t('Alerts', 'Avisos');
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
    syncBadge.textContent = t('☁️ Cloud Synced', '☁️ Sincronizado');
    syncBadge.className = 'text-[11px] font-bold px-2.5 py-1 rounded-full themed-secondary-btn';
    syncDot.className = 'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#5EB589] border-2 border-white';
    if (sideSyncDot) sideSyncDot.className = 'w-2 h-2 rounded-full bg-[#5EB589]';
  } else {
    syncBadge.textContent = t('📱 Local Mode', '📱 Modo local');
    syncBadge.className = 'text-[11px] font-bold px-2.5 py-1 rounded-full themed-secondary-btn';
    syncDot.className = 'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#FFCCA8] border-2 border-white';
    if (sideSyncDot) sideSyncDot.className = 'w-2 h-2 rounded-full bg-[#FFCCA8]';
  }

  document.getElementById('heroBalanceLabel').firstChild.textContent = isOwnerMode
    ? t(`${displayUser}'s BunnyPoints `, `BunnyPoints de ${displayUser} `)
    : t('Your BunnyPoints ', 'Tus BunnyPoints ');
  document.getElementById('pointsBalanceDisplay').textContent = state.points;
  document.getElementById('shopBalanceDisplay').textContent = state.points;

  document.getElementById('homeLogCarrotsBtn').classList.toggle('hidden', !isOwnerMode);
  const quickControls = document.getElementById('homeQuickAddControls');
  quickControls.classList.toggle('hidden', !isOwnerMode);
  quickControls.classList.toggle('flex', isOwnerMode);
  document.getElementById('homeBunnyHint').classList.toggle('hidden', isOwnerMode);

  document.getElementById('partnerNameDisplay').textContent = displayPartner;
  document.getElementById('partnerCardActionBtn').textContent = isOwnerMode
    ? t('Bunny Mode', 'Modo Conejito')
    : t('Owner Mode', 'Modo Dueño');

  document.getElementById('homeAddTaskBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('tasksAddBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('ledgerLogEntryBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('clearHistoryBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('shopAddRewardBtn').classList.toggle('hidden', !isOwnerMode);

  document.getElementById('tasksTabSubtitle').textContent = isOwnerMode
    ? t(`Assign tasks & review ${displayUser}'s proof submissions`, `Asigná tareas y revisá las entregas de ${displayUser}`)
    : t('Complete tasks & attach proof to earn carrots', 'Completá tareas y adjuntá pruebas para ganar zanahorias');

  document.getElementById('settingsRoleTitle').textContent = isOwnerMode
    ? t(`Owner Mode Active (${displayPartner}) 👑`, `Modo Dueño activo (${displayPartner}) 👑`)
    : t(`Bunny Mode Active (${displayUser}) 🐰`, `Modo Conejito activo (${displayUser}) 🐰`);
  document.getElementById('settingsRoleSubtitle').textContent = isOwnerMode
    ? t('Lock to return to Bunny Mode & Day theme', 'Bloquear para volver al Modo Conejito y tema Día')
    : t('Unlock Owner Mode with your 4-digit PIN', 'Desbloqueá el Modo Dueño con tu PIN de 4 dígitos');
  document.getElementById('settingsRoleToggleBtn').textContent = isOwnerMode
    ? t('Lock Bunny Mode', 'Bloquear Modo Conejito')
    : t('Unlock Owner', 'Desbloquear Dueño');
  document.getElementById('ownerRoomEditCard').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('ownerResetCard').classList.toggle('hidden', !isOwnerMode);
  renderPushNotificationSettings();

  const realTasks = state.tasks.filter(t => !t.isPlaceholder);
  const reviewTasks = realTasks.filter(t => t.status === 'review');
  const activeTodoTasks = realTasks.filter(t => t.status === 'todo' || t.status === 'rejected');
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
    homeTasksCountBadge.textContent = isOwnerMode
      ? t(`${reviewTasks.length} to review`, `${reviewTasks.length} por revisar`)
      : t(`${activeTodoTasks.length} to do`, `${activeTodoTasks.length} pendientes`);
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
      ? t(
          `${reviewTasks.length} task${reviewTasks.length > 1 ? 's' : ''} awaiting your review!`,
          `¡${reviewTasks.length} tarea${reviewTasks.length > 1 ? 's' : ''} esperando tu revisión!`
        )
      : t(
          `${reviewTasks.length} task${reviewTasks.length > 1 ? 's' : ''} under revision by ${displayPartner}`,
          `${reviewTasks.length} tarea${reviewTasks.length > 1 ? 's' : ''} en revisión por ${displayPartner}`
        );
  } else {
    reviewBanner.classList.add('hidden');
  }

  const orderMap = { review: 0, rejected: 1, todo: 2, approved: 3 };
  const sortedTasks = [...state.tasks].sort((a, b) => (orderMap[a.status] ?? 9) - (orderMap[b.status] ?? 9));

  const homeTasksEl = document.getElementById('homeTasksPreview');
  homeTasksEl.innerHTML = sortedTasks.length === 0
    ? `<p class="text-sm opacity-65 py-1">${t('No tasks yet.', 'Todavía no hay tareas.')}</p>`
    : sortedTasks.slice(0, 3).map(task => renderTaskCard(task, false)).join('');

  const fullTasksEl = document.getElementById('fullTasksList');
  fullTasksEl.innerHTML = sortedTasks.length === 0
    ? `
      <div class="surface-card rounded-[24px] p-6 text-center space-y-2 md:col-span-2">
        <div class="text-2xl">✅</div>
        <p class="text-sm font-bold">${t('No tasks assigned yet', 'Todavía no hay tareas asignadas')}</p>
        <p class="text-xs opacity-70">${isOwnerMode
          ? t('Tap "+ Add Task" above to create tasks for your bunny!', '¡Tocá "+ Agregar tarea" arriba para crear tareas!')
          : t(`Ask ${escapeHtml(displayPartner)} to add tasks for you!`, `¡Pedile a ${escapeHtml(displayPartner)} que agregue tareas!`)}</p>
      </div>`
    : sortedTasks.map(task => renderTaskCard(task, true)).join('');

  const homeShopEl = document.getElementById('homeShopPreview');
  homeShopEl.innerHTML = state.rewards.length === 0
    ? `<p class="text-sm opacity-65 py-1">${t('No rewards yet.', 'Todavía no hay recompensas.')}</p>`
    : state.rewards.slice(0, 2).map(r => renderRewardCard(r, false)).join('');

  const fullShopEl = document.getElementById('fullShopList');
  fullShopEl.innerHTML = state.rewards.length === 0
    ? `
      <div class="surface-card rounded-[24px] p-6 text-center space-y-2 lg:col-span-2">
        <div class="text-2xl">🛍️</div>
        <p class="text-sm font-bold">${t('No rewards in your shop yet', 'Todavía no hay recompensas en la tienda')}</p>
        <p class="text-xs opacity-70">${isOwnerMode
          ? t('Tap "+ Add Reward" above to create custom treats!', '¡Tocá "+ Agregar recompensa" arriba para crear premios!')
          : t(`Ask ${escapeHtml(displayPartner)} to add rewards to the shop!`, `¡Pedile a ${escapeHtml(displayPartner)} que agregue recompensas a la tienda!`)}</p>
      </div>`
    : state.rewards.map(r => renderRewardCard(r, isOwnerMode)).join('');

  const homeActEl = document.getElementById('homeActivityList');
  const homeLedgerLink = document.getElementById('homeClearHistoryBtn');
  if (state.activity.length === 0) {
    homeActEl.innerHTML = `<p class="text-sm opacity-65 py-1">${t('No activity yet.', 'Todavía no hay actividad.')}</p>`;
    homeLedgerLink.classList.add('hidden');
  } else {
    homeLedgerLink.classList.remove('hidden');
    homeActEl.innerHTML = state.activity.slice(0, 3).map(item => renderActivityItem(item)).join('');
  }

  const fullLedgerEl = document.getElementById('fullLedgerList');
  const clearWrapper = document.getElementById('clearLedgerWrapper');
  if (state.activity.length === 0) {
    const emptyLedgerSubtitle = isOwnerMode
      ? t(`Your ${escapeHtml(displayUser)} hasn't earned or redeemed any BunnyPoints yet.`, `${escapeHtml(displayUser)} todavía no ganó ni canjeó BunnyPoints.`)
      : t('Earn or redeem BunnyPoints to see your history here.', 'Ganá o canjeá BunnyPoints para ver tu historial acá.');
    fullLedgerEl.innerHTML = `
      <div class="surface-card rounded-[24px] p-6 text-center space-y-1.5 md:col-span-2">
        <div class="text-2xl">🥕</div>
        <p class="text-sm font-bold">${t('No activity yet', 'Todavía no hay actividad')}</p>
        <p class="text-xs opacity-70">${emptyLedgerSubtitle}</p>
      </div>`;
    clearWrapper.classList.add('hidden');
  } else {
    clearWrapper.classList.remove('hidden');
    fullLedgerEl.innerHTML = state.activity.map(item => renderActivityItem(item)).join('');
  }

  const myAvatar = isOwnerMode ? state.ownerAvatar : state.bunnyAvatar;
  const otherAvatar = isOwnerMode ? state.bunnyAvatar : state.ownerAvatar;
  const otherName = isOwnerMode ? displayUser : displayPartner;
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
    ? t(`${displayPartner}'s Profile Photo`, `Foto de perfil de ${displayPartner}`)
    : t(`${displayUser}'s Profile Photo`, `Foto de perfil de ${displayUser}`);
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
  document.getElementById('partnerPresenceText').textContent = `${displayPartnerRole} • ${ownerPresence.label}`;
  document.getElementById('partnerOnlineDot').className = `absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
    ownerPresence.online ? 'bg-[#5EB589]' : 'bg-[#B59CA5]'
  }`;

  const partnerPrefix = isOwnerMode ? 'bunny' : 'owner';
  const partnerZone = state[`${partnerPrefix}Timezone`];
  const partnerPlace = [state[`${partnerPrefix}City`], state[`${partnerPrefix}Country`]].filter(Boolean).join(', ');
  const partnerTimeEl = document.getElementById('partnerLocalTimeText');
  if (partnerTimeEl) partnerTimeEl.textContent = partnerZone
    ? `${otherName}${partnerPlace ? ` · ${partnerPlace}` : ''}: ${new Intl.DateTimeFormat([], { timeZone: partnerZone, dateStyle: 'medium', timeStyle: 'short' }).format(new Date())}`
    : t('Your partner has not shared a time zone.', 'Tu pareja todavía no compartió su zona horaria.');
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
        <div class="text-sm font-bold">${t('No messages yet', 'Todavía no hay mensajes')}</div>
        <div class="text-xs opacity-70">${t('Say hi to', 'Saludá a')} ${escapeHtml(otherName)}!</div>
      </div>`;
  } else {
    const wasNearBottom = chatBox.scrollHeight - chatBox.scrollTop - chatBox.clientHeight < 90;
    chatBox.innerHTML = msgs.map(m => {
      const isMe = m.sender === myRole;
      const avatarUrl = m.sender === 'owner' ? state.ownerAvatar : state.bunnyAvatar;
      const fallbackEmoji = m.sender === 'owner' ? '👑' : '🐰';
      const avatarHtml = avatarUrl
        ? `<img src="${avatarUrl}" class="w-7 h-7 rounded-full object-cover border border-white shrink-0" alt="" />`
        : `<div class="w-7 h-7 rounded-full themed-accent-btn border border-white flex items-center justify-center text-xs shrink-0">${fallbackEmoji}</div>`;

      return `
        <div class="flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}">
          ${!isMe ? avatarHtml : ''}
          <div class="max-w-[78%] space-y-0.5">
            <div class="px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold leading-snug break-words ${
              isMe
                ? 'themed-accent-btn rounded-br-xs'
                : 'surface-soft rounded-bl-xs'
            }">
              ${escapeHtml(m.text)}
            </div>
            <div class="text-[10px] opacity-60 px-1 ${isMe ? 'text-right' : 'text-left'}">
              ${escapeHtml(formatChatTime(m))}${isMe && Number((isOwnerMode ? state.bunnyReadChatId : state.ownerReadChatId) || 0) >= Number(m.id) ? ` · ${t('Seen', 'Visto')}` : ''}
            </div>
          </div>
          ${isMe ? avatarHtml : ''}
        </div>`;
    }).join('');
    if (wasNearBottom) scrollChatToBottom();
  }
  translatePage();
}

// Dibuja cada tarjeta de tarea (las de ejemplo se muestran suaves y claritas como placeholders)
function renderTaskCard(task, showOwnerManageControls) {
  const isExample = Boolean(task.isPlaceholder);
  const displayUser = getDisplayUserName();

  const exampleBadge = isExample
    ? `<span class="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full surface-soft opacity-75">${t('Example', 'Ejemplo')}</span>`
    : '';

  const timeBadge = task.scheduledTime
    ? `<span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full themed-secondary-btn">⏰ ${escapeHtml(task.scheduledTime)}</span>`
    : '';

  const proofBadge = task.requireProof
    ? `<span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full themed-secondary-btn">📷 ${escapeHtml(localizeDynamicText(task.proofHint) || t('Proof required', 'Requiere prueba'))}</span>`
    : `<span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full surface-soft">${t('✨ No proof needed', '✨ Sin prueba requerida')}</span>`;

  const penaltyBadge = (isOwnerMode && task.penalty > 0)
    ? `<span class="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full surface-soft opacity-75">-${task.penalty} ${t('pts if rejected', 'pts si se rechaza')}</span>`
    : '';

  const rejectedBadge = (task.status === 'rejected')
    ? `<span class="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full themed-accent-btn">${t('✕ Rejected — Redo', '✕ Rechazada — Reintentar')}</span>`
    : '';

  let actionHtml = '';
  if (isExample) {
    actionHtml = `
      <span class="px-3 py-1 rounded-full surface-soft text-[11px] font-bold opacity-60">
        ${t('Sample', 'Ejemplo')}
      </span>`;
  } else if (task.status === 'todo' || task.status === 'rejected') {
    if (isOwnerMode) {
      actionHtml = `
        <span class="px-3 py-1.5 rounded-full surface-soft text-[11px] font-bold opacity-75">
          ${task.status === 'rejected' ? t('Needs Redo', 'Debe reintentar') : t(`Waiting on ${escapeHtml(displayUser)}`, `Esperando a ${escapeHtml(displayUser)}`)}
        </span>`;
    } else {
      actionHtml = `
        <button type="button" onclick="handleBunnyTaskAction(${task.id})"
          class="px-3.5 py-1.5 rounded-full text-xs font-bold transition active:scale-95 cursor-pointer ${
            task.requireProof
              ? 'themed-accent-btn shadow-xs'
              : 'themed-secondary-btn shadow-xs'
          }">
          ${task.requireProof ? t('📷 Attach Proof', '📷 Adjuntar prueba') : t('✓ Complete', '✓ Completar')}
        </button>`;
    }
  } else if (task.status === 'review') {
    actionHtml = isOwnerMode
      ? `<button type="button" onclick="openReviewTaskModal(${task.id})" class="px-3.5 py-1.5 rounded-full themed-accent-btn text-xs font-bold shadow-xs active:scale-95 transition animate-pulse cursor-pointer">${t('⏳ Review Proof', '⏳ Revisar prueba')}</button>`
      : `<span class="px-3 py-1.5 rounded-full themed-accent-btn text-[11px] font-bold">${t('⏳ Under Revision', '⏳ En revisión')}</span>`;
  } else if (task.status === 'approved') {
    actionHtml = (isOwnerMode && task.repeatable)
      ? `<button type="button" onclick="resetTaskToTodo(${task.id})" class="px-3.5 py-1.5 rounded-full themed-secondary-btn text-[11px] font-bold active:scale-95 transition cursor-pointer">${t('🔄 Reset Again', '🔄 Reiniciar tarea')}</button>`
      : `<span class="px-3 py-1.5 rounded-full themed-secondary-btn text-[11px] font-bold">${t('✓ Accepted', '✓ Aprobada')} (+${task.points})</span>`;
  }

  let ownerInlineProofHtml = '';
  if (isOwnerMode && task.status === 'review' && task.proofDataUrl) {
    ownerInlineProofHtml = task.proofMediaType === 'video'
      ? `<div class="pt-1"><video src="${task.proofDataUrl}" class="w-full max-h-40 rounded-xl bg-black" controls playsinline></video></div>`
      : `<div onclick="openReviewTaskModal(${task.id})" class="pt-1 cursor-pointer"><img src="${task.proofDataUrl}" class="w-full max-h-40 object-cover rounded-xl border border-[var(--border-soft)]" alt="Submitted proof preview" /></div>`;
  }

  const cardStyle = isExample
    ? 'surface-soft border-dashed opacity-55'
    : `surface-card ${task.status === 'approved' ? 'opacity-80' : ''}`;

  return `
    <div class="${cardStyle} rounded-[22px] p-3.5 md:p-4 space-y-2.5">
      <div class="flex items-start justify-between gap-2.5">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-11 h-11 rounded-2xl surface-soft flex items-center justify-center text-xl shrink-0 mt-0.5">
            ${escapeHtml(task.emoji)}
          </div>
          <div class="min-w-0 space-y-1">
            <div class="font-bold text-sm leading-snug ${isExample ? 'opacity-75' : ''} ${task.status === 'approved' ? 'line-through opacity-75' : ''}">
              ${escapeHtml(localizeDynamicText(task.title))}
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-xs font-bold themed-highlight-text">+${task.points} pts</span>
              ${exampleBadge}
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
            <button type="button" onclick="deleteTask(${task.id})" aria-label="Delete task"
              class="w-7 h-7 rounded-full surface-soft text-xs opacity-60 hover:opacity-100 flex items-center justify-center cursor-pointer">
              ✕
            </button>` : ''}
        </div>
      </div>
      ${ownerInlineProofHtml}
    </div>
  `;
}

// Dibuja cada recompensa de la tienda (los ejemplos se ven claritos como placeholders)
function renderRewardCard(r, showDelete) {
  const isExample = Boolean(r.isPlaceholder);
  const canAfford = state.points >= r.cost;

  const actionButtonHtml = isExample
    ? `<span class="px-3 py-1 rounded-full surface-soft text-[11px] font-bold opacity-60">${t('Sample', 'Ejemplo')}</span>`
    : (isOwnerMode
      ? `<span class="px-3 py-1 rounded-full surface-soft text-[11px] font-bold opacity-75">${t('Bunny only', 'Solo Conejito')}</span>`
      : `<button type="button" onclick="redeemReward(${r.id})"
          class="px-3.5 py-1.5 rounded-full text-xs font-bold transition active:scale-95 cursor-pointer ${
            canAfford ? 'themed-secondary-btn shadow-xs' : 'surface-soft opacity-60'
          }">
          ${t('Redeem', 'Canjear')}
        </button>`);

  const cardStyle = isExample
    ? 'surface-soft border-dashed opacity-55'
    : 'surface-card';

  return `
    <div class="${cardStyle} rounded-[22px] p-3.5 md:p-4 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0 flex-1">
        <div class="w-11 h-11 rounded-2xl surface-soft flex items-center justify-center text-xl shrink-0">
          ${escapeHtml(r.emoji)}
        </div>
        <div class="min-w-0 flex-1">
          <div class="font-bold text-sm leading-snug break-words ${isExample ? 'opacity-75' : ''}">${escapeHtml(localizeDynamicText(r.title))}</div>
          <div class="text-xs font-bold themed-highlight-text mt-0.5">${r.cost} BunnyPoints</div>
        </div>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        ${actionButtonHtml}
        ${showDelete ? `
          <button type="button" onclick="deleteReward(${r.id})" aria-label="Delete reward"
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
    ? 'themed-secondary-btn'
    : (isNeutral ? 'surface-soft' : 'themed-accent-btn');
  const iconBg = isEarn ? 'themed-secondary-btn' : (isNeutral ? 'surface-soft' : 'themed-accent-btn');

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
  setThemePalette,
  setLanguage,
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
  saveLocalTimeProfile,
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