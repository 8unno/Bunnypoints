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

const ANIMAL_THEMES = {
  bunny: {
    key: 'bunny',
    brandPrefix: 'Bunny',
    brandName: 'BunnyPoints',
    kaomoji: 'Ი⑅𐑼',
    emoji: '🐰',
    treatEmoji: '🥕',
    defaultNameEn: 'BunBun',
    defaultNameEs: 'Conejito',
    roleLabelEn: 'Bunny',
    roleLabelEs: 'Conejito',
    codeExample: 'BUNNY-1234',
    titleEn: 'BunnyPoints Ი⑅𐑼 Cute Rewards Tracker',
    titleEs: 'BunnyPoints Ი⑅𐑼 Seguimiento de premios',
    earsSvg: `
      <svg class="w-11 h-14 md:w-14 md:h-16 -rotate-6 animate-wiggle" viewBox="0 0 60 80" fill="none">
        <path d="M30 78C14 78 8 52 12 24C14.5 7 22 2 30 2C38 2 45.5 7 48 24C52 52 46 78 30 78Z" style="fill: var(--ear-outer)" stroke="#FFFFFF" stroke-width="3"/>
        <path d="M30 70C21 70 17 50 20 28C21.5 16 25.5 12 30 12C34.5 12 38.5 16 40 28C43 50 39 70 30 70Z" style="fill: var(--ear-inner)"/>
      </svg>
      <svg class="w-11 h-14 md:w-14 md:h-16 rotate-6 animate-wiggle" viewBox="0 0 60 80" fill="none">
        <path d="M30 78C14 78 8 52 12 24C14.5 7 22 2 30 2C38 2 45.5 7 48 24C52 52 46 78 30 78Z" style="fill: var(--ear-outer)" stroke="#FFFFFF" stroke-width="3"/>
        <path d="M30 70C21 70 17 50 20 28C21.5 16 25.5 12 30 12C34.5 12 38.5 16 40 28C43 50 39 70 30 70Z" style="fill: var(--ear-inner)"/>
      </svg>`
  },
  puppy: {
    key: 'puppy',
    brandPrefix: 'Puppy',
    brandName: 'PuppyPoints',
    kaomoji: '૮ • ﻌ - ა',
    emoji: '🐶',
    treatEmoji: '🦴',
    defaultNameEn: 'PupPup',
    defaultNameEs: 'Perrito',
    roleLabelEn: 'Puppy',
    roleLabelEs: 'Perrito',
    codeExample: 'PUPPY-1234',
    titleEn: 'PuppyPoints ૮ • ﻌ - ა Cute Rewards Tracker',
    titleEs: 'PuppyPoints ૮ • ﻌ - ა Seguimiento de premios',
    earsSvg: `
      <svg class="w-12 h-14 md:w-14 md:h-16 -rotate-6 animate-wiggle" viewBox="0 0 60 80" fill="none">
        <path d="M38 12C48 14 54 32 50 56C47 71 36 76 24 72C12 68 8 52 14 34C19 18 28 10 38 12Z" style="fill: var(--ear-outer)" stroke="#FFFFFF" stroke-width="3"/>
        <path d="M36 22C43 24 46 38 43 54C41 64 33 67 25 64C17 61 15 50 19 37C23 26 29 20 36 22Z" style="fill: var(--ear-inner)"/>
      </svg>
      <svg class="w-12 h-14 md:w-14 md:h-16 rotate-6 animate-wiggle" viewBox="0 0 60 80" fill="none">
        <path d="M22 12C12 14 6 32 10 56C13 71 24 76 36 72C48 68 52 52 46 34C41 18 32 10 22 12Z" style="fill: var(--ear-outer)" stroke="#FFFFFF" stroke-width="3"/>
        <path d="M24 22C17 24 14 38 17 54C19 64 27 67 35 64C43 61 45 50 41 37C37 26 31 20 24 22Z" style="fill: var(--ear-inner)"/>
      </svg>`
  },
  fawn: {
    key: 'fawn',
    brandPrefix: 'Fawn',
    brandName: 'FawnPoints',
    kaomoji: '૮ ․ ․ ྀིა',
    emoji: '🦌',
    treatEmoji: '🌿',
    defaultNameEn: 'FawnFawn',
    defaultNameEs: 'Cervatillo',
    roleLabelEn: 'Fawn',
    roleLabelEs: 'Cervatillo',
    codeExample: 'FAWN-1234',
    titleEn: 'FawnPoints ૮ ․ ․ ྀིა Cute Rewards Tracker',
    titleEs: 'FawnPoints ૮ ․ ․ ྀིა Seguimiento de premios',
    earsSvg: `
      <svg class="w-12 h-14 md:w-14 md:h-16 -rotate-12 animate-wiggle" viewBox="0 0 60 80" fill="none">
        <path d="M44 74C24 72 10 52 12 28C13 14 22 8 32 14C44 22 50 46 44 74Z" style="fill: var(--ear-outer)" stroke="#FFFFFF" stroke-width="3"/>
        <path d="M40 65C26 63 17 48 19 31C20 22 26 18 33 22C41 28 45 45 40 65Z" style="fill: var(--ear-inner)"/>
      </svg>
      <svg class="w-12 h-14 md:w-14 md:h-16 rotate-12 animate-wiggle" viewBox="0 0 60 80" fill="none">
        <path d="M16 74C36 72 50 52 48 28C47 14 38 8 28 14C16 22 10 46 16 74Z" style="fill: var(--ear-outer)" stroke="#FFFFFF" stroke-width="3"/>
        <path d="M20 65C34 63 43 48 41 31C40 22 34 18 27 22C19 28 15 45 20 65Z" style="fill: var(--ear-inner)"/>
      </svg>`
  },
  cub: {
    key: 'cub',
    brandPrefix: 'Cub',
    brandName: 'CubPoints',
    kaomoji: 'ʕ•ᴥ•ʔ',
    emoji: '🐻',
    treatEmoji: '🍯',
    defaultNameEn: 'Cubby',
    defaultNameEs: 'Osito',
    roleLabelEn: 'Cub',
    roleLabelEs: 'Osito',
    codeExample: 'CUB-1234',
    titleEn: 'CubPoints ʕ•ᴥ•ʔ Cute Rewards Tracker',
    titleEs: 'CubPoints ʕ•ᴥ•ʔ Seguimiento de premios',
    earsSvg: `
      <svg class="w-12 h-12 md:w-14 md:h-14 -rotate-6 animate-wiggle" viewBox="0 0 60 60" fill="none">
        <circle cx="30" cy="34" r="22" style="fill: var(--ear-outer)" stroke="#FFFFFF" stroke-width="3"/>
        <circle cx="30" cy="36" r="12" style="fill: var(--ear-inner)"/>
      </svg>
      <svg class="w-12 h-12 md:w-14 md:h-14 rotate-6 animate-wiggle" viewBox="0 0 60 60" fill="none">
        <circle cx="30" cy="34" r="22" style="fill: var(--ear-outer)" stroke="#FFFFFF" stroke-width="3"/>
        <circle cx="30" cy="36" r="12" style="fill: var(--ear-inner)"/>
      </svg>`
  }
};

const ANIMAL_ORDER = ['bunny', 'puppy', 'fawn', 'cub'];

const BASE_PALETTES = ['blush', 'neutral', 'softboy'];

const ANIMAL_SIGNATURE_PALETTES = {
  bunny: 'bunny-cotton',
  puppy: 'puppy-caramel',
  fawn: 'fawn-moss',
  cub: 'cub-honey'
};

const ALL_PALETTES = [...BASE_PALETTES, ...Object.values(ANIMAL_SIGNATURE_PALETTES)];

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
  animalType: 'bunny',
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
let currentAnimal = normalizeAnimalKey(localStorage.getItem('bunnyPoints_animal') || 'bunny');
let pendingAnimalCandidate = null;
let animalWheelStartY = null;
let animalWheelMoved = false;
let animalWheelPopoverOpen = false;
let isWheelSpinning = false;
let wheelSpinTimeout = null;

// Guardamos qué paleta de colores eligió la persona y si forzó día/noche
let currentPalette = localStorage.getItem('bunnyPoints_palette') || 'bunny-cotton';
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

function normalizeAnimalKey(raw) {
  const key = String(raw || '').trim().toLowerCase();
  return ANIMAL_THEMES[key] ? key : 'bunny';
}

function getAnimalConfig(animalKey = currentAnimal) {
  return ANIMAL_THEMES[normalizeAnimalKey(animalKey)] || ANIMAL_THEMES.bunny;
}

function getAnimalRoleLabel(animalKey = currentAnimal) {
  const cfg = getAnimalConfig(animalKey);
  return currentLanguage === 'es' ? cfg.roleLabelEs : cfg.roleLabelEn;
}

function getAnimalDefaultName(animalKey = currentAnimal) {
  const cfg = getAnimalConfig(animalKey);
  return currentLanguage === 'es' ? cfg.defaultNameEs : cfg.defaultNameEn;
}

function getAllowedPalettesForAnimal(animalKey = currentAnimal) {
  const normalized = normalizeAnimalKey(animalKey);
  return [...BASE_PALETTES, ANIMAL_SIGNATURE_PALETTES[normalized]];
}

function isPaletteAllowedForAnimal(palette, animalKey = currentAnimal) {
  return getAllowedPalettesForAnimal(animalKey).includes(palette);
}

function getPaletteLabel(palette, isDark = false) {
  const labels = currentLanguage === 'es' ? {
    blush: isDark ? 'Rosa Pastel (Noche)' : 'Rosa Pastel (Día)',
    neutral: isDark ? 'Verde Salvia (Noche)' : 'Verde Salvia (Día)',
    softboy: isDark ? 'Celeste Pizarra (Noche)' : 'Celeste Pizarra (Día)',
    'bunny-cotton': isDark ? 'Conejito Algodón (Noche)' : 'Conejito Algodón (Día)',
    'puppy-caramel': isDark ? 'Perrito Caramelo (Noche)' : 'Perrito Caramelo (Día)',
    'fawn-moss': isDark ? 'Cervatillo Musgo (Noche)' : 'Cervatillo Musgo (Día)',
    'cub-honey': isDark ? 'Osito Miel (Noche)' : 'Osito Miel (Día)'
  } : {
    blush: isDark ? 'Pastel Pink (Night)' : 'Pastel Pink (Day)',
    neutral: isDark ? 'Sage Green (Night)' : 'Sage Green (Day)',
    softboy: isDark ? 'Sky Slate (Night)' : 'Sky Slate (Day)',
    'bunny-cotton': isDark ? 'Bunny Cotton (Night)' : 'Bunny Cotton (Day)',
    'puppy-caramel': isDark ? 'Puppy Caramel (Night)' : 'Puppy Caramel (Day)',
    'fawn-moss': isDark ? 'Fawn Moss (Night)' : 'Fawn Moss (Day)',
    'cub-honey': isDark ? 'Cub Honey (Night)' : 'Cub Honey (Day)'
  };

  return labels[palette] || (isDark ? 'Night Mode' : 'Day Mode');
}

function renderPaletteOptions() {
  const allowed = getAllowedPalettesForAnimal(currentAnimal);
  const selects = [
    document.getElementById('welcomePaletteSelect'),
    document.getElementById('settingsPaletteSelect')
  ].filter(Boolean);

  selects.forEach(select => {
    select.innerHTML = allowed.map(paletteKey => {
      const text = getPaletteLabel(paletteKey, false).replace(/\s*\((Día|Noche|Day|Night)\)$/i, '');
      return `<option value="${paletteKey}">${escapeHtml(text)}</option>`;
    }).join('');
    select.value = allowed.includes(currentPalette) ? currentPalette : allowed[0];
  });
}

function syncPaletteToCurrentAnimal(announceIfSwitched = false) {
  const allowed = getAllowedPalettesForAnimal(currentAnimal);
  if (!allowed.includes(currentPalette)) {
    currentPalette = ANIMAL_SIGNATURE_PALETTES[normalizeAnimalKey(currentAnimal)];
    try { localStorage.setItem('bunnyPoints_palette', currentPalette); } catch (e) {}
    if (announceIfSwitched) {
      showToast(t(
        `Theme updated to ${getPaletteLabel(currentPalette, getEffectiveMode() === 'dark')}`,
        `Tema cambiado a ${getPaletteLabel(currentPalette, getEffectiveMode() === 'dark')}`
      ));
    }
  }
  renderPaletteOptions();
}

function t(en, es) {
  return currentLanguage === 'es' ? es : en;
}

function getLocalizedRoleLabel(role) {
  if (role === 'owner') return t('Owner', 'Dueño');
  return getAnimalRoleLabel(currentAnimal);
}

function getDisplayPartnerName() {
  const raw = String(state.partnerName || '').trim();
  if (!raw || raw.toLowerCase() === 'owner') return t('Owner', 'Dueño');
  return raw;
}

function getDisplayUserName() {
  const raw = String(state.userName || '').trim();
  const knownDefaults = Object.values(ANIMAL_THEMES).flatMap(a => [a.defaultNameEn.toLowerCase(), a.defaultNameEs.toLowerCase()]);
  if (!raw || knownDefaults.includes(raw.toLowerCase())) {
    return getAnimalDefaultName(currentAnimal);
  }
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

// Crea un código aleatorio usando el prefijo del animal actual
function generateRandomRoomCode() {
  const cfg = getAnimalConfig(currentAnimal);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${cfg.brandPrefix.toUpperCase()}-${suffix}`;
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
  const resolvedAnimal = normalizeAnimalKey(parsed.animalType || currentAnimal);
  return {
    ...DEFAULT_ROOM_DATA,
    ...cleanParsed,
    animalType: resolvedAnimal,
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : JSON.parse(JSON.stringify(EXAMPLE_TASKS)),
    rewards: Array.isArray(parsed.rewards) ? parsed.rewards : JSON.parse(JSON.stringify(EXAMPLE_REWARDS)),
    activity: Array.isArray(parsed.activity) ? parsed.activity : [],
    notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    bunnyPushPrefs: { ...DEFAULT_ROOM_DATA.bunnyPushPrefs, ...(parsed.bunnyPushPrefs || {}) },
    ownerPushPrefs: { ...DEFAULT_ROOM_DATA.ownerPushPrefs, ...(parsed.ownerPushPrefs || {}) }
  };
}

// Selector deslizable con rodillo único lento y confirmación
function renderAnimalWheelPopover() {
  const popover = document.getElementById('animalWheelPopover');
  if (!popover) return;
  popover.innerHTML = ANIMAL_ORDER.map(key => {
    const item = ANIMAL_THEMES[key];
    const active = key === currentAnimal;
    return `
      <button type="button" onclick="spinAndRequestAnimalChange('${key}', 1)"
        class="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition cursor-pointer ${
          active ? 'themed-accent-btn' : 'hover:bg-black/5'
        }">
        <span>${item.emoji} ${item.brandName}</span>
        <span class="opacity-75">${item.kaomoji}</span>
      </button>`;
  }).join('');
}

function setAnimalWheelPopoverOpen(open) {
  animalWheelPopoverOpen = Boolean(open);
  const popover = document.getElementById('animalWheelPopover');
  if (popover) popover.classList.toggle('hidden', !animalWheelPopoverOpen);
}

function resetAnimalSlotReel(animalKey = currentAnimal) {
  const stripEl = document.getElementById('welcomeAnimalSlotStrip');
  const windowEl = document.getElementById('welcomeAnimalSlotWindow');
  const cfg = getAnimalConfig(animalKey);
  if (!stripEl) return;
  stripEl.style.transition = 'none';
  stripEl.style.transform = 'translate3d(0, 0, 0)';
  stripEl.innerHTML = `<span id="welcomeAnimalPrefix" class="animal-slot-item">${escapeHtml(cfg.brandPrefix)}</span>`;
  if (windowEl) {
    windowEl.style.width = '';
  }
}

// Ajusta cuántos píxeles de arrastre equivalen a 1 animal
const WHEEL_PX_PER_STEP = 36;
const WHEEL_MIN_DRAG_PX = 24;

function buildWheelSequence(fromKey, toKey, stepDir) {
  const startIndex = ANIMAL_ORDER.indexOf(fromKey);
  const targetIndex = ANIMAL_ORDER.indexOf(toKey);
  const total = ANIMAL_ORDER.length;

  const seq = [fromKey];
  let cursor = startIndex;
  let safety = 0;

  while (cursor !== targetIndex && safety < total * 2) {
    cursor = (cursor + stepDir + total) % total;
    seq.push(ANIMAL_ORDER[cursor]);
    safety++;
  }

  if (seq.length === 1 && total > 1) {
    for (let i = 1; i <= total; i++) {
      const idx = (startIndex + i * stepDir + total * 4) % total;
      seq.push(ANIMAL_ORDER[idx]);
    }
  }
  return seq;
}

function spinAndRequestAnimalChange(nextAnimalKey, direction = 1) {
  const normalized = normalizeAnimalKey(nextAnimalKey);
  setAnimalWheelPopoverOpen(false);
  if (normalized === currentAnimal || isWheelSpinning) return;

  const stripEl = document.getElementById('welcomeAnimalSlotStrip');
  const windowEl = document.getElementById('welcomeAnimalSlotWindow');
  const badgeEl = document.getElementById('welcomeAnimalBadge');
  const kaomojiEl = document.getElementById('welcomeKaomojiSpan');

  if (!stripEl || !windowEl) {
    requestAnimalChange(normalized);
    return;
  }

  isWheelSpinning = true;
  clearTimeout(wheelSpinTimeout);

  const stepDir = direction >= 0 ? 1 : -1;
  const orderedSequence = buildWheelSequence(currentAnimal, normalized, stepDir);
  const targetIdx = orderedSequence.length - 1;
  const targetCfg = getAnimalConfig(normalized);

  const currentWidth = windowEl.getBoundingClientRect().width;
  windowEl.style.transition = 'none';
  windowEl.style.width = `${currentWidth}px`;

  stripEl.style.transition = 'none';
  stripEl.innerHTML = orderedSequence
    .map(key => `<span class="animal-slot-item">${escapeHtml(getAnimalConfig(key).brandPrefix)}</span>`)
    .join('');
  stripEl.style.transform = 'translate3d(0, 0, 0)';

  // Posición exacta en px del ítem destino dentro de la tira
  const targetChild = stripEl.children[targetIdx];
  const targetOffsetY = targetChild ? targetChild.offsetTop : 0;

  if (badgeEl) badgeEl.textContent = `${targetCfg.emoji} ⇅`;
  if (kaomojiEl) kaomojiEl.textContent = targetCfg.kaomoji;

  const measureSpan = document.createElement('span');
  measureSpan.style.cssText =
    'position:absolute;visibility:hidden;white-space:nowrap;font-weight:700;font-size:inherit;';
  measureSpan.textContent = targetCfg.brandPrefix;
  windowEl.appendChild(measureSpan);
  const targetWidth = Math.ceil(measureSpan.getBoundingClientRect().width) + 6;
  measureSpan.remove();

  void stripEl.offsetWidth;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
      windowEl.style.transition = `width 0.55s ${ease}`;
      windowEl.style.width = `${targetWidth}px`;

      stripEl.style.transition = `transform 0.55s ${ease}`;
      stripEl.style.transform = `translate3d(0, -${targetOffsetY}px, 0)`;
    });
  });

  wheelSpinTimeout = setTimeout(() => {
    isWheelSpinning = false;
    requestAnimalChange(normalized);
  }, 620);
}

function handleAnimalWheelPointerDown(event) {
  if (event.target.closest('#animalWheelPopover') || isWheelSpinning) return;

  const stripEl = document.getElementById('welcomeAnimalSlotStrip');
  const windowEl = document.getElementById('welcomeAnimalSlotWindow');
  if (!stripEl || !windowEl) return;

  animalWheelStartY = event.clientY;
  animalWheelMoved = false;

  // Preparamos una tira larga en ambas direcciones para arrastrar en vivo
  const total = ANIMAL_ORDER.length;
  const startIndex = ANIMAL_ORDER.indexOf(currentAnimal);
  const liveList = [];
  for (let offset = -total * 2; offset <= total * 2; offset++) {
    const idx = (startIndex + offset + total * 8) % total;
    liveList.push(ANIMAL_ORDER[idx]);
  }

  stripEl.dataset.liveStartIndex = String(total * 2);
  stripEl.style.transition = 'none';
  stripEl.innerHTML = liveList
    .map(key => `<span class="animal-slot-item">${escapeHtml(getAnimalConfig(key).brandPrefix)}</span>`)
    .join('');

  const centerChild = stripEl.children[total * 2];
  const baseOffset = centerChild ? centerChild.offsetTop : 0;
  stripEl.dataset.baseOffset = String(baseOffset);
  stripEl.style.transform = `translate3d(0, -${baseOffset}px, 0)`;

  try {
    event.currentTarget.setPointerCapture(event.pointerId);
  } catch (e) {}
}

function handleAnimalWheelPointerMove(event) {
  if (animalWheelStartY === null || isWheelSpinning) return;

  const stripEl = document.getElementById('welcomeAnimalSlotStrip');
  if (!stripEl) return;

  const deltaY = event.clientY - animalWheelStartY;
  if (Math.abs(deltaY) > 8) {
    animalWheelMoved = true;
  }

  // Arrastrar hacia arriba (deltaY < 0) avanza hacia adelante en la tira
  const baseOffset = Number(stripEl.dataset.baseOffset || 0);
  const liveOffset = baseOffset - deltaY;
  stripEl.style.transition = 'none';
  stripEl.style.transform = `translate3d(0, -${liveOffset}px, 0)`;
}

function handleAnimalWheelPointerUp(event) {
  if (animalWheelStartY === null) return;
  const deltaY = event.clientY - animalWheelStartY;
  animalWheelStartY = null;

  const stripEl = document.getElementById('welcomeAnimalSlotStrip');

  if (Math.abs(deltaY) >= WHEEL_MIN_DRAG_PX) {
    const total = ANIMAL_ORDER.length;
    const currentIndex = ANIMAL_ORDER.indexOf(currentAnimal);
    const direction = deltaY < 0 ? 1 : -1;
    const steps = Math.max(1, Math.round(Math.abs(deltaY) / WHEEL_PX_PER_STEP));
    const nextIndex = (currentIndex + direction * steps + total * 8) % total;
    const nextKey = ANIMAL_ORDER[nextIndex];

    if (nextKey !== currentAnimal) {
      spinAndRequestAnimalChange(nextKey, direction);
      return;
    }
  }

  // Si no cambió de animal, devolvemos la tira a su posición original suavemente
  if (stripEl && stripEl.dataset.baseOffset !== undefined) {
    const baseOffset = Number(stripEl.dataset.baseOffset);
    stripEl.style.transition = 'transform 0.25s ease-out';
    stripEl.style.transform = `translate3d(0, -${baseOffset}px, 0)`;
  }

  if (!animalWheelMoved) {
    setAnimalWheelPopoverOpen(!animalWheelPopoverOpen);
  }
}

function handleAnimalWheelScroll(event) {
  event.preventDefault();
  if (isWheelSpinning) return;
  const currentIndex = ANIMAL_ORDER.indexOf(currentAnimal);
  const direction = event.deltaY > 0 ? 1 : -1;
  const nextIndex = (currentIndex + direction + ANIMAL_ORDER.length) % ANIMAL_ORDER.length;
  spinAndRequestAnimalChange(ANIMAL_ORDER[nextIndex], direction);
}

function requestAnimalChange(nextAnimalKey) {
  const normalized = normalizeAnimalKey(nextAnimalKey);
  setAnimalWheelPopoverOpen(false);
  if (normalized === currentAnimal) {
    resetAnimalSlotReel(currentAnimal);
    return;
  }

  pendingAnimalCandidate = normalized;
  const cfg = getAnimalConfig(normalized);

  document.getElementById('confirmAnimalEmoji').textContent = cfg.emoji;
  document.getElementById('confirmAnimalTitle').textContent = t(
    `Switch to ${cfg.brandName}?`,
    `¿Cambiar a ${cfg.brandName}?`
  );
  document.getElementById('confirmAnimalDesc').textContent = t(
    `This will update the title, room code example (${cfg.codeExample}), ${cfg.roleLabelEn} labels, and switch to ${cfg.brandName}'s signature theme.`,
    `Esto actualizará el título, el ejemplo de código (${cfg.codeExample}), las etiquetas de ${cfg.roleLabelEs} y activará el tema propio de ${cfg.brandName}.`
  );
  document.getElementById('confirmAnimalModal').classList.remove('hidden');
}

function cancelAnimalChange() {
  pendingAnimalCandidate = null;
  closeModal('confirmAnimalModal');
  applyAnimalBranding();
}

async function confirmAnimalChange() {
  if (!pendingAnimalCandidate) {
    closeModal('confirmAnimalModal');
    return;
  }
  const chosen = normalizeAnimalKey(pendingAnimalCandidate);
  pendingAnimalCandidate = null;
  currentAnimal = chosen;
  currentPalette = ANIMAL_SIGNATURE_PALETTES[currentAnimal];
  try {
    localStorage.setItem('bunnyPoints_animal', currentAnimal);
    localStorage.setItem('bunnyPoints_palette', currentPalette);
  } catch (e) {}

  const cfg = getAnimalConfig(currentAnimal);
  const previousDefaultNames = Object.values(ANIMAL_THEMES).map(a => a.defaultNameEn.toLowerCase());
  if (!state.userName || previousDefaultNames.includes(String(state.userName).trim().toLowerCase())) {
    state.userName = cfg.defaultNameEn;
  }
  state.animalType = currentAnimal;

  closeModal('confirmAnimalModal');
  applyAnimalBranding();
  applyEffectiveTheme();
  if (activeRoomCode) {
    await saveState();
  } else {
    renderAll();
  }
  showToast(t(`Switched to ${cfg.brandName} ${cfg.emoji}`, `Cambiado a ${cfg.brandName} ${cfg.emoji}`));
}

function applyAnimalBranding() {
  const cfg = getAnimalConfig(currentAnimal);
  const roleLabel = getAnimalRoleLabel(currentAnimal);
  const roleLabelLower = roleLabel.toLowerCase();

  document.title = currentLanguage === 'es' ? cfg.titleEs : cfg.titleEn;

  resetAnimalSlotReel(currentAnimal);

  const kaomojiEl = document.getElementById('welcomeKaomojiSpan');
  const badgeEl = document.getElementById('welcomeAnimalBadge');
  if (kaomojiEl) kaomojiEl.textContent = cfg.kaomoji;
  if (badgeEl) badgeEl.textContent = `${cfg.emoji} ⇅`;

  const welcomeEarsRow = document.getElementById('welcomeEarsRow');
  const heroEarsRow = document.getElementById('heroEarsRow');
  if (welcomeEarsRow) welcomeEarsRow.innerHTML = cfg.earsSvg;
  if (heroEarsRow) {
    heroEarsRow.innerHTML = cfg.earsSvg
      .replace(/w-11 h-14 md:w-14 md:h-16/g, 'w-14 h-16 origin-bottom')
      .replace(/w-12 h-14 md:w-14 md:h-16/g, 'w-14 h-16 origin-bottom')
      .replace(/w-12 h-12 md:w-14 md:h-14/g, 'w-14 h-14 origin-bottom');
  }

  const bgTreatEl = document.getElementById('bgFloatingTreatIcon');
  if (bgTreatEl) bgTreatEl.textContent = cfg.treatEmoji;

  const sideEmojiEl = document.getElementById('sideBrandEmoji');
  const sideTitleEl = document.getElementById('sideBrandTitle');
  if (sideEmojiEl) sideEmojiEl.textContent = cfg.emoji;
  if (sideTitleEl) sideTitleEl.textContent = `${cfg.brandName} ${cfg.kaomoji}`;

  const tasksTitleEl = document.getElementById('tasksTabTitle');
  if (tasksTitleEl) tasksTitleEl.textContent = t(`${cfg.brandPrefix} Tasks ✿`, `Tareas para ${roleLabel} ✿`);

  const ledgerNavLabel = document.getElementById('sideNavLedgerLabel');
  if (ledgerNavLabel) ledgerNavLabel.textContent = t(`${cfg.treatEmoji} Ledger`, `Historial ${cfg.treatEmoji}`);

  const ledgerTitleEl = document.getElementById('ledgerTabTitle');
  if (ledgerTitleEl) ledgerTitleEl.textContent = t(`Points Ledger ${cfg.treatEmoji}`, `Historial de premios ${cfg.treatEmoji}`);

  const welcomeCreateTitle = document.getElementById('welcomeCreateTitle');
  if (welcomeCreateTitle) welcomeCreateTitle.textContent = t(`Create a New Space ${cfg.treatEmoji}`, `Crear un espacio nuevo ${cfg.treatEmoji}`);

  const homeLogBtn = document.getElementById('homeLogCarrotsBtn');
  if (homeLogBtn) homeLogBtn.innerHTML = `<span>${t('+ Log Points', '+ Registrar puntos')} ${cfg.treatEmoji}</span>`;

  const pointsModalTitle = document.getElementById('pointsModalTitle');
  if (pointsModalTitle) pointsModalTitle.textContent = t(`Log ${cfg.brandName} ${cfg.treatEmoji}`, `Registrar ${cfg.brandName} ${cfg.treatEmoji}`);

  const shopBalanceUnit = document.getElementById('shopBalanceUnit');
  if (shopBalanceUnit) shopBalanceUnit.textContent = `${t('pts', 'puntos')} ${cfg.treatEmoji}`;

  const shopSubtitle = document.getElementById('shopTabSubtitle');
  if (shopSubtitle) shopSubtitle.textContent = t(`Spend ${cfg.brandName} on treats`, `Canjeá ${cfg.brandName} por premios`);

  const rewardCostLabel = document.getElementById('rewardCostLabel');
  if (rewardCostLabel) rewardCostLabel.textContent = t(`Cost (${cfg.brandName})`, `Costo (${cfg.brandName})`);

  const addTaskModalTitle = document.getElementById('addTaskModalTitle');
  if (addTaskModalTitle) addTaskModalTitle.textContent = t(`New ${cfg.brandPrefix} Task .☘︎ ݁˖`, `Nueva tarea para ${roleLabel} .☘︎ ݁˖`);

  const pinModalDesc = document.getElementById('pinModalDesc');
  if (pinModalDesc) {
    pinModalDesc.textContent = t(
      `Enter this space's 4-digit Owner PIN to switch to dark mode and manage tasks & ${cfg.brandName}.`,
      `Ingresá el PIN de 4 dígitos del Dueño para activar el modo oscuro y administrar tareas y ${cfg.brandName}.`
    );
  }

  const welcomeJoinDesc = document.getElementById('welcomeJoinDesc');
  if (welcomeJoinDesc) {
    welcomeJoinDesc.textContent = t(
      `Enter the Room Code shared by your partner to connect to your shared ${cfg.brandPrefix} Space in real time across phones, tablets, or PC.`,
      `Ingresá el código de sala que compartió tu pareja para conectarse en tiempo real a su espacio ${cfg.brandPrefix} desde celular, tablet o PC.`
    );
  }

  const shopTitleEl = document.querySelector('#view-shop h2');
  if (shopTitleEl) shopTitleEl.textContent = t("Owner's Shop ݁ ˖Ი𐑼⋆", 'Tienda del Dueño ݁ ˖Ი𐑼⋆');

  const welcomeNameLabel = document.getElementById('welcomeAnimalNameLabel');
  if (welcomeNameLabel) welcomeNameLabel.textContent = t(`${cfg.roleLabelEn} Name`, `Nombre de ${roleLabel}`);

  const settingsNameLabel = document.getElementById('settingsAnimalNameLabel');
  if (settingsNameLabel) settingsNameLabel.textContent = t(`${cfg.roleLabelEn} Name`, `Nombre de ${roleLabel}`);

  const joinInput = document.getElementById('welcomeJoinCodeInput');
  if (joinInput) {
    joinInput.placeholder = cfg.codeExample;
    joinInput.dataset.originalPlaceholder = cfg.codeExample;
  }

  const nameInput = document.getElementById('welcomeBunnyNameInput');
  if (nameInput) {
    nameInput.placeholder = cfg.defaultNameEn;
    nameInput.dataset.originalPlaceholder = cfg.defaultNameEn;
  }

  const settingsNameInput = document.getElementById('settingsUserNameInput');
  if (settingsNameInput) {
    settingsNameInput.placeholder = t(`e.g. ${cfg.defaultNameEn}`, `ej. ${getAnimalDefaultName(currentAnimal)}`);
    settingsNameInput.dataset.originalPlaceholder = `e.g. ${cfg.defaultNameEn}`;
  }

  const newTaskBtn = document.getElementById('submitNewTaskBtn');
  if (newTaskBtn) newTaskBtn.textContent = t(`Add Task for ${cfg.roleLabelEn} .✦ ݁˖`, `Agregar tarea para ${roleLabelLower} .✦ ݁˖`);

  const scheduledDesc = document.getElementById('scheduledTimeDesc');
  if (scheduledDesc) scheduledDesc.textContent = t(`Notifies ${roleLabelLower} at that clock time in their local time zone`, `Le avisa a ${roleLabelLower} a esa hora local`);

  const proofDesc = document.getElementById('requireProofDesc');
  if (proofDesc) proofDesc.textContent = t(`${cfg.roleLabelEn} must attach photo or short video`, `${roleLabel} debe adjuntar una foto o video corto`);

  const resetTitle = document.getElementById('resetModalTitle');
  if (resetTitle) resetTitle.textContent = t(`Reset all ${cfg.brandName}?`, `¿Restablecer todos los ${cfg.brandName}?`);

  const resetEmoji = document.getElementById('resetModalEmoji');
  if (resetEmoji) resetEmoji.textContent = `${cfg.emoji}💭`;

  const pushHelp = document.getElementById('pushNotifHelpText');
  if (pushHelp) {
    pushHelp.textContent = t(
      `Push alerts are sent to devices subscribed to this role, even when ${cfg.brandName} is closed. Enable system alerts above on every phone or browser you want to receive them on.`,
      `Las alertas push se envían a los dispositivos suscritos a este rol, incluso con ${cfg.brandName} cerrado. Activá los avisos del sistema arriba en cada celular o navegador donde quieras recibirlas.`
    );
  }

  const systemAlertsDesc = document.getElementById('systemAlertsDesc');
  if (systemAlertsDesc) {
    systemAlertsDesc.textContent = t(
      `Sends live alerts when tasks are completed, scheduled task times arrive (in each person's local time!), rewards are redeemed, or ${cfg.brandName} change.`,
      `Envía alertas en vivo cuando se completan tareas, llega la hora programada (¡en la hora local de cada uno!), se canjean premios o cambian los ${cfg.brandName}.`
    );
  }

  renderAnimalWheelPopover();
  renderPaletteOptions();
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
    ? t(`Tasks completed by ${getAnimalRoleLabel(currentAnimal)}`, `Tareas completadas por ${getAnimalRoleLabel(currentAnimal)}`)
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
  if (!currentUser) throw new Error('Connect to your room first.');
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
  if (!activeRoomCode || !currentUser) throw new Error('Join a room before enabling push.');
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
  const brandName = getAnimalConfig(currentAnimal).brandName;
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
      t(`${brandName} Push Ready ${getAnimalConfig(currentAnimal).emoji}`, `Alertas push de ${brandName} listas ${getAnimalConfig(currentAnimal).emoji}`),
      t(`This device is subscribed to ${brandName} push alerts.`, `Este dispositivo está suscrito a las alertas push de ${brandName}.`)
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
  const roleLabel = getAnimalRoleLabel(currentAnimal);
  document.getElementById('alertsRoleSubtitle').textContent = isOwnerMode
    ? t(`Showing notifications for ${getDisplayPartnerName()} (Owner)`, `Mostrando notificaciones de ${getDisplayPartnerName()} (Dueño)`)
    : t(`Showing notifications for ${getDisplayUserName()} (${roleLabel})`, `Mostrando notificaciones de ${getDisplayUserName()} (${roleLabel})`);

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
  const brandName = getAnimalConfig(currentAnimal).brandName;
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
        t(`Scheduled for ${task.scheduledTime} (your local time) • +${task.points} ${brandName}`, `Programada para las ${task.scheduledTime} (tu hora local) • +${task.points} ${brandName}`),
        eventKey
      );
      if (created) {
        addedAny = true;
        dispatchRolePushNotification(
          'bunny',
          'scheduled',
          t(`Time for: ${task.emoji} ${task.title}`, `Hora de: ${task.emoji} ${task.title}`),
          t(`Scheduled for ${task.scheduledTime} (your local time) • +${task.points} ${brandName}`, `Programada para las ${task.scheduledTime} (tu hora local) • +${task.points} ${brandName}`)
        );
      }
    }
  }

  if (addedAny) {
    await saveState();
  }
}

async function applyDailyTaskPenalty() {
  if (isOwnerMode || !activeRoomCode || !Array.isArray(state.tasks)) return;
  const today = getLocalDateKey();
  const realTasks = state.tasks.filter(t => !t.isPlaceholder);
  const brandName = getAnimalConfig(currentAnimal).brandName;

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
      getAnimalConfig(currentAnimal).treatEmoji,
      currentLanguage === 'es' ? `Penalización diaria: -5 ${brandName}` : `Daily penalty: -5 ${brandName}`,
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

async function initApp() {
  updateNotifPermissionLabel();
  getServiceWorkerRegistration();
  applyAnimalBranding();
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
  'Complete tasks & attach proof to earn carrots': 'Completá tareas y adjuntá pruebas para ganar premios',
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
  'Owner Title': 'Nombre del Dueño',
  '4-Digit Owner PIN (protects tasks & points)': 'PIN de 4 dígitos del Dueño (protege tareas y puntos)',
  'Create Space & Get Room Code ☆': 'Crear espacio y obtener código ☆',
  'Carrot Ledger': 'Historial de premios',
  "Owner's Shop": 'Tienda del Dueño',
  'Active Space': 'Espacio activo',
  'Copy 📋': 'Copiar 📋',
  'New update': 'Novedades',
  'Tap to view notifications': 'Tocá para ver las notificaciones',
  'Your BunnyPoints': 'Tus puntos',
  '+ Log Carrots': '+ Registrar puntos',
  'See all': 'Ver todo',
  'Latest activity': 'Actividad reciente',
  'recent': 'reciente',
  'Full ledger': 'Historial completo',
  'Your partner': 'Tu pareja',
  'Owner Mode': 'Modo Dueño',
  'Under Revision': 'En revisión',
  'Checking status...': 'Comprobando estado...',
  'Send ❤︎': 'Enviar ❤︎',
  'Every hop, treat & reward logged': 'Cada paso, premio y recompensa registrado',
  '+ Log Entry': '+ Registrar movimiento',
  'Clear activity history': 'Borrar historial de actividad',
  'Spend BunnyPoints on treats': 'Canjeá puntos por premios',
  '+ Add Reward': '+ Agregar recompensa',
  'Available Balance': 'Saldo disponible',
  'pts 🥕': 'puntos',
  'Shared space, notifications, Owner Mode & theme': 'Espacio compartido, notificaciones, Modo Dueño y tema',
  'Alerts ready in-app': 'Avisos disponibles en la app',
  'Tap Enable Alerts to subscribe this device': 'Tocá «Activar avisos» para suscribir este dispositivo',
  'System notifications allowed': 'Notificaciones del sistema activadas',
  'Browser blocked — using in-app alerts': 'Bloqueadas en el navegador — usando avisos en la app',
  'In-app banner alerts active': 'Avisos internos de la app activos',
  'Enable Alerts': 'Activar avisos',
  'Push Notifications 🔔': 'Notificaciones push 🔔',
  'Choose which updates reach this device': 'Elegí qué avisos recibe este dispositivo',
  'Notify this device when:': 'Avisarme en este dispositivo cuando:',
  'Tasks completed / reviewed': 'Tareas completadas o revisadas',
  'Tasks approved / rejected': 'Tareas aprobadas o rechazadas',
  'New tasks added': 'Se agreguen tareas',
  'Rewards & penalties (+/- pts)': 'Recompensas y penalizaciones (+/- puntos)',
  'Shop redeems': 'Canjes de la tienda',
  'New Chat messages': 'Nuevos mensajes del chat',
  'Each device must enable notifications separately. On iPhone/iPad, add the site to the Home Screen first (iOS/iPadOS 16.4+).': 'Cada dispositivo debe activar las notificaciones por separado. En iPhone/iPad, primero agregá el sitio a la pantalla de inicio (iOS/iPadOS 16.4+).',
  'Auto-compressed for fast cloud sync': 'Se comprime automáticamente para sincronizar más rápido',
  '📷 Upload': '📷 Subir',
  'Shared Space Code': 'Código del espacio compartido',
  '☁️ Synced': '☁️ Sincronizado',
  '☁️ Cloud Synced': '☁️ Sincronizado',
  'Share your invite link or Room Code so your partner connects to this exact space.': 'Compartí tu enlace de invitación o código para que tu pareja se conecte a este espacio.',
  '🔗 Copy Invite Link': '🔗 Copiar enlace de invitación',
  '🚪 Switch / Leave Space': '🚪 Cambiar / salir del espacio',
  'Unlock Owner Mode with your 4-digit PIN': 'Desbloqueá el Modo Dueño con tu PIN de 4 dígitos',
  'Unlock Owner': 'Desbloquear Dueño',
  'Lock to return to Bunny Mode & Day theme': 'Bloquear para volver al tema Día',
  'Day / Night Mode': 'Modo Día / Noche',
  'Switch Day/Night': 'Cambiar Día/Noche',
  'Owner Controls & Names ♕': 'Controles y nombres del Dueño ♕',
  'Owner Only': 'Solo Dueño',
  'Owner Subtitle': 'Subtítulo del Dueño',
  'Reset Space Data': 'Restablecer datos del espacio',
  'Reset points to 0 & restore defaults': 'Restablecer puntos a 0 y restaurar valores iniciales',
  'Reset': 'Restablecer',
  'Log BunnyPoints 🥕': 'Registrar puntos',
  '+ Earn Points': '+ Sumar puntos',
  '- Deduct Points': '- Descontar puntos',
  'Amount': 'Cantidad',
  'Note / Reason': 'Nota / motivo',
  'Confirm Points ⋆˙⟡': 'Confirmar puntos ⋆˙⟡',
  'New Shop Reward ˚. ᵎᵎ': 'Nueva recompensa de tienda ˚. ᵎᵎ',
  'Icon': 'Ícono',
  'Reward Title': 'Nombre de la recompensa',
  'Cost (BunnyPoints)': 'Costo (puntos)',
  'Add to the Shop': 'Agregar a la tienda',
  'New Bunny Task .☘︎ ݁˖': 'Nueva tarea .☘︎ ݁˖',
  'Task Description': 'Descripción de la tarea',
  'Reward (+ pts)': 'Recompensa (+ puntos)',
  'Penalty if Rejected (pts)': 'Penalización si se rechaza (puntos)',
  'Scheduled Time (Optional) ⏰': 'Hora programada (opcional) ⏰',
  'Clear time': 'Borrar hora',
  'Require Proof? 📷': '¿Requiere prueba? 📷',
  'What proof is needed?': '¿Qué prueba se necesita?',
  'Daily / Repeatable Habit 🔄': 'Hábito diario / repetible 🔄',
  'Easily reset task after approval': 'La tarea se reinicia fácilmente tras aprobarla',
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
  "Enter this space's 4-digit Owner PIN to switch to dark mode and manage tasks & BunnyPoints.": 'Ingresá el PIN de 4 dígitos del Dueño para activar el modo oscuro y administrar tareas y puntos.',
  'Enter Owner Mode ♕': 'Entrar al Modo Dueño ♕',
  'Notifications 🔔': 'Notificaciones 🔔',
  'Alerts for your current mode': 'Avisos para tu modo actual',
  'Clear': 'Borrar',
  'This will set the balance back to 0 and restore default tasks & rewards for this space.': 'Esto restablecerá el saldo a 0 y restaurará las tareas y recompensas iniciales.',
  'Cancel': 'Cancelar',
  'Yes, Reset': 'Sí, restablecer',
  '✨ Saved!': '✨ ¡Guardado!',
  'Your partner has not shared a time zone.': 'Tu pareja todavía no compartió su zona horaria.',
  'Carrot Ledger 🥕': 'Historial de premios',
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
  '✓ Complete': '✓ Completar',
  '📷 Attach Proof': '📷 Adjuntar prueba',
  '⏳ Under Revision': '⏳ En revisión',
  '⏳ Review Proof': '⏳ Revisar prueba',
  '🔄 Reset Again': '🔄 Reiniciar tarea',
  '✨ No proof needed': '✨ Sin prueba requerida',
  '✕ Rejected — Redo': '✕ Rechazada — Reintentar',
  'Needs Redo': 'Debe reintentar',
  'Alerts': 'Avisos',
  'e.g. Owner': 'ej. Dueño',
  'e.g. Caretaker': 'ej. Cuidador',
  'e.g. Finished chores, Extra cute today!': 'ej. Hizo las tareas, ¡se portó muy bien!',
  'e.g. Strawberry Matcha': 'ej. Postre favorito',
  'e.g. Lunch or Paint a bit': 'ej. Almorzar o dibujar un rato',
  'e.g. Photo / Screenshot or 5 sec video': 'ej. Foto / captura o video de 5 s',
  'e.g. All done! 🐰💧': 'ej. ¡Listo! 💧',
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
  applyAnimalBranding();
  applyEffectiveTheme();
  refreshWelcomeSyncStatusLabel();
  if (activeRoomCode) renderAll();
}

function showWelcomeOverlay() {
  setLanguage(currentLanguage);
  applyAnimalBranding();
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
  const cfg = getAnimalConfig(currentAnimal);
  const bunnyName = document.getElementById('welcomeBunnyNameInput').value.trim() || cfg.defaultNameEn;
  const ownerTitle = document.getElementById('welcomeOwnerTitleInput').value.trim() || 'Owner';
  const rawPin = document.getElementById('welcomeOwnerPinInput').value.trim();

  if (!/^\d{4}$/.test(rawPin)) {
    showToast(t('Please enter a 4-digit Owner PIN (e.g. 1234) 🔐', 'Ingresá un PIN de 4 dígitos para el Dueño (ej. 1234) 🔐'));
    return;
  }

  const newCode = generateRandomRoomCode();
  const newSpaceData = {
    ...JSON.parse(JSON.stringify(DEFAULT_ROOM_DATA)),
    animalType: currentAnimal,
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
      showToast(t('Could not create cloud room, saved locally', 'No se pudo crear en la nube, guardado localmente'));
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
        showToast(t(`Space "${code}" not found—check the code!`, `No se encontró el espacio "${code}"—revisá el código`));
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
      showToast(t(`Space "${code}" not found locally`, `No se encontró el espacio "${code}" localmente`));
      return;
    }
    state = local;
  }

  currentAnimal = normalizeAnimalKey(state.animalType || currentAnimal);
  try { localStorage.setItem('bunnyPoints_animal', currentAnimal); } catch (e) {}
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

  currentAnimal = normalizeAnimalKey(state.animalType || currentAnimal);
  try { localStorage.setItem('bunnyPoints_animal', currentAnimal); } catch (e) {}

  saveLocalRoomBackup(roomCode, state);
  applyAnimalBranding();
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
        currentAnimal = normalizeAnimalKey(state.animalType || currentAnimal);
        try { localStorage.setItem('bunnyPoints_animal', currentAnimal); } catch (e) {}
        if (!getSavedRoleForRoom(roomCode) && state.ownerUid && state.ownerUid === currentUser.uid) {
          isOwnerMode = true;
          saveSavedRoleForRoom(roomCode, true);
        }
        saveLocalRoomBackup(roomCode, state);
        applyAnimalBranding();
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
          currentAnimal = normalizeAnimalKey(state.animalType || currentAnimal);
          try { localStorage.setItem('bunnyPoints_animal', currentAnimal); } catch (e) {}
          saveLocalRoomBackup(roomCode, state);
          applyAnimalBranding();
          applyEffectiveTheme();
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
  state.animalType = currentAnimal;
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
  applyAnimalBranding();
  applyEffectiveTheme();
  try {
    localStorage.removeItem('bunnyPoints_activeRoomCode');
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete('room');
    window.history.replaceState({}, '', nextUrl.toString());
  } catch (e) {}
  showWelcomeOverlay();
}

function handleRoleToggle() {
  if (isOwnerMode) {
    isOwnerMode = false;
    saveSavedRoleForRoom(activeRoomCode, false);
    manualThemeOverride = null;
    applyEffectiveTheme();
    renderAll();
    showToast(t(`Switched back to ${getDisplayUserName()}'s ${getAnimalRoleLabel(currentAnimal)} Mode`, `Volviste al modo ${getAnimalRoleLabel(currentAnimal)} de ${getDisplayUserName()}`));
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

function setThemePalette(palette) {
  if (!ALL_PALETTES.includes(palette)) {
    currentPalette = 'blush';
  } else if (!isPaletteAllowedForAnimal(palette, currentAnimal)) {
    const cfg = getAnimalConfig(currentAnimal);
    showToast(t(
      `That theme is locked to another animal — using ${cfg.brandName}'s theme`,
      `Ese tema está bloqueado para otro animal — usando el tema de ${cfg.brandName}`
    ));
    currentPalette = ANIMAL_SIGNATURE_PALETTES[normalizeAnimalKey(currentAnimal)];
  } else {
    currentPalette = palette;
  }

  try { localStorage.setItem('bunnyPoints_palette', currentPalette); } catch (e) {}
  applyEffectiveTheme();
}

function getEffectiveMode() {
  return manualThemeOverride || (isOwnerMode ? 'dark' : 'light');
}

function applyEffectiveTheme() {
  syncPaletteToCurrentAnimal(false);
  const mode = getEffectiveMode();
  const isDark = mode === 'dark';
  document.body.setAttribute('data-palette', currentPalette);
  document.body.setAttribute('data-mode', mode);

  renderPaletteOptions();

  document.getElementById('moonIcon').classList.toggle('hidden', isDark);
  document.getElementById('sunIcon').classList.toggle('hidden', !isDark);

  const label = document.getElementById('themeModeLabel');
  if (label) {
    label.textContent = getPaletteLabel(currentPalette, isDark);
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
  applyAnimalBranding();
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
    showToast(t('Set a point reward above 0', 'Poné una recompensa mayor a 0'));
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
    showToast(t('This is just an example task — ask Owner to add real ones!', 'Esta es una tarea de ejemplo — pedile al Dueño que agregue reales'));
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
      showToast(t('Could not read photo—try another image', 'No se pudo leer la foto—probá con otra imagen'));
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
      showToast(t('Could not load video clip', 'No se pudo cargar el video'));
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
  const brandName = getAnimalConfig(currentAnimal).brandName;
  document.getElementById('reviewTaskTitle').textContent = `${task.emoji} ${localizeDynamicText(task.title)}`;
  document.getElementById('reviewTaskMeta').textContent = t(
    `Worth +${task.points} ${brandName} • Submitted ${task.submittedAt || 'recently'}`,
    `Vale +${task.points} ${brandName} • Enviada ${task.submittedAt || 'recientemente'}`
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
  const brandName = getAnimalConfig(currentAnimal).brandName;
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
    `${getDisplayPartnerName()} accepted "${task.title}" and rewarded +${awarded} ${brandName}! New balance: ${state.points} pts.`,
    `${getDisplayPartnerName()} aprobó "${task.title}" y otorgó +${awarded} ${brandName}. Nuevo saldo: ${state.points} pts.`
  );
  pushSharedNotification('bunny', '🎉', t(`Task Approved: +${awarded} ${brandName}!`, `¡Tarea aprobada: +${awarded} ${brandName}!`), `${getDisplayPartnerName()} ${t('accepted', 'aprobó')} "${task.title}"`);
  dispatchRolePushNotification('bunny', 'tasks', t(`Task Approved: +${awarded} ${brandName}!`, `¡Tarea aprobada: +${awarded} ${brandName}!`), acceptBody);

  closeModal('reviewTaskModal');
  await saveState();
  showToast(t(`Approved! +${awarded} ${brandName} awarded to ${getDisplayUserName()} 🎉`, `¡Aprobada! +${awarded} ${brandName} para ${getDisplayUserName()} 🎉`));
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

function notifyPointsChange(delta, note) {
  const cfg = getAnimalConfig(currentAnimal);
  const brandName = cfg.brandName;
  const title = delta >= 0
    ? t(`+${delta} ${brandName} from ${getDisplayPartnerName()}!`, `¡+${delta} ${brandName} de ${getDisplayPartnerName()}!`)
    : t(`${delta} ${brandName} from ${getDisplayPartnerName()}`, `${delta} ${brandName} de ${getDisplayPartnerName()}`);
  const body = `${note} • ${t('Balance', 'Saldo')}: ${state.points} pts`;
  pushSharedNotification('bunny', delta >= 0 ? cfg.treatEmoji : '💔', title, body);
  dispatchRolePushNotification('bunny', 'points', title, body);
}

async function quickAdjustPoints(delta, note) {
  if (!isOwnerMode) {
    showToast(t('Unlock Owner Mode to adjust points ♕', 'Desbloqueá el Modo Dueño para ajustar puntos ♕'));
    return;
  }
  const cfg = getAnimalConfig(currentAnimal);
  const brandName = cfg.brandName;
  const localizedNote = currentLanguage === 'es'
    ? (delta === 10 ? `¡Premio por portarse bien! ${cfg.treatEmoji}` : (delta === 20 ? '¡Bonus extra dulce! ✨' : note))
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
  showToast(`${delta >= 0 ? '+' : ''}${delta} ${brandName}! ${cfg.treatEmoji}`);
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
    showToast(t('Please enter a valid number', 'Ingresá un número válido'));
    return;
  }
  const cfg = getAnimalConfig(currentAnimal);
  const brandName = cfg.brandName;
  const delta = currentPointsMode === 'add' ? rawVal : -rawVal;
  const note = document.getElementById('pointsReasonInput').value.trim() || (
    currentPointsMode === 'add'
      ? t(`Earned ${brandName} ${cfg.treatEmoji}`, `${brandName} ganados ${cfg.treatEmoji}`)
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
    showToast(t(`Switch to ${getDisplayUserName()}'s ${getAnimalRoleLabel(currentAnimal)} Mode to redeem rewards`, `Cambiá al modo ${getAnimalRoleLabel(currentAnimal)} de ${getDisplayUserName()} para canjear premios`));
    return;
  }

  const reward = state.rewards.find(r => r.id === rewardId);
  if (!reward) return;

  if (reward.isPlaceholder) {
    showToast(t('This is just an example reward — ask Owner to add real ones! 🛍️', 'Esta es una recompensa de ejemplo — pedile al Dueño que agregue reales 🛍️'));
    return;
  }

  const cfg = getAnimalConfig(currentAnimal);
  const brandName = cfg.brandName;
  if (state.points < reward.cost) {
    showToast(t(`Need ${reward.cost - state.points} more ${brandName}! ${cfg.treatEmoji}`, `¡Necesitás ${reward.cost - state.points} ${brandName} más! ${cfg.treatEmoji}`));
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
  const redeemBody = t(`Spent ${reward.cost} ${brandName} • ${state.points} pts remaining`, `Gastó ${reward.cost} ${brandName} • Quedan ${state.points} pts`);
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
    showToast(t('Set a point cost above 0', 'Poné un costo mayor a 0'));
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

  state.userName = document.getElementById('settingsUserNameInput').value.trim() || getAnimalConfig(currentAnimal).defaultNameEn;
  state.partnerName = document.getElementById('settingsPartnerNameInput').value.trim() || 'Owner';
  state.partnerRole = document.getElementById('settingsPartnerRoleInput').value.trim() || 'Caretaker';
  state.ownerPin = nextPin;
  state.animalType = currentAnimal;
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
    animalType: currentAnimal,
    userName: state.userName,
    partnerName: state.partnerName,
    partnerRole: state.partnerRole,
    ownerPin: state.ownerPin
  };
  closeModal('resetModal');
  await saveState();
  switchTab('home');
  showToast(t('Points, tasks & shop reset to fresh defaults!', '¡Puntos, tareas y tienda restablecidos!'));
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function formatNow() {
  const d = new Date();
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' • ' +
         d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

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
    showToast(t('Could not process image', 'No se pudo procesar la imagen'));
  }
  event.target.value = '';
}

async function removeCurrentProfileAvatar() {
  if (isOwnerMode) state.ownerAvatar = '';
  else state.bunnyAvatar = '';
  await saveState();
  showToast(t('Profile photo removed 🐾', 'Foto de perfil eliminada 🐾'));
}

const pawSvgMini = `
  <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor">
    <ellipse cx="12" cy="15.5" rx="4.5" ry="3.5"/>
    <circle cx="6.8" cy="10.5" r="1.8"/>
    <circle cx="10.2" cy="8.2" r="1.9"/>
    <circle cx="13.8" cy="8.2" r="1.9"/>
    <circle cx="17.2" cy="10.5" r="1.8"/>
  </svg>`;

function renderTaskCard(task, compact = false) {
  const status = task.status || 'todo';
  const isPlaceholder = Boolean(task.isPlaceholder);
  let statusPill = '';
  let actionControl = '';

  const scheduleTag = task.scheduledTime
    ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full surface-soft">⏰ ${escapeHtml(task.scheduledTime)}</span>`
    : '';
  const placeholderTag = isPlaceholder
    ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full themed-secondary-btn">${t('Sample', 'Ejemplo')}</span>`
    : '';

  if (status === 'todo') {
    statusPill = task.requireProof
      ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full themed-secondary-btn">📷 ${escapeHtml(localizeDynamicText(task.proofHint) || t('Proof required', 'Requiere prueba'))}</span>`
      : `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full surface-soft">✨ ${t('No proof needed', 'Sin prueba requerida')}</span>`;

    if (!isOwnerMode) {
      actionControl = `
        <button type="button" onclick="handleBunnyTaskAction(${task.id})"
          class="px-3.5 py-2 rounded-full themed-accent-btn font-bold text-xs shadow-xs active:scale-95 transition shrink-0 cursor-pointer">
          ${task.requireProof ? t('📷 Attach Proof', '📷 Adjuntar prueba') : t('✓ Complete', '✓ Completar')}
        </button>`;
    } else {
      actionControl = `<span class="text-[11px] font-bold opacity-65 shrink-0">${t(`Waiting for ${escapeHtml(getDisplayUserName())}`, `Esperando a ${escapeHtml(getDisplayUserName())}`)}</span>`;
    }
  } else if (status === 'review') {
    statusPill = `<span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full themed-accent-btn">⏳ ${t('Under Revision', 'En revisión')}</span>`;
    if (isOwnerMode) {
      actionControl = `
        <button type="button" onclick="openReviewTaskModal(${task.id})"
          class="px-3.5 py-2 rounded-full themed-secondary-btn font-bold text-xs shadow-xs active:scale-95 transition shrink-0 cursor-pointer">
          ${task.proofDataUrl ? t('⏳ Review Proof', '⏳ Revisar prueba') : t('⏳ Review Task', '⏳ Revisar tarea')}
        </button>`;
    } else {
      actionControl = `<span class="text-[11px] font-bold themed-highlight-text shrink-0">⏳ ${t('Under Revision', 'En revisión')}</span>`;
    }
  } else if (status === 'approved') {
    statusPill = `<span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full themed-secondary-btn">✓ ${t('Approved', 'Aprobada')}</span>`;
    if (isOwnerMode && task.repeatable !== false) {
      actionControl = `
        <button type="button" onclick="resetTaskToTodo(${task.id})"
          class="px-3 py-1.5 rounded-full surface-soft font-bold text-[11px] active:scale-95 transition shrink-0 cursor-pointer">
          🔄 ${t('Reset Again', 'Reiniciar tarea')}
        </button>`;
    } else {
      actionControl = `<span class="text-xs font-bold themed-highlight-text shrink-0">${t('Done! 🎉', '¡Lista! 🎉')}</span>`;
    }
  } else if (status === 'rejected') {
    statusPill = `<span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full surface-soft themed-highlight-text">✕ ${t('Needs Redo', 'Debe reintentar')}</span>`;
    if (!isOwnerMode) {
      actionControl = `
        <button type="button" onclick="handleBunnyTaskAction(${task.id})"
          class="px-3.5 py-2 rounded-full themed-accent-btn font-bold text-xs shadow-xs active:scale-95 transition shrink-0 cursor-pointer">
          ${t('✕ Rejected — Redo', '✕ Rechazada — Reintentar')}
        </button>`;
    } else {
      actionControl = `<span class="text-[11px] font-bold themed-highlight-text shrink-0">${t('Rejected', 'Rechazada')}</span>`;
    }
  }

  return `
    <div class="surface-card rounded-[24px] p-4 flex items-center justify-between gap-3 ${status === 'approved' ? 'opacity-80' : ''}">
      <div class="flex items-start gap-3 min-w-0">
        <div class="w-10 h-10 rounded-2xl surface-soft flex items-center justify-center text-lg shrink-0 mt-0.5">
          ${escapeHtml(task.emoji)}
        </div>
        <div class="min-w-0 space-y-1">
          <div class="font-bold text-sm leading-snug ${status === 'approved' ? 'line-through opacity-75' : ''}">
            ${escapeHtml(localizeDynamicText(task.title))}
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-xs font-bold themed-highlight-text">+${task.points} pts</span>
            ${placeholderTag}
            ${scheduleTag}
            ${statusPill}
          </div>
        </div>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        ${actionControl}
        ${isOwnerMode && !compact ? `
          <button type="button" onclick="deleteTask(${task.id})" title="${t('Delete task', 'Eliminar tarea')}"
            class="w-7 h-7 rounded-full surface-soft flex items-center justify-center text-xs opacity-65 hover:opacity-100 cursor-pointer">
            ✕
          </button>` : ''}
      </div>
    </div>`;
}

function renderAll() {
  const cfg = getAnimalConfig(currentAnimal);
  const roleLabel = getAnimalRoleLabel(currentAnimal);
  const displayUser = getDisplayUserName();
  const displayPartner = getDisplayPartnerName();

  document.getElementById('headerRoomCodeText').textContent = activeRoomCode || 'BUNNY-0000';
  document.getElementById('settingsRoomCodeDisplay').textContent = activeRoomCode || 'BUNNY-0000';
  const sideRoomEl = document.getElementById('sideRoomCodeText');
  if (sideRoomEl) sideRoomEl.textContent = activeRoomCode || 'BUNNY-0000';

  const syncDot = document.getElementById('syncIndicatorDot');
  const sideSyncDot = document.getElementById('sideSyncDot');
  const syncBadge = document.getElementById('settingsSyncStatusBadge');
  if (isCloudReady) {
    syncDot.className = 'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#5EB589] border-2 border-white';
    if (sideSyncDot) sideSyncDot.className = 'w-2 h-2 rounded-full bg-[#5EB589]';
    syncBadge.textContent = t('☁️ Cloud Synced', '☁️ Sincronizado');
  } else {
    syncDot.className = 'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#FFACC7] border-2 border-white';
    if (sideSyncDot) sideSyncDot.className = 'w-2 h-2 rounded-full bg-[#FFACC7]';
    syncBadge.textContent = t('💾 Local Only', '💾 Solo local');
  }

  const currentAvatar = isOwnerMode ? state.ownerAvatar : state.bunnyAvatar;
  const partnerAvatar = isOwnerMode ? state.bunnyAvatar : state.ownerAvatar;
  const headerProfileImg = document.getElementById('headerProfileImg');
  const headerDefaultPawIcon = document.getElementById('headerDefaultPawIcon');
  if (currentAvatar) {
    headerProfileImg.src = currentAvatar;
    headerProfileImg.classList.remove('hidden');
    headerDefaultPawIcon.classList.add('hidden');
  } else {
    headerProfileImg.classList.add('hidden');
    headerDefaultPawIcon.classList.remove('hidden');
  }

  const settingsAvatarPreviewImg = document.getElementById('settingsAvatarPreviewImg');
  const settingsAvatarFallbackEmoji = document.getElementById('settingsAvatarFallbackEmoji');
  const removeAvatarBtn = document.getElementById('removeAvatarBtn');
  document.getElementById('settingsAvatarTitle').textContent = isOwnerMode
    ? t(`${displayPartner} Profile Photo`, `Foto de perfil de ${displayPartner}`)
    : t(`${displayUser} Profile Photo`, `Foto de perfil de ${displayUser}`);
  if (currentAvatar) {
    settingsAvatarPreviewImg.src = currentAvatar;
    settingsAvatarPreviewImg.classList.remove('hidden');
    settingsAvatarFallbackEmoji.classList.add('hidden');
    removeAvatarBtn.classList.remove('hidden');
  } else {
    settingsAvatarPreviewImg.classList.add('hidden');
    settingsAvatarFallbackEmoji.textContent = isOwnerMode ? '♕' : cfg.emoji;
    settingsAvatarFallbackEmoji.classList.remove('hidden');
    removeAvatarBtn.classList.add('hidden');
  }

  const greetingHtml = isOwnerMode
    ? `${t('Hi', 'Hola')}, <span class="underline decoration-wavy decoration-2 underline-offset-4">${escapeHtml(displayPartner)}</span>`
    : `${t('Hi', 'Hola')}, <span class="underline decoration-wavy decoration-2 underline-offset-4">${escapeHtml(displayUser)}</span>`;

  document.getElementById('greetingContainer').innerHTML = greetingHtml;
  const desktopGreetingEl = document.getElementById('desktopGreetingContainer');
  if (desktopGreetingEl) desktopGreetingEl.innerHTML = greetingHtml;

  const headerRoleBtn = document.getElementById('headerRoleBtn');
  document.getElementById('headerRoleEmoji').textContent = isOwnerMode ? '♕' : cfg.emoji;
  document.getElementById('headerRoleText').textContent = isOwnerMode
    ? t('Owner Mode', 'Modo Dueño')
    : t(`${cfg.roleLabelEn} Mode`, `Modo ${roleLabel}`);
  document.getElementById('headerLockIcon').textContent = isOwnerMode ? '🔓' : '🔒';
  headerRoleBtn.className = isOwnerMode
    ? 'px-3.5 md:px-4 py-2 rounded-full themed-accent-btn text-xs md:text-sm font-bold flex items-center gap-1.5 shadow-xs active:scale-95 transition-transform cursor-pointer'
    : 'px-3.5 md:px-4 py-2 rounded-full surface-card text-xs md:text-sm font-bold flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer';

  const roleTarget = isOwnerMode ? 'owner' : 'bunny';
  const roleAlerts = (state.notifications || []).filter(n => n.target === roleTarget);
  const readSet = getReadNotifIds();
  const unreadAlerts = roleAlerts.filter(n => !readSet.has(n.id));
  const alertDot = document.getElementById('headerAlertDot');
  const liveBanner = document.getElementById('liveAlertBanner');
  alertDot.classList.toggle('hidden', unreadAlerts.length === 0);

  if (unreadAlerts.length > 0) {
    const latest = unreadAlerts[0];
    document.getElementById('liveAlertBannerIcon').textContent = latest.icon || '🔔';
    document.getElementById('liveAlertBannerTitle').textContent = latest.title;
    document.getElementById('liveAlertBannerSub').textContent = latest.body;
    document.getElementById('liveAlertUnreadPill').textContent = unreadAlerts.length > 1 ? `${unreadAlerts.length} ${t('new', 'nuevas')}` : t('New', 'Nueva');
    liveBanner.classList.remove('hidden');
  } else {
    liveBanner.classList.add('hidden');
  }

  document.getElementById('heroBalanceLabel').textContent = isOwnerMode
    ? t(`${displayUser}'s ${cfg.brandName} ${cfg.treatEmoji}`, `${cfg.brandName} de ${displayUser} ${cfg.treatEmoji}`)
    : t(`Your ${cfg.brandName} ${cfg.treatEmoji}`, `Tus ${cfg.brandName} ${cfg.treatEmoji}`);
  document.getElementById('pointsBalanceDisplay').textContent = state.points;
  document.getElementById('shopBalanceDisplay').textContent = state.points;

  document.getElementById('homeLogCarrotsBtn').classList.toggle('hidden', !isOwnerMode);
  const quickControls = document.getElementById('homeQuickAddControls');
  quickControls.classList.toggle('hidden', !isOwnerMode);
  quickControls.classList.toggle('flex', isOwnerMode);
  document.getElementById('homeBunnyHint').classList.toggle('hidden', isOwnerMode);
  document.getElementById('homeAddTaskBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('tasksAddBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('ledgerLogEntryBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('shopAddRewardBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('ownerRoomEditCard').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('ownerResetCard').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('clearLedgerWrapper').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('clearChatBtn').classList.toggle('hidden', !isOwnerMode);

  document.getElementById('settingsRoleTitle').textContent = isOwnerMode
    ? t('Owner Mode Unlocked ♕', 'Modo Dueño desbloqueado ♕')
    : t(`${cfg.roleLabelEn} Mode Active ${cfg.emoji}`, `Modo ${roleLabel} activo ${cfg.emoji}`);
  document.getElementById('settingsRoleSubtitle').textContent = isOwnerMode
    ? t(`Lock to return to ${cfg.roleLabelEn} Mode & Day theme`, `Bloquear para volver al modo ${roleLabel} y tema Día`)
    : t('Unlock Owner Mode with your 4-digit PIN', 'Desbloqueá el Modo Dueño con tu PIN de 4 dígitos');
  document.getElementById('settingsRoleToggleBtn').textContent = isOwnerMode
    ? t('Lock Mode', 'Bloquear modo')
    : t('Unlock Owner', 'Desbloquear Dueño');

  document.getElementById('partnerNameDisplay').textContent = isOwnerMode ? displayUser : displayPartner;
  const partnerPresence = formatPresenceStatus(isOwnerMode ? state.bunnyLastSeen : state.ownerLastSeen);
  document.getElementById('partnerPresenceText').textContent = partnerPresence.label;
  document.getElementById('partnerOnlineDot').className = `absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${partnerPresence.online ? 'bg-[#5EB589]' : 'bg-[#B59CA5]'}`;

  const partnerCardAvatarImg = document.getElementById('partnerCardAvatarImg');
  const partnerCardDefaultPaw = document.getElementById('partnerCardDefaultPaw');
  if (partnerAvatar) {
    partnerCardAvatarImg.src = partnerAvatar;
    partnerCardAvatarImg.classList.remove('hidden');
    partnerCardDefaultPaw.classList.add('hidden');
  } else {
    partnerCardAvatarImg.classList.add('hidden');
    partnerCardDefaultPaw.classList.remove('hidden');
  }
  document.getElementById('partnerCardActionBtn').textContent = isOwnerMode
    ? t(`${cfg.roleLabelEn} Mode`, `Modo ${roleLabel}`)
    : t('Owner Mode', 'Modo Dueño');

  const partnerRoleKey = isOwnerMode ? 'bunny' : 'owner';
  const partnerZone = state[`${partnerRoleKey}Timezone`];
  const partnerLocation = [state[`${partnerRoleKey}City`], state[`${partnerRoleKey}Country`]].filter(Boolean).join(', ');
  let partnerLocalTime = '';
  if (partnerZone) {
    try { partnerLocalTime = new Intl.DateTimeFormat([], { timeZone: partnerZone, hour: '2-digit', minute: '2-digit' }).format(new Date()); } catch (e) {}
  }
  document.getElementById('partnerLocalTimeText').textContent = partnerLocalTime
    ? `${t('Partner local time', 'Hora local de tu pareja')}: ${partnerLocalTime}${partnerLocation ? ` (${partnerLocation})` : ''}`
    : t('Your partner has not shared a time zone.', 'Tu pareja todavía no compartió su zona horaria.');

  const allTasks = state.tasks || [];
  const reviewTasks = allTasks.filter(t => t.status === 'review');
  const actionableTasks = allTasks.filter(t => t.status === 'todo' || t.status === 'rejected' || t.status === 'review');

  const badgeCount = isOwnerMode ? reviewTasks.length : actionableTasks.length;
  ['homeTasksCountBadge', 'navTasksBadge', 'sideNavTasksBadge'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (badgeCount > 0) {
      el.textContent = badgeCount;
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  });

  const summaryBanner = document.getElementById('tasksReviewSummaryBanner');
  if (reviewTasks.length > 0) {
    document.getElementById('tasksReviewSummaryText').textContent = isOwnerMode
      ? (reviewTasks.length === 1
        ? t(`1 task submitted by ${displayUser} ready for your review!`, `¡1 tarea enviada por ${displayUser} lista para revisar!`)
        : t(`${reviewTasks.length} tasks submitted by ${displayUser} ready for your review!`, `¡${reviewTasks.length} tareas enviadas por ${displayUser} listas para revisar!`))
      : (reviewTasks.length === 1
        ? t(`1 task under revision by ${displayPartner}`, `1 tarea en revisión por ${displayPartner}`)
        : t(`${reviewTasks.length} tasks under revision by ${displayPartner}`, `${reviewTasks.length} tareas en revisión por ${displayPartner}`));
    summaryBanner.classList.remove('hidden');
  } else {
    summaryBanner.classList.add('hidden');
  }

  document.getElementById('tasksTabSubtitle').textContent = isOwnerMode
    ? t(`Review ${displayUser}'s submitted proofs & add daily tasks`, `Revisá las pruebas de ${displayUser} y agregá tareas diarias`)
    : t(`Complete tasks & attach proof to earn ${cfg.brandName}`, `Completá tareas y adjuntá pruebas para ganar ${cfg.brandName}`);

  const homeTasksEl = document.getElementById('homeTasksPreview');
  const previewTasks = allTasks.slice(0, 3);
  if (previewTasks.length === 0) {
    homeTasksEl.innerHTML = `<div class="surface-soft rounded-2xl p-4 text-center text-xs opacity-70">${t('No tasks yet. Owner can add tasks!', 'Todavía no hay tareas. ¡El Dueño puede agregarlas!')}</div>`;
  } else {
    homeTasksEl.innerHTML = previewTasks.map(t => renderTaskCard(t, true)).join('');
  }

  const fullTasksEl = document.getElementById('fullTasksList');
  if (allTasks.length === 0) {
    fullTasksEl.innerHTML = `<div class="surface-soft rounded-2xl p-5 text-center text-xs opacity-70 md:col-span-2">${t('No tasks yet. Unlock Owner Mode to add one!', 'Todavía no hay tareas. ¡Desbloqueá el Modo Dueño para agregar una!')}</div>`;
  } else {
    fullTasksEl.innerHTML = allTasks.map(t => renderTaskCard(t, false)).join('');
  }

  const homeShopEl = document.getElementById('homeShopPreview');
  const previewRewards = (state.rewards || []).slice(0, 3);
  homeShopEl.innerHTML = previewRewards.map(r => {
    const canAfford = state.points >= r.cost;
    const isPlaceholder = Boolean(r.isPlaceholder);
    const btnText = isPlaceholder ? t('Example', 'Ejemplo') : (isOwnerMode ? `${r.cost} pts` : t('Redeem', 'Canjear'));
    return `
      <div class="surface-card rounded-[24px] p-3.5 px-4 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-2xl surface-soft flex items-center justify-center text-lg shrink-0">
            ${escapeHtml(r.emoji)}
          </div>
          <div class="truncate">
            <div class="font-bold text-sm truncate">${escapeHtml(localizeDynamicText(r.title))}</div>
            <div class="text-xs font-bold themed-highlight-text">${r.cost} pts</div>
          </div>
        </div>
        <button type="button" onclick="redeemReward(${r.id})"
          class="px-4 py-2 rounded-full font-bold text-xs transition shrink-0 cursor-pointer ${
            isPlaceholder
              ? 'surface-soft opacity-70'
              : (isOwnerMode
                ? 'surface-soft opacity-75'
                : (canAfford ? 'themed-accent-btn active:scale-95 shadow-xs' : 'surface-soft opacity-60'))
          }">
          ${btnText}
        </button>
      </div>`;
  }).join('');

  const fullShopEl = document.getElementById('fullShopList');
  fullShopEl.innerHTML = (state.rewards || []).map(r => {
    const canAfford = state.points >= r.cost;
    const isPlaceholder = Boolean(r.isPlaceholder);
    const btnText = isPlaceholder ? t('Example', 'Ejemplo') : (isOwnerMode ? `${r.cost} pts` : t('Redeem', 'Canjear'));
    return `
      <div class="surface-card rounded-[24px] p-4 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-11 h-11 rounded-2xl surface-soft flex items-center justify-center text-xl shrink-0">
            ${escapeHtml(r.emoji)}
          </div>
          <div class="truncate">
            <div class="font-bold text-sm truncate">${escapeHtml(localizeDynamicText(r.title))}</div>
            <div class="text-xs font-bold themed-highlight-text">${r.cost} ${cfg.brandName}</div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="redeemReward(${r.id})"
            class="px-4 py-2 rounded-full font-bold text-xs transition cursor-pointer ${
              isPlaceholder
                ? 'surface-soft opacity-70'
                : (isOwnerMode
                  ? 'surface-soft opacity-75'
                  : (canAfford ? 'themed-accent-btn active:scale-95 shadow-xs' : 'surface-soft opacity-60'))
            }">
            ${btnText}
          </button>
          ${isOwnerMode ? `
            <button type="button" onclick="deleteReward(${r.id})" title="${t('Delete reward', 'Eliminar recompensa')}"
              class="w-7 h-7 rounded-full surface-soft flex items-center justify-center text-xs opacity-65 hover:opacity-100 cursor-pointer">
              ✕
            </button>` : ''}
        </div>
      </div>`;
  }).join('');

  const homeActEl = document.getElementById('homeActivityList');
  const recentItems = (state.activity || []).slice(0, 3);
  document.getElementById('homeClearHistoryBtn').classList.toggle('hidden', (state.activity || []).length === 0);

  if (recentItems.length === 0) {
    homeActEl.innerHTML = `<div class="surface-soft rounded-2xl p-4 text-center text-xs opacity-70">${t(`No activity yet. Complete a task to earn ${cfg.brandName}! ${cfg.treatEmoji}`, `Todavía no hay actividad. ¡Completá una tarea para ganar ${cfg.brandName}! ${cfg.treatEmoji}`)}</div>`;
  } else {
    homeActEl.innerHTML = recentItems.map(item => `
      <div class="surface-soft rounded-2xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2 min-w-0">
          <span class="themed-highlight-text">${pawSvgMini}</span>
          <span class="font-bold truncate">${escapeHtml(item.note)}</span>
        </div>
        <span class="font-bold shrink-0 ${item.amount >= 0 ? 'themed-highlight-text' : 'opacity-75'}">
          ${item.amount >= 0 ? '+' : ''}${item.amount}
        </span>
      </div>`).join('');
  }

  const fullLedgerEl = document.getElementById('fullLedgerList');
  document.getElementById('clearHistoryBtn').classList.toggle('hidden', !isOwnerMode || (state.activity || []).length === 0);
  if ((state.activity || []).length === 0) {
    fullLedgerEl.innerHTML = `<div class="surface-soft rounded-2xl p-5 text-center text-xs opacity-70 md:col-span-2">${t('No entries in the ledger yet.', 'Todavía no hay movimientos en el historial.')}</div>`;
  } else {
    fullLedgerEl.innerHTML = (state.activity || []).map(item => `
      <div class="surface-card rounded-2xl p-4 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${item.amount >= 0 ? 'themed-secondary-btn' : 'themed-accent-btn'}">
            ${pawSvgMini}
          </div>
          <div class="truncate">
            <div class="font-bold text-sm truncate">${escapeHtml(item.note)}</div>
            <div class="text-[11px] opacity-65">${escapeHtml(item.time)}</div>
          </div>
        </div>
        <div class="font-bold text-sm shrink-0 ${item.amount >= 0 ? 'themed-highlight-text' : 'opacity-80'}">
          ${item.amount >= 0 ? '+' : ''}${item.amount} pts
        </div>
      </div>`).join('');
  }

  renderChatView(partnerPresence, partnerAvatar);
  if (currentActiveTab === 'settings') {
    renderPushNotificationSettings();
  }
}

function renderChatView(partnerPresence, partnerAvatar) {
  const myRole = isOwnerMode ? 'owner' : 'bunny';
  const partnerRole = isOwnerMode ? 'bunny' : 'owner';
  const partnerName = isOwnerMode ? getDisplayUserName() : getDisplayPartnerName();

  document.getElementById('chatHeaderPartnerName').textContent = partnerName;
  document.getElementById('chatHeaderPresenceText').textContent = partnerPresence.label;
  document.getElementById('chatHeaderOnlineDot').className = `absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${partnerPresence.online ? 'bg-[#5EB589]' : 'bg-[#B59CA5]'}`;

  const chatAvatarImg = document.getElementById('chatHeaderAvatarImg');
  const chatAvatarEmoji = document.getElementById('chatHeaderAvatarEmoji');
  if (partnerAvatar) {
    chatAvatarImg.src = partnerAvatar;
    chatAvatarImg.classList.remove('hidden');
    chatAvatarEmoji.classList.add('hidden');
  } else {
    chatAvatarImg.classList.add('hidden');
    chatAvatarEmoji.textContent = isOwnerMode ? getAnimalConfig(currentAnimal).emoji : '♕';
    chatAvatarEmoji.classList.remove('hidden');
  }

  const messages = state.messages || [];
  const lastReadId = Math.max(getLastReadChatId(), Number(state[isOwnerMode ? 'ownerReadChatId' : 'bunnyReadChatId'] || 0));
  const partnerReadId = Number(state[isOwnerMode ? 'bunnyReadChatId' : 'ownerReadChatId'] || 0);
  const unreadIncoming = messages.filter(m => m.sender === partnerRole && m.id > lastReadId);

  if (currentActiveTab === 'chat' && unreadIncoming.length > 0) {
    markChatRead();
  }

  const unreadCount = currentActiveTab === 'chat' ? 0 : unreadIncoming.length;
  ['navChatBadge', 'sideNavChatBadge'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (unreadCount > 0) {
      el.textContent = unreadCount;
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  });

  const container = document.getElementById('chatMessagesContainer');
  if (messages.length === 0) {
    container.innerHTML = `
      <div class="m-auto text-center space-y-1.5 opacity-70 py-8">
        <div class="text-3xl">💌</div>
        <div class="text-sm font-bold">${t('No messages yet', 'Todavía no hay mensajes')}</div>
        <div class="text-xs">${t('Say hi to', 'Saludá a')} ${escapeHtml(partnerName)}!</div>
      </div>`;
    return;
  }

  container.innerHTML = messages.map(m => {
    const isMine = m.sender === myRole;
    return `
      <div class="flex flex-col ${isMine ? 'items-end' : 'items-start'}">
        <div class="max-w-[82%] sm:max-w-[72%] px-4 py-2.5 rounded-2xl text-sm font-semibold leading-snug break-words ${
          isMine ? 'themed-accent-btn rounded-br-xs' : 'surface-soft rounded-bl-xs'
        }">
          ${escapeHtml(m.text)}
        </div>
        <span class="text-[10px] opacity-60 mt-1 px-1">${escapeHtml(formatChatTime(m))}${isMine && m.id <= partnerReadId ? ` · ${t('Seen', 'Visto')}` : ''}</span>
      </div>`;
  }).join('');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

document.addEventListener('visibilitychange', () => {
  if (activeRoomCode) {
    sendPresenceHeartbeat(document.visibilityState === 'hidden');
  }
});

window.addEventListener('pagehide', () => {
  if (activeRoomCode) {
    sendPresenceHeartbeat(true);
  }
});

document.addEventListener('click', (event) => {
  if (animalWheelPopoverOpen && !event.target.closest('#animalWheelContainer')) {
    setAnimalWheelPopoverOpen(false);
  }
});

window.setLanguage = setLanguage;
window.setThemePalette = setThemePalette;
window.toggleTheme = toggleTheme;
window.handleRoleToggle = handleRoleToggle;
window.openAlertsModal = openAlertsModal;
window.handleProfileBadgeClick = handleProfileBadgeClick;
window.handleGreetingClick = handleGreetingClick;
window.copyRoomCode = copyRoomCode;
window.copyInviteLink = copyInviteLink;
window.switchTab = switchTab;
window.openPointsModal = openPointsModal;
window.setPointsMode = setPointsMode;
window.submitPointsModal = submitPointsModal;
window.quickAdjustPoints = quickAdjustPoints;
window.openAddTaskModal = openAddTaskModal;
window.setScheduledTimePreset = setScheduledTimePreset;
window.toggleTaskProofSwitch = toggleTaskProofSwitch;
window.setProofPreset = setProofPreset;
window.toggleTaskRepeatableSwitch = toggleTaskRepeatableSwitch;
window.submitNewTask = submitNewTask;
window.deleteTask = deleteTask;
window.resetTaskToTodo = resetTaskToTodo;
window.handleBunnyTaskAction = handleBunnyTaskAction;
window.handleProofFileSelected = handleProofFileSelected;
window.confirmSubmitProof = confirmSubmitProof;
window.openReviewTaskModal = openReviewTaskModal;
window.openFullscreenImage = openFullscreenImage;
window.handleOwnerRejectTask = handleOwnerRejectTask;
window.handleOwnerAcceptTask = handleOwnerAcceptTask;
window.redeemReward = redeemReward;
window.openAddRewardModal = openAddRewardModal;
window.submitNewReward = submitNewReward;
window.deleteReward = deleteReward;
window.saveLocalTimeProfile = saveLocalTimeProfile;
window.requestSystemNotificationPermission = requestSystemNotificationPermission;
window.toggleRolePushNotifications = toggleRolePushNotifications;
window.saveRolePushPreferences = saveRolePushPreferences;
window.handleProfileAvatarUpload = handleProfileAvatarUpload;
window.removeCurrentProfileAvatar = removeCurrentProfileAvatar;
window.leaveSpaceToWelcome = leaveSpaceToWelcome;
window.saveSettingsFromTab = saveSettingsFromTab;
window.openConfirmResetModal = openConfirmResetModal;
window.confirmResetApp = confirmResetApp;
window.clearHistory = clearHistory;
window.sendChatMessage = sendChatMessage;
window.clearChatHistory = clearChatHistory;
window.submitOwnerPin = submitOwnerPin;
window.clearAlertsForCurrentRole = clearAlertsForCurrentRole;
window.closeModal = closeModal;
window.handleWelcomeJoin = handleWelcomeJoin;
window.handleWelcomeCreate = handleWelcomeCreate;
window.handleAnimalWheelPointerDown = handleAnimalWheelPointerDown;
window.handleAnimalWheelPointerMove = handleAnimalWheelPointerMove;
window.handleAnimalWheelPointerUp = handleAnimalWheelPointerUp;
window.handleAnimalWheelScroll = handleAnimalWheelScroll;
window.requestAnimalChange = requestAnimalChange;
window.cancelAnimalChange = cancelAnimalChange;
window.confirmAnimalChange = confirmAnimalChange;
window.spinAndRequestAnimalChange = spinAndRequestAnimalChange;

initApp();
