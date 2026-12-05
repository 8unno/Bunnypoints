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

// Configuración centralizada de animales y textos localizados
const ANIMAL_THEMES = {
  bunny: {
    key: 'bunny',
    brandPrefix: 'Bunny',
    brandName: 'BunnyPoints',
    kaomoji: 'Ი⑅𐑼',
    emoji: '🐰',
    treatEmoji: '🥕',
    codeExample: 'BUNNY-1234',
    palette: 'bunny-cotton',
    en: { defaultName: 'BunBun', roleLabel: 'Bunny', title: 'BunnyPoints Ი⑅𐑼 Cute Rewards Tracker' },
    es: { defaultName: 'Conejito', roleLabel: 'Conejito', title: 'BunnyPoints Ი⑅𐑼 Seguimiento de premios' },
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
    codeExample: 'PUPPY-1234',
    palette: 'puppy-caramel',
    en: { defaultName: 'PupPup', roleLabel: 'Puppy', title: 'PuppyPoints ૮ • ﻌ - ა Cute Rewards Tracker' },
    es: { defaultName: 'Perrito', roleLabel: 'Perrito', title: 'PuppyPoints ૮ • ﻌ - ა Seguimiento de premios' },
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
    codeExample: 'FAWN-1234',
    palette: 'fawn-moss',
    en: { defaultName: 'FawnFawn', roleLabel: 'Fawn', title: 'FawnPoints ૮ ․ ․ ྀིა Cute Rewards Tracker' },
    es: { defaultName: 'Cervatillo', roleLabel: 'Cervatillo', title: 'FawnPoints ૮ ․ ․ ྀིა Seguimiento de premios' },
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
    codeExample: 'CUB-1234',
    palette: 'cub-honey',
    en: { defaultName: 'Cubby', roleLabel: 'Cub', title: 'CubPoints ʕ•ᴥ•ʔ Cute Rewards Tracker' },
    es: { defaultName: 'Osito', roleLabel: 'Osito', title: 'CubPoints ʕ•ᴥ•ʔ Seguimiento de premios' },
    earsSvg: `
      <svg class="w-12 h-12 md:w-14 md:h-14 -rotate-6 animate-wiggle" viewBox="0 0 60 60" fill="none">
        <circle cx="30" cy="34" r="22" style="fill: var(--ear-outer)" stroke="#FFFFFF" stroke-width="3"/>
        <circle cx="30" cy="36" r="12" style="fill: var(--ear-inner)"/>
      </svg>
      <svg class="w-12 h-12 md:w-14 md:h-14 rotate-6 animate-wiggle" viewBox="0 0 60 60" fill="none">
        <circle cx="30" cy="34" r="22" style="fill: var(--ear-outer)" stroke="#FFFFFF" stroke-width="3"/>
        <circle cx="30" cy="36" r="12" style="fill: var(--ear-inner)"/>
      </svg>`
  },
  wolf: {
    key: 'wolf',
    brandPrefix: 'Wolf',
    brandName: 'WolfPoints',
    kaomoji: 'ฅ^•ﻌ•^ฅ',
    emoji: '🐺',
    treatEmoji: '🌲',
    codeExample: 'WOLF-1234',
    palette: 'wolf-forest',
    en: { defaultName: 'Wolfie', roleLabel: 'Wolf', title: 'WolfPoints ฅ^•ﻌ•^ฅ Rewards Tracker' },
    es: { defaultName: 'Lobito', roleLabel: 'Lobito', title: 'WolfPoints ฅ^•ﻌ•^ฅ Seguimiento de premios' },
    earsSvg: `
      <svg class="w-12 h-14 md:w-14 md:h-16 -rotate-6 animate-wiggle" viewBox="0 0 60 80" fill="none">
        <path d="M12 74L22 12C24 6 30 6 33 12L50 74Z" style="fill: var(--ear-outer)" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/>
        <path d="M20 66L26 24L41 66Z" style="fill: var(--ear-inner)"/>
      </svg>
      <svg class="w-12 h-14 md:w-14 md:h-16 rotate-6 animate-wiggle" viewBox="0 0 60 80" fill="none">
        <path d="M10 74L27 12C30 6 36 6 38 12L48 74Z" style="fill: var(--ear-outer)" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/>
        <path d="M19 66L34 24L40 66Z" style="fill: var(--ear-inner)"/>
      </svg>`
  }
};

const ANIMAL_ORDER = ['bunny', 'puppy', 'fawn', 'cub', 'wolf'];
const BASE_PALETTES = ['blush', 'neutral', 'softboy'];
const ANIMAL_SIGNATURE_PALETTES = Object.fromEntries(
  Object.values(ANIMAL_THEMES).map(a => [a.key, a.palette])
);
const ALL_PALETTES = [...BASE_PALETTES, ...Object.values(ANIMAL_SIGNATURE_PALETTES)];

// Diccionario i18n optimizado por claves semánticas
const I18N = {
  en: {
    language: 'Language',
    theme: 'Theme',
    colorTheme: 'Color Theme',
    welcomeSubtitle: 'Tasks & rewards for dynamics',
    joinExistingSpace: 'Join Existing Space ഒ·˚',
    partnerBadge: 'Partner',
    joinBtn: 'Join',
    newBadge: 'New',
    ownerTitleLabel: 'Owner Title',
    ownerPlaceholder: 'Owner',
    ownerPinSetupLabel: '4-Digit Owner PIN (protects tasks & points)',
    createSpaceBtn: 'Create Space & Get Room Code ☆',
    rewardsAndTasks: 'Rewards & Tasks',
    navHome: 'Home',
    navTasks: 'Tasks',
    navChat: 'Chat',
    navShop: 'Shop',
    navSettings: 'Settings',
    activeSpace: 'Active Space',
    copyBtn: 'Copy 📋',
    homeHint: 'Complete tasks & redeem treats ₊˚⊹ᰔ',
    addTaskBtn: '+ Add Task',
    seeAll: 'See all',
    latestActivity: 'Latest activity',
    recentBadge: 'recent',
    fullLedger: 'Full ledger',
    yourPartner: 'Your partner',
    underRevision: 'Under Revision',
    clearChat: 'Clear chat',
    chatPlaceholder: 'Write a cute message...',
    sendBtn: 'Send ❤︎',
    ledgerSubtitle: 'Every step, treat & reward logged',
    logEntryBtn: '+ Log Entry',
    clearHistoryBtn: 'Clear activity history',
    ownersShopTitle: "Owner's Shop ݁ ˖Ი𐑼⋆",
    addRewardBtn: '+ Add Reward',
    availableBalance: 'Available Balance',
    settingsTitle: 'Settings ⋆˙⟡',
    settingsSubtitle: 'Shared space, notifications, Owner Mode & theme',
    pushSoundAlerts: 'Push & Sound Alerts 🔔',
    enableAlertsBtn: 'Enable Alerts',
    notifyWhen: 'Notify this device when:',
    prefNewTasks: 'New tasks added',
    prefPoints: 'Rewards & penalties (+/- pts)',
    prefRedeems: 'Shop redeems',
    prefChat: 'New Chat messages',
    autoCompressed: 'Auto-compressed for fast cloud sync',
    uploadBtn: '📷 Upload',
    yourLocalTimeTitle: 'Your local time 🌍',
    yourLocalTimeDesc: 'Optional: let your partner see your current local time.',
    countryPlaceholder: 'Country (optional)',
    cityPlaceholder: 'City (optional)',
    saveTimeZoneBtn: 'Save time zone',
    sharedSpaceCode: 'Shared Space Code',
    shareInviteDesc: 'Share your invite link or Room Code so your partner connects to this exact space.',
    copyInviteBtn: '🔗 Copy Invite Link',
    leaveSpaceBtn: '🚪 Switch / Leave Space',
    ownerControlsTitle: 'Owner Controls & Names ♕',
    ownerOnlyBadge: 'Owner Only',
    ownerGreetingLabel: 'Owner Title (Greeting Name)',
    egOwner: 'e.g. Owner',
    ownerSubtitleLabel: 'Owner Subtitle',
    egCaretaker: 'e.g. Caretaker',
    ownerPinLabel: '4-Digit Owner PIN',
    saveSettingsBtn: 'Save Space Settings 🐾',
    dayNightMode: 'Day / Night Mode',
    switchDayNightBtn: 'Switch Day/Night',
    resetSpaceTitle: 'Reset Space Data',
    resetSpaceDesc: 'Reset points to 0 & restore defaults',
    resetBtn: 'Reset',
    earnPointsBtn: '+ Earn Points',
    deductPointsBtn: '- Deduct Points',
    amountLabel: 'Amount',
    noteReasonLabel: 'Note / Reason',
    egReason: 'e.g. Finished chores, Extra cute today!',
    confirmPointsBtn: 'Confirm Points ⋆˙⟡',
    newShopRewardTitle: 'New Shop Reward ˚. ᵎᵎ',
    iconLabel: 'Icon',
    rewardTitleLabel: 'Reward Title',
    egReward: 'e.g. Strawberry Matcha',
    addToShopBtn: 'Add to the Shop',
    taskDescLabel: 'Task Description',
    egTask: 'e.g. Lunch or Paint a bit',
    rewardPtsLabel: 'Reward (+ pts)',
    penaltyPtsLabel: 'Penalty if Rejected (pts)',
    scheduledTimeLabel: 'Scheduled Time (Optional) ⏰',
    clearTimeBtn: 'Clear time',
    requireProofLabel: 'Require Proof? 📷',
    whatProofLabel: 'What proof is needed?',
    egProof: 'e.g. Photo / Screenshot or 5 sec video',
    repeatableLabel: 'Daily / Repeatable Habit 🔄',
    repeatableDesc: 'Easily reset task after approval',
    attachProofTitle: 'Attach Proof 📷✨',
    selectMediaLabel: 'Select Photo or Short Video (max ~5 sec)',
    tapChooseMedia: 'Tap to choose photo or short video',
    mediaHint: 'Images auto-compress • Keep videos short (3–5s)',
    optionalNoteLabel: 'Optional Note for Owner',
    sendReviewBtn: 'Send for Owner Review ⏳',
    reviewSubmissionTitle: 'Review Task Submission ♕',
    noAttachmentNotice: '✨ No attachment required for this task',
    tapZoomHint: 'Tap photo to view full screen',
    acceptRewardLabel: 'Accept Reward (+ pts)',
    rejectPenaltyLabel: 'Reject Penalty (- pts)',
    rejectBtn: '✕ Reject',
    acceptAwardBtn: '✓ Accept & Award',
    unlockOwnerTitle: 'Unlock Owner Mode 🔐',
    enterOwnerBtn: 'Enter Owner Mode ♕',
    notificationsTitle: 'Notifications 🔔',
    clearBtn: 'Clear',
    resetModalDesc: 'This will set the balance back to 0 and restore default tasks & rewards for this space.',
    cancelBtn: 'Cancel',
    yesResetBtn: 'Yes, Reset',
    confirmBtn: 'Confirm ✨',
    subTabRewards: 'Rewards',
    subTabPunishments: 'Punishments',
    palettes: {
      blush: ['Pastel Pink (Day)', 'Pastel Pink (Night)'],
      neutral: ['Sage Green (Day)', 'Sage Green (Night)'],
      softboy: ['Sky Slate (Day)', 'Sky Slate (Night)'],
      'bunny-cotton': ['Bunny Cotton (Day)', 'Bunny Cotton (Night)'],
      'puppy-caramel': ['Puppy Caramel (Day)', 'Puppy Caramel (Night)'],
      'fawn-moss': ['Fawn Moss (Day)', 'Fawn Moss (Night)'],
      'cub-honey': ['Cub Honey (Day)', 'Cub Honey (Night)'],
      'wolf-forest': ['Wolf Forest (Day)', 'Wolf Forest (Night)'],
    }    
  },
  es: {
    language: 'Idioma',
    theme: 'Tema',
    colorTheme: 'Tema de colores',
    welcomeSubtitle: 'Tareas y recompensas para dinámicas',
    joinExistingSpace: 'Unirse a un espacio existente ഒ·˚',
    partnerBadge: 'Pareja',
    joinBtn: 'Unirse',
    newBadge: 'Nuevo',
    ownerTitleLabel: 'Nombre del Dueño',
    ownerPlaceholder: 'Dueño',
    ownerPinSetupLabel: 'PIN de 4 dígitos del Dueño (protege tareas y puntos)',
    createSpaceBtn: 'Crear espacio y obtener código ☆',
    rewardsAndTasks: 'Recompensas y tareas',
    navHome: 'Inicio',
    navTasks: 'Tareas',
    navChat: 'Chat',
    navShop: 'Tienda',
    navSettings: 'Configuración',
    activeSpace: 'Espacio activo',
    copyBtn: 'Copiar 📋',
    homeHint: 'Completá tareas y canjeá premios ₊˚⊹ᰔ',
    addTaskBtn: '+ Agregar tarea',
    seeAll: 'Ver todo',
    latestActivity: 'Actividad reciente',
    recentBadge: 'reciente',
    fullLedger: 'Historial completo',
    yourPartner: 'Tu pareja',
    underRevision: 'En revisión',
    clearChat: 'Borrar chat',
    chatPlaceholder: 'Escribí un mensaje...',
    sendBtn: 'Enviar ❤︎',
    ledgerSubtitle: 'Cada paso, premio y recompensa registrado',
    logEntryBtn: '+ Registrar movimiento',
    clearHistoryBtn: 'Borrar historial de actividad',
    ownersShopTitle: 'Tienda del Dueño ݁ ˖Ი𐑼⋆',
    addRewardBtn: '+ Agregar recompensa',
    availableBalance: 'Saldo disponible',
    settingsTitle: 'Configuración ⋆˙⟡',
    settingsSubtitle: 'Espacio compartido, notificaciones, Modo Dueño y tema',
    pushSoundAlerts: 'Avisos push y sonido 🔔',
    enableAlertsBtn: 'Activar avisos',
    notifyWhen: 'Avisarme en este dispositivo cuando:',
    prefNewTasks: 'Se agreguen tareas',
    prefPoints: 'Recompensas y penalizaciones (+/- puntos)',
    prefRedeems: 'Canjes de la tienda',
    prefChat: 'Nuevos mensajes del chat',
    autoCompressed: 'Se comprime automáticamente para sincronizar rápido',
    uploadBtn: '📷 Subir',
    yourLocalTimeTitle: 'Tu hora local 🌍',
    yourLocalTimeDesc: 'Opcional: permite que tu pareja vea tu hora local.',
    countryPlaceholder: 'País (opcional)',
    cityPlaceholder: 'Ciudad (opcional)',
    saveTimeZoneBtn: 'Guardar zona horaria',
    sharedSpaceCode: 'Código del espacio compartido',
    shareInviteDesc: 'Compartí tu enlace de invitación o código para que tu pareja se conecte a este espacio.',
    copyInviteBtn: '🔗 Copiar enlace de invitación',
    leaveSpaceBtn: '🚪 Cambiar / salir del espacio',
    ownerControlsTitle: 'Controles y nombres del Dueño ♕',
    ownerOnlyBadge: 'Solo Dueño',
    ownerGreetingLabel: 'Nombre del Dueño (saludo)',
    egOwner: 'ej. Dueño',
    ownerSubtitleLabel: 'Subtítulo del Dueño',
    egCaretaker: 'ej. Cuidador',
    ownerPinLabel: 'PIN de 4 dígitos del Dueño',
    saveSettingsBtn: 'Guardar configuración 🐾',
    dayNightMode: 'Modo Día / Noche',
    switchDayNightBtn: 'Cambiar Día/Noche',
    resetSpaceTitle: 'Restablecer datos del espacio',
    resetSpaceDesc: 'Restablecer puntos a 0 y restaurar valores iniciales',
    resetBtn: 'Restablecer',
    earnPointsBtn: '+ Sumar puntos',
    deductPointsBtn: '- Descontar puntos',
    amountLabel: 'Cantidad',
    noteReasonLabel: 'Nota / motivo',
    egReason: 'ej. Hizo las tareas, ¡se portó muy bien!',
    confirmPointsBtn: 'Confirmar puntos ⋆˙⟡',
    newShopRewardTitle: 'Nueva recompensa de tienda ˚. ᵎᵎ',
    iconLabel: 'Ícono',
    rewardTitleLabel: 'Nombre de la recompensa',
    egReward: 'ej. Postre favorito',
    addToShopBtn: 'Agregar a la tienda',
    taskDescLabel: 'Descripción de la tarea',
    egTask: 'ej. Almorzar o dibujar un rato',
    rewardPtsLabel: 'Recompensa (+ puntos)',
    penaltyPtsLabel: 'Penalización si se rechaza (puntos)',
    scheduledTimeLabel: 'Hora programada (opcional) ⏰',
    clearTimeBtn: 'Borrar hora',
    requireProofLabel: '¿Requiere prueba? 📷',
    whatProofLabel: '¿Qué prueba se necesita?',
    egProof: 'ej. Foto / captura o video de 5 s',
    repeatableLabel: 'Hábito diario / repetible 🔄',
    repeatableDesc: 'La tarea se reinicia fácilmente tras aprobarla',
    attachProofTitle: 'Adjuntar prueba 📷✨',
    selectMediaLabel: 'Elegí una foto o video corto (máx. ~5 s)',
    tapChooseMedia: 'Tocá para elegir foto o video corto',
    mediaHint: 'Las imágenes se comprimen • Videos cortos (3–5 s)',
    optionalNoteLabel: 'Nota opcional para el Dueño',
    sendReviewBtn: 'Enviar para revisión del Dueño ⏳',
    reviewSubmissionTitle: 'Revisar entrega de tarea ♕',
    noAttachmentNotice: '✨ Esta tarea no requiere adjunto',
    tapZoomHint: 'Tocá la foto para verla en pantalla completa',
    acceptRewardLabel: 'Aceptar recompensa (+ puntos)',
    rejectPenaltyLabel: 'Penalización por rechazo (- puntos)',
    rejectBtn: '✕ Rechazar',
    acceptAwardBtn: '✓ Aceptar y premiar',
    unlockOwnerTitle: 'Desbloquear Modo Dueño 🔐',
    enterOwnerBtn: 'Entrar al Modo Dueño ♕',
    notificationsTitle: 'Notificaciones 🔔',
    clearBtn: 'Borrar',
    resetModalDesc: 'Esto restablecerá el saldo a 0 y restaurará las tareas y recompensas iniciales.',
    cancelBtn: 'Cancelar',
    yesResetBtn: 'Sí, restablecer',
    confirmBtn: 'Confirmar ✨',
    subTabRewards: 'Premios',
    subTabPunishments: 'Castigos',
    palettes: {
      blush: ['Rosa Pastel (Día)', 'Rosa Pastel (Noche)'],
      neutral: ['Verde Salvia (Día)', 'Verde Salvia (Noche)'],
      softboy: ['Celeste Pizarra (Día)', 'Celeste Pizarra (Noche)'],
      'bunny-cotton': ['Conejito Algodón (Día)', 'Conejito Algodón (Noche)'],
      'puppy-caramel': ['Perrito Caramelo (Día)', 'Perrito Caramelo (Noche)'],
      'fawn-moss': ['Cervatillo Musgo (Día)', 'Cervatillo Musgo (Noche)'],
      'cub-honey': ['Osito Miel (Día)', 'Osito Miel (Noche)'],
      'wolf-forest': ['Lobo Bosque (Día)', 'Lobo Bosque (Noche)']
    }
  }
};

const appId = typeof __app_id !== 'undefined' ? __app_id : 'bunnypoints-shared';
let firebaseConfig = null;
if (typeof __firebase_config !== 'undefined') {
  try { firebaseConfig = JSON.parse(__firebase_config); } catch (e) {}
} else if (STANDALONE_FIREBASE_CONFIG.projectId && !STANDALONE_FIREBASE_CONFIG.projectId.startsWith('YOUR_')) {
  firebaseConfig = STANDALONE_FIREBASE_CONFIG;
}

const EXAMPLE_TASKS = [
  { id: 101, emoji: '💧', title: 'Example: Drink 3 bottles of water', points: 15, penalty: 5, scheduledTime: '', requireProof: true, proofHint: 'Photo', repeatable: true, status: 'todo', proofDataUrl: '', proofMediaType: '', proofNote: '', submittedAt: '', isPlaceholder: true },
  { id: 102, emoji: '🛌', title: 'Example: Bedtime on time', points: 15, penalty: 5, scheduledTime: '22:00', requireProof: false, proofHint: '', repeatable: true, status: 'todo', proofDataUrl: '', proofMediaType: '', proofNote: '', submittedAt: '', isPlaceholder: true }
];

const EXAMPLE_REWARDS = [
  { id: 1, emoji: '🛌', title: 'Example: Head Pats & Cuddles', cost: 25, isPlaceholder: true },
  { id: 2, emoji: '🍰', title: 'Example: Sweet Treat', cost: 75, isPlaceholder: true }
];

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
  punishments: [],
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
let welcomeSyncMode = 'connecting';

// Helpers de localización limpia
function tx(key) {
  return (I18N[currentLanguage] && I18N[currentLanguage][key]) || I18N.en[key] || key;
}

function t(en, es) {
  return currentLanguage === 'es' ? es : en;
}

function translateStaticDom() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const val = tx(key);
    if (val) el.textContent = val;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    const val = tx(key);
    if (val) el.placeholder = val;
  });
}

function normalizeAnimalKey(raw) {
  const key = String(raw || '').trim().toLowerCase();
  return ANIMAL_THEMES[key] ? key : 'bunny';
}

function getAnimalConfig(animalKey = currentAnimal) {
  return ANIMAL_THEMES[normalizeAnimalKey(animalKey)] || ANIMAL_THEMES.bunny;
}

function getAnimalLocale(animalKey = currentAnimal) {
  const cfg = getAnimalConfig(animalKey);
  return cfg[currentLanguage] || cfg.en;
}

function getAnimalRoleLabel(animalKey = currentAnimal) {
  return getAnimalLocale(animalKey).roleLabel;
}

function getAnimalDefaultName(animalKey = currentAnimal) {
  return getAnimalLocale(animalKey).defaultName;
}

function getAllowedPalettesForAnimal(animalKey = currentAnimal) {
  return [...BASE_PALETTES, ANIMAL_SIGNATURE_PALETTES[normalizeAnimalKey(animalKey)]];
}

function isPaletteAllowedForAnimal(palette, animalKey = currentAnimal) {
  return getAllowedPalettesForAnimal(animalKey).includes(palette);
}

function getPaletteLabel(palette, isDark = false) {
  const dict = (I18N[currentLanguage] && I18N[currentLanguage].palettes) || I18N.en.palettes;
  const pair = dict[palette];
  if (Array.isArray(pair)) return isDark ? pair[1] : pair[0];
  return isDark ? 'Night Mode' : 'Day Mode';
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
  const knownDefaults = Object.values(ANIMAL_THEMES).flatMap(a => [a.en.defaultName.toLowerCase(), a.es.defaultName.toLowerCase()]);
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

function getRoomDocRef(roomCode) {
  return doc(db, 'artifacts', appId, 'public', 'data', 'bunnySpaces', roomCode);
}

function normalizeRoomCode(raw) {
  return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

// Normaliza el código para el Worker de Push en caso de que el Worker siga esperando el prefijo legacy BUNNY-XXXX
function toWorkerRoomCode(roomCode) {
  const clean = normalizeRoomCode(roomCode);
  const parts = clean.split('-');
  if (parts.length === 2 && parts[1]) {
    return `BUNNY-${parts[1]}`;
  }
  return clean;
}

function generateRandomRoomCode() {
  const cfg = getAnimalConfig(currentAnimal);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${cfg.brandPrefix.toUpperCase()}-${suffix}`;
}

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
  try { localStorage.setItem(`bunnyPoints_role_${roomCode}`, ownerFlag ? 'owner' : 'bunny'); } catch (e) {}
}

function getSavedRoleForRoom(roomCode) {
  if (!roomCode) return null;
  try { return localStorage.getItem(`bunnyPoints_role_${roomCode}`); } catch (e) { return null; }
}

function clearSavedRoleForRoom(roomCode) {
  if (!roomCode) return;
  try { localStorage.removeItem(`bunnyPoints_role_${roomCode}`); } catch (e) {}
}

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
    ownerPushPrefs: { ...DEFAULT_ROOM_DATA.ownerPushPrefs, ...(parsed.ownerPushPrefs || {}) },
    punishments: Array.isArray(parsed.punishments) ? parsed.punishments : [],
  };
}

// =========================================================================
// RULETA DE SELECCIÓN DE ANIMAL (ESTABLE SIN SALTO VERTICAL)
// =========================================================================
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
  if (windowEl) windowEl.style.width = '';
}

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

  const targetChild = stripEl.children[targetIdx];
  const targetOffsetY = targetChild ? targetChild.offsetTop : 0;

  if (badgeEl) badgeEl.textContent = `${targetCfg.emoji} ⇅`;
  if (kaomojiEl) kaomojiEl.textContent = targetCfg.kaomoji;

  const measureSpan = document.createElement('span');
  measureSpan.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-weight:700;font-size:inherit;';
  measureSpan.textContent = targetCfg.brandPrefix;
  windowEl.appendChild(measureSpan);
  const targetWidth = Math.ceil(measureSpan.getBoundingClientRect().width) + 4;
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
  }, 600);
}

function handleAnimalWheelPointerDown(event) {
  if (isWheelSpinning) return;
  const stripEl = document.getElementById('welcomeAnimalSlotStrip');
  const windowEl = document.getElementById('welcomeAnimalSlotWindow');
  if (!stripEl || !windowEl) return;

  animalWheelStartY = event.clientY;
  animalWheelMoved = false;

  const total = ANIMAL_ORDER.length;
  const startIndex = ANIMAL_ORDER.indexOf(currentAnimal);
  const liveList = [];
  for (let offset = -total * 2; offset <= total * 2; offset++) {
    const idx = (startIndex + offset + total * 8) % total;
    liveList.push(ANIMAL_ORDER[idx]);
  }

  stripEl.style.transition = 'none';
  stripEl.innerHTML = liveList
    .map(key => `<span class="animal-slot-item">${escapeHtml(getAnimalConfig(key).brandPrefix)}</span>`)
    .join('');

  const centerChild = stripEl.children[total * 2];
  const baseOffset = centerChild ? centerChild.offsetTop : 0;
  stripEl.dataset.baseOffset = String(baseOffset);
  stripEl.style.transform = `translate3d(0, -${baseOffset}px, 0)`;

  try { event.currentTarget.setPointerCapture(event.pointerId); } catch (e) {}
}

function handleAnimalWheelPointerMove(event) {
  if (animalWheelStartY === null || isWheelSpinning) return;
  const stripEl = document.getElementById('welcomeAnimalSlotStrip');
  if (!stripEl) return;

  const deltaY = event.clientY - animalWheelStartY;
  if (Math.abs(deltaY) > 8) animalWheelMoved = true;

  const baseOffset = Number(stripEl.dataset.baseOffset || 0);
  const liveOffset = baseOffset - deltaY;
  stripEl.style.transition = 'none';
  stripEl.style.transform = `translate3d(0, -${liveOffset}px, 0)`;
}

function handleAnimalWheelPointerUp(event) {
  if (animalWheelStartY === null) return;
  const deltaY = event.clientY - animalWheelStartY;
  animalWheelStartY = null;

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

  resetAnimalSlotReel(currentAnimal);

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
  const loc = getAnimalLocale(normalized);

  document.getElementById('confirmAnimalEmoji').textContent = cfg.emoji;
  document.getElementById('confirmAnimalTitle').textContent = t(
    `Switch to ${cfg.brandName}?`,
    `¿Cambiar a ${cfg.brandName}?`
  );
  document.getElementById('confirmAnimalDesc').textContent = t(
    `This will update the title, room code example (${cfg.codeExample}), ${loc.roleLabel} labels, and switch to ${cfg.brandName}'s signature theme.`,
    `Esto actualizará el título, el ejemplo de código (${cfg.codeExample}), las etiquetas de ${loc.roleLabel} y activará el tema propio de ${cfg.brandName}.`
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
  const previousDefaultNames = Object.values(ANIMAL_THEMES).flatMap(a => [
    a.en.defaultName.toLowerCase(),
    a.es.defaultName.toLowerCase()
  ]);
  if (!state.userName || previousDefaultNames.includes(String(state.userName).trim().toLowerCase())) {
    state.userName = getAnimalDefaultName(currentAnimal);
  }
  state.animalType = currentAnimal;

  closeModal('confirmAnimalModal');
  applyAnimalBranding();
  applyEffectiveTheme();

  if (activeRoomCode) {
    await saveState();
    await syncPushSubscriptionSilently();
  } else {
    renderAll();
  }
  showToast(t(`Switched to ${cfg.brandName} ${cfg.emoji}`, `Cambiado a ${cfg.brandName} ${cfg.emoji}`));
}

function applyAnimalBranding() {
  const cfg = getAnimalConfig(currentAnimal);
  const loc = getAnimalLocale(currentAnimal);
  const roleLabel = loc.roleLabel;
  const roleLabelLower = roleLabel.toLowerCase();

  document.title = loc.title;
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

  const welcomeNameLabel = document.getElementById('welcomeAnimalNameLabel');
  if (welcomeNameLabel) welcomeNameLabel.textContent = t(`${loc.roleLabel} Name`, `Nombre de ${roleLabel}`);

  const settingsNameLabel = document.getElementById('settingsAnimalNameLabel');
  if (settingsNameLabel) settingsNameLabel.textContent = t(`${loc.roleLabel} Name`, `Nombre de ${roleLabel}`);

  const joinInput = document.getElementById('welcomeJoinCodeInput');
  if (joinInput) joinInput.placeholder = cfg.codeExample;

  const nameInput = document.getElementById('welcomeBunnyNameInput');
  if (nameInput) nameInput.placeholder = loc.defaultName;

  const settingsNameInput = document.getElementById('settingsUserNameInput');
  if (settingsNameInput) settingsNameInput.placeholder = t(`e.g. ${loc.defaultName}`, `ej. ${loc.defaultName}`);

  const newTaskBtn = document.getElementById('submitNewTaskBtn');
  if (newTaskBtn) newTaskBtn.textContent = t(`Add Task for ${loc.roleLabel} .✦ ݁˖`, `Agregar tarea para ${roleLabelLower} .✦ ݁˖`);

  const scheduledDesc = document.getElementById('scheduledTimeDesc');
  if (scheduledDesc) scheduledDesc.textContent = t(`Notifies ${roleLabelLower} at that clock time in their local time zone`, `Le avisa a ${roleLabelLower} a esa hora local`);

  const proofDesc = document.getElementById('requireProofDesc');
  if (proofDesc) proofDesc.textContent = t(`${loc.roleLabel} must attach photo or short video`, `${roleLabel} debe adjuntar una foto o video corto`);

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

  renderAnimalWheelPopover();
  renderPaletteOptions();
}

// =========================================================================
// NOTIFICACIONES Y PUSH EN TODOS LOS MODOS (BUNNY, PUPPY, FAWN, CUB, WOLF)
// =========================================================================
function updateNotifPermissionLabel() {
  const statusEl = document.getElementById('notifPermissionStatusText');
  if (!statusEl) return;
  if (!('Notification' in window)) {
    statusEl.textContent = t('Alerts ready in-app', 'Alertas listas dentro de la app');
    return;
  }
  if (Notification.permission === 'granted') {
    statusEl.textContent = t('System alerts enabled 🔔', 'Alertas del sistema activadas 🔔');
  } else if (Notification.permission === 'denied') {
    statusEl.textContent = t('Blocked in browser settings ⚠️', 'Bloqueadas en el navegador ⚠️');
  } else {
    statusEl.textContent = t('Tap Enable Alerts for push & sound', 'Tocá Activar avisos para push y sonido');
  }
}

function getCurrentPushRole() {
  return isOwnerMode ? 'owner' : 'bunny';
}

function getReadNotifKey() {
  return `bunnyPoints_readNotifs_${activeRoomCode || 'default'}_${getCurrentPushRole()}`;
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
  const role = getCurrentPushRole();
  const currentAlerts = (state.notifications || []).filter(n => n.target === role);
  const readSet = getReadNotifIds();
  currentAlerts.forEach(a => readSet.add(a.id));
  try { localStorage.setItem(getReadNotifKey(), JSON.stringify([...readSet])); } catch (e) {}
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
  try { localStorage.setItem(getDismissedSchedKey(), JSON.stringify([...set])); } catch (e) {}
}

function normalizePushTargetRole(role) {
  const r = String(role || '').toLowerCase();
  return r === 'owner' ? 'owner' : 'bunny';
}

function pushSharedNotification(target, icon, title, body, eventKey = null) {
  const normalizedTarget = normalizePushTargetRole(target);
  if (!Array.isArray(state.notifications)) state.notifications = [];
  if (eventKey && state.notifications.some(n => n.eventKey === eventKey)) return false;

  state.notifications.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    target: normalizedTarget,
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
  const normalized = normalizePushTargetRole(role || getCurrentPushRole());
  return normalized === 'owner' ? 'ownerPushPrefs' : 'bunnyPushPrefs';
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
  const nextEnabled = !current.enabled;
  state[roleKey] = { ...current, enabled: nextEnabled };
  renderPushNotificationSettings();
  await saveState();

  if (nextEnabled) {
    await syncPushSubscriptionSilently();
  }

  showToast(nextEnabled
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

  const sendRequest = async (bodyPayload) => {
    const response = await fetch(pushEndpointUrl(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(bodyPayload)
    });
    const result = await response.json().catch(() => ({}));
    return { response, result };
  };

  let { response, result } = await sendRequest(payload);

  // Compatibilidad automática si el Worker solo acepta prefijo BUNNY-XXXX
  if (!response.ok && result.error && /invalid .*room code/i.test(result.error) && payload.roomCode) {
    const compatRoomCode = toWorkerRoomCode(payload.roomCode);
    if (compatRoomCode !== payload.roomCode) {
      ({ response, result } = await sendRequest({
        ...payload,
        roomCode: compatRoomCode,
        originalRoomCode: payload.roomCode
      }));
    }
  }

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
  const activeRole = getCurrentPushRole();
  await callPushWorker('/subscribe', {
    roomCode: activeRoomCode,
    role: activeRole,
    animalType: currentAnimal,
    appId,
    subscription: subscription.toJSON()
  });
  return subscription;
}

// Re-sincroniza silenciosamente la suscripción push cuando cambia el rol o el animal
async function syncPushSubscriptionSilently() {
  try {
    if (!activeRoomCode || !currentUser || !isPushConfigured()) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    await subscribeCurrentDeviceToPush();
  } catch (e) {
    console.warn('Re-sync silencioso de push:', e);
  }
}

async function dispatchRolePushNotification(targetRole, category, subject, messageBody) {
  const normalizedTarget = normalizePushTargetRole(targetRole);
  const prefs = state[getRolePushPrefsKey(normalizedTarget)];
  const preferenceKey = category === 'scheduled' ? 'tasks' : category;
  if (!prefs || !prefs.enabled || (preferenceKey && prefs[preferenceKey] === false)) return false;
  if (!activeRoomCode || !currentUser || !isPushConfigured()) return false;

  try {
    await callPushWorker('/notify', {
      roomCode: activeRoomCode,
      targetRole: normalizedTarget,
      senderRole: getCurrentPushRole(),
      animalType: currentAnimal,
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
  try { new Notification(title, options); } catch (e) {}
}

function detectAndAlertNewIncomingNotifications() {
  const roleTarget = getCurrentPushRole();
  const matching = (state.notifications || []).filter(n => normalizePushTargetRole(n.target) === roleTarget);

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
  const cfg = getAnimalConfig(currentAnimal);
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

    const roleKey = getRolePushPrefsKey();
    if (!state[roleKey]?.enabled) {
      state[roleKey] = { ...(state[roleKey] || {}), enabled: true };
      renderPushNotificationSettings();
      await saveState();
    }

    await subscribeCurrentDeviceToPush();
    await triggerDeviceNotification(
      t(`${cfg.brandName} Push Ready ${cfg.emoji}`, `Alertas push de ${cfg.brandName} listas ${cfg.emoji}`),
      t(`This device is subscribed to ${cfg.brandName} push alerts.`, `Este dispositivo está suscrito a las alertas push de ${cfg.brandName}.`)
    );
    showToast(t('This device is subscribed to push alerts! 🔔✨', '¡Este dispositivo quedó suscrito a las alertas push! 🔔✨'));
  } catch (err) {
    console.warn('Fallo al activar push:', err);
    showToast(err.message || t('Could not enable push alerts ⚠️', 'No se pudieron activar las alertas push ⚠️'));
  }
}

function openAlertsModal() {
  markCurrentRoleAlertsRead();
  renderAlertsModalList();
  renderAll();
  document.getElementById('alertsModal').classList.remove('hidden');
}

function renderAlertsModalList() {
  const roleTarget = getCurrentPushRole();
  const roleLabel = getAnimalRoleLabel(currentAnimal);
  document.getElementById('alertsRoleSubtitle').textContent = isOwnerMode
    ? t(`Showing notifications for ${getDisplayPartnerName()} (Owner)`, `Mostrando notificaciones de ${getDisplayPartnerName()} (Dueño)`)
    : t(`Showing notifications for ${getDisplayUserName()} (${roleLabel})`, `Mostrando notificaciones de ${getDisplayUserName()} (${roleLabel})`);

  const list = (state.notifications || []).filter(n => normalizePushTargetRole(n.target) === roleTarget);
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
      <div class="w-8 h-8 rounded-full bg-white/80 text-[#2E3331] flex items-center justify-center text-base shrink-0">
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
  const roleTarget = getCurrentPushRole();
  const toClear = (state.notifications || []).filter(n => normalizePushTargetRole(n.target) === roleTarget);
  const schedKeys = toClear.map(n => n.eventKey).filter(Boolean);
  markSchedKeysDismissed(schedKeys);

  state.notifications = (state.notifications || []).filter(n => normalizePushTargetRole(n.target) !== roleTarget);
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
    if (task.isPlaceholder || !task.scheduledTime) continue;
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

  if (addedAny) await saveState();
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
      note: t('Daily incomplete tasks penalty', 'Penalización diaria por tareas incompletas'),
      time: formatNow()
    });
    pushSharedNotification(
      'bunny',
      getAnimalConfig(currentAnimal).treatEmoji,
      t(`Daily penalty: -5 ${brandName}`, `Penalización diaria: -5 ${brandName}`),
      t('Some tasks were not completed yesterday.', 'Quedaron tareas sin completar ayer.')
    );
  }

  await saveState();
}

function startScheduleTicker() {
  if (scheduleTickerInterval) clearInterval(scheduleTickerInterval);
  checkScheduledTaskTimes();
  applyDailyTaskPenalty();
  scheduleTickerInterval = setInterval(() => {
    checkScheduledTaskTimes();
    applyDailyTaskPenalty();
  }, 25000);
}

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

function setLanguage(language) {
  currentLanguage = language === 'es' ? 'es' : 'en';
  try { localStorage.setItem('bunnyPoints_language', currentLanguage); } catch (e) {}
  const welcome = document.getElementById('welcomeLanguageSelect');
  const settings = document.getElementById('settingsLanguageSelect');
  if (welcome) welcome.value = currentLanguage;
  if (settings) settings.value = currentLanguage;
  document.documentElement.lang = currentLanguage;
  translateStaticDom();
  applyAnimalBranding();
  applyEffectiveTheme();
  refreshWelcomeSyncStatusLabel();
  if (activeRoomCode) renderAll();
}

function showWelcomeOverlay() {
  setLanguage(currentLanguage);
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
  const bunnyName = document.getElementById('welcomeBunnyNameInput').value.trim() || getAnimalDefaultName(currentAnimal);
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
  syncPushSubscriptionSilently();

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
        syncPushSubscriptionSilently();
      }
    } catch (e) {}

    unsubscribeSnapshot = onSnapshot(roomRef, (snapshot) => {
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
    });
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
      try { await setDoc(getRoomDocRef(activeRoomCode), { ...state }); } catch (e) {}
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
    syncPushSubscriptionSilently();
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
    syncPushSubscriptionSilently();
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
  if (label) label.textContent = getPaletteLabel(currentPalette, isDark);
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

let activeShopSubTab = 'rewards';

function switchShopSubTab(tab = 'rewards') {
  if (tab === 'punishments' && !isOwnerMode) {
    tab = 'rewards';
  }

  activeShopSubTab = tab;

  const rewardsTab = document.getElementById('subTabRewards');
  const punishmentsTab = document.getElementById('subTabPunishments');
  const rewardsPanel = document.getElementById('shopPanelRewards');
  const punishmentsPanel = document.getElementById('shopPanelPunishments');
  const addRewardBtn = document.getElementById('shopAddRewardBtn');

  const isRewards = tab === 'rewards';

  if (rewardsPanel) rewardsPanel.classList.toggle('hidden', !isRewards);
  if (punishmentsPanel) punishmentsPanel.classList.toggle('hidden', isRewards);

  if (addRewardBtn) {
    addRewardBtn.classList.toggle('hidden', !(isOwnerMode && isRewards));
  }

  if (rewardsTab) {
    rewardsTab.classList.toggle('opacity-70', !isRewards);
    rewardsTab.classList.toggle('themed-accent-btn', isRewards);
  }

  if (punishmentsTab) {
    punishmentsTab.classList.toggle('opacity-70', isRewards);
    punishmentsTab.classList.toggle('themed-accent-btn', !isRewards);
  }
}

function syncShopSubTabsForRole() {
  const punishmentsTab = document.getElementById('subTabPunishments');
  if (punishmentsTab) {
    punishmentsTab.classList.toggle('hidden', !isOwnerMode);
  }

  if (!isOwnerMode && activeShopSubTab === 'punishments') {
    switchShopSubTab('rewards');
  } else {
    switchShopSubTab(activeShopSubTab);
  }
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

let punishmentSendMode = 'single'; // 'single' | 'pick_two'
let selectedPunishmentIds = [];

function setPunishmentSendMode(mode) {
  punishmentSendMode = mode === 'pick_two' ? 'pick_two' : 'single';
  const maxSel = punishmentSendMode === 'pick_two' ? 2 : 1;
  if (selectedPunishmentIds.length > maxSel) {
    selectedPunishmentIds = selectedPunishmentIds.slice(0, maxSel);
  }
  renderPunishmentsPanel();
}

function togglePunishmentSelection(punishmentId) {
  if (!isOwnerMode) return;
  const maxSel = punishmentSendMode === 'pick_two' ? 2 : 1;
  const idx = selectedPunishmentIds.indexOf(punishmentId);

  if (idx !== -1) {
    selectedPunishmentIds.splice(idx, 1);
  } else {
    if (maxSel === 1) {
      selectedPunishmentIds = [punishmentId];
    } else {
      if (selectedPunishmentIds.length >= 2) {
        selectedPunishmentIds.shift();
      }
      selectedPunishmentIds.push(punishmentId);
    }
  }
  renderPunishmentsPanel();
}

async function submitNewPunishment() {
  if (!isOwnerMode) {
    showToast(t('Unlock Owner Mode first ♕', 'Desbloqueá primero el Modo Dueño ♕'));
    return;
  }
  const emojiEl = document.getElementById('punishmentEmojiInput');
  const titleEl = document.getElementById('punishmentTitleInput');
  const emoji = (emojiEl?.value || '🥀').trim() || '🥀';
  const title = (titleEl?.value || '').trim();

  if (!title) {
    showToast(t('Enter a punishment first!', '¡Escribí primero un castigo!'));
    return;
  }

  if (!Array.isArray(state.punishments)) state.punishments = [];
  const created = {
    id: Date.now() + Math.floor(Math.random() * 100),
    emoji,
    title
  };
  state.punishments.push(created);

  const maxSel = punishmentSendMode === 'pick_two' ? 2 : 1;
  if (selectedPunishmentIds.length < maxSel) {
    selectedPunishmentIds.push(created.id);
  }

  if (titleEl) titleEl.value = '';
  await saveState();
  showToast(t('Punishment added!', '¡Castigo agregado!'));
}

async function deletePunishment(punishmentId) {
  if (!isOwnerMode) return;
  state.punishments = (state.punishments || []).filter(p => p.id !== punishmentId);
  selectedPunishmentIds = selectedPunishmentIds.filter(id => id !== punishmentId);
  await saveState();
  showToast(t('Punishment removed', 'Castigo eliminado'));
}

async function sendPunishmentToChat() {
  if (!isOwnerMode) return;
  const list = state.punishments || [];
  const chosen = list.filter(p => selectedPunishmentIds.includes(p.id));
  const needed = punishmentSendMode === 'pick_two' ? 2 : 1;

  if (chosen.length < needed) {
    showToast(
      needed === 2
        ? t('Select 2 punishments so your partner can choose 1 of 2.', 'Seleccioná 2 castigos para que elijan 1 de los 2.')
        : t('Select 1 punishment to send.', 'Seleccioná 1 castigo para enviar.')
    );
    return;
  }

  const senderName = getDisplayPartnerName();
  const msgId = Date.now();
  const isChoice = punishmentSendMode === 'pick_two';

  const cardMsg = {
    id: msgId,
    sender: 'owner',
    senderName,
    type: isChoice ? 'punishment_choice' : 'punishment_single',
    options: chosen.slice(0, needed).map(p => ({ id: p.id, emoji: p.emoji, title: p.title })),
    chosenOptionId: null,
    time: formatNow()
  };

  if (!Array.isArray(state.messages)) state.messages = [];
  state.messages.push(cardMsg);
  state.messages = state.messages.slice(-80);
  state.ownerReadChatId = msgId;

  const previewText = isChoice
    ? `${chosen[0].emoji} ${chosen[0].title} / ${chosen[1].emoji} ${chosen[1].title}`
    : `${chosen[0].emoji} ${chosen[0].title}`;

  pushSharedNotification(
    'bunny',
    '🥀',
    isChoice
      ? t(`2 punishments from ${senderName} — pick one!`, `2 castigos de ${senderName} — ¡elegí uno!`)
      : t(`Punishment from ${senderName}`, `Castigo de ${senderName}`),
    previewText
  );
  dispatchRolePushNotification(
    'bunny',
    'chat',
    isChoice ? t('Pick 1 of 2 punishments', 'Elegí 1 de 2 castigos') : t('New punishment', 'Nuevo castigo'),
    previewText
  );

  selectedPunishmentIds = [];
  await saveState();
  switchTab('chat');
  setTimeout(scrollChatToBottom, 60);
}

async function choosePunishmentOption(msgId, optionId) {
  if (isOwnerMode) return;
  const msgs = state.messages || [];
  const msg = msgs.find(m => Number(m.id) === Number(msgId));
  if (!msg || msg.type !== 'punishment_choice' || msg.chosenOptionId) return;

  const picked = (msg.options || []).find(opt => String(opt.id) === String(optionId));
  if (!picked) return;

  msg.chosenOptionId = picked.id;
  msg.chosenLabel = `${picked.emoji} ${picked.title}`;

  const petName = getDisplayUserName();
  pushSharedNotification(
    'owner',
    picked.emoji || '🥀',
    t(`${petName} picked a punishment`, `${petName} eligió un castigo`),
    `${picked.emoji} ${picked.title}`
  );
  dispatchRolePushNotification(
    'owner',
    'chat',
    t(`${petName} picked a punishment`, `${petName} eligió un castigo`),
    `${picked.emoji} ${picked.title}`
  );

  await saveState();
  setTimeout(scrollChatToBottom, 50);
}

function renderPunishmentsPanel() {
  const panel = document.getElementById('shopPanelPunishments');
  if (!panel) return;

  const list = state.punishments || [];
  const validIds = new Set(list.map(p => p.id));
  selectedPunishmentIds = selectedPunishmentIds.filter(id => validIds.has(id));

  const maxSel = punishmentSendMode === 'pick_two' ? 2 : 1;
  if (selectedPunishmentIds.length > maxSel) {
    selectedPunishmentIds = selectedPunishmentIds.slice(0, maxSel);
  }

  const titleEl = document.getElementById('punishmentsCreateTitle');
  const badgeEl = document.getElementById('punishmentsCountBadge');
  const titleInput = document.getElementById('punishmentTitleInput');
  const addBtn = document.getElementById('addPunishmentBtn');
  const modeLabel = document.getElementById('punishmentSendModeLabel');
  const singleBtn = document.getElementById('punishmentModeSingleBtn');
  const pickTwoBtn = document.getElementById('punishmentModePickTwoBtn');
  const hintEl = document.getElementById('punishmentSelectionHint');
  const listEl = document.getElementById('punishmentsManageList');
  const sendBtn = document.getElementById('sendPunishmentCardBtn');

  if (titleEl) titleEl.textContent = t('New Punishment', 'Nuevo castigo');
  if (badgeEl) badgeEl.textContent = `${list.length}`;
  if (titleInput) titleInput.placeholder = t('e.g. No sweet treats today', 'ej. Sin dulces hoy');
  if (addBtn) addBtn.textContent = t('+ Add', '+ Agregar');
  if (modeLabel) modeLabel.textContent = t('Send to Chat as Card', 'Enviar al chat como tarjeta');
  if (sendBtn) sendBtn.textContent = t('Send Punishment Card 💬', 'Enviar tarjeta de castigo 💬');

  const isPickTwo = punishmentSendMode === 'pick_two';
  if (singleBtn) {
    singleBtn.textContent = t('1 Choice', '1 castigo');
    singleBtn.className = `px-3 py-1 rounded-lg font-bold text-xs transition cursor-pointer ${!isPickTwo ? 'themed-accent-btn' : 'opacity-75'}`;
  }
  if (pickTwoBtn) {
    pickTwoBtn.textContent = t('Pick 1 of 2', 'Elegir 1 de 2');
    pickTwoBtn.className = `px-3 py-1 rounded-lg font-bold text-xs transition cursor-pointer ${isPickTwo ? 'themed-accent-btn' : 'opacity-75'}`;
  }

  if (hintEl) {
    hintEl.textContent = isPickTwo
      ? t(
          `Pick 2 punishments (${selectedPunishmentIds.length}/2 selected) so ${getDisplayUserName()} can choose one in chat.`,
          `Elegí 2 castigos (${selectedPunishmentIds.length}/2 seleccionados) para que ${getDisplayUserName()} elija uno en el chat.`
        )
      : t(
          `Pick 1 punishment (${selectedPunishmentIds.length}/1 selected) to send directly in chat.`,
          `Elegí 1 castigo (${selectedPunishmentIds.length}/1 seleccionado) para enviarlo directo al chat.`
        );
  }

  if (!listEl) return;
  if (list.length === 0) {
    listEl.innerHTML = `
      <div class="surface-soft rounded-2xl p-4 text-center text-xs opacity-70">
        ${t('No punishments saved yet. Add one above.', 'Todavía no hay castigos guardados. Agregá uno arriba.')}
      </div>`;
    return;
  }

  listEl.innerHTML = list.map(p => {
    const selIndex = selectedPunishmentIds.indexOf(p.id);
    const isSelected = selIndex !== -1;
    return `
      <div class="surface-soft rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2 ${isSelected ? 'ring-2 ring-current' : ''}">
        <button
          type="button"
          onclick="togglePunishmentSelection(${p.id})"
          class="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
        >
          <span class="w-6 h-6 rounded-full ${isSelected ? 'themed-accent-btn' : 'bg-black/10'} text-[11px] font-bold flex items-center justify-center shrink-0">
            ${isSelected ? (isPickTwo ? selIndex + 1 : '✓') : ''}
          </span>
          <span class="text-base shrink-0">${escapeHtml(p.emoji || '🥀')}</span>
          <span class="text-xs md:text-sm font-bold truncate">${escapeHtml(p.title)}</span>
        </button>
        <button
          type="button"
          onclick="deletePunishment(${p.id})"
          class="w-7 h-7 rounded-full surface-soft opacity-65 hover:opacity-100 text-xs font-bold flex items-center justify-center shrink-0 cursor-pointer"
        >
          ✕
        </button>
      </div>`;
  }).join('');
}

function populateSettingsInputs() {
  setLanguage(currentLanguage);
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
  document.getElementById('proofFileLabelText').textContent = tx('tapChooseMedia');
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
      labelEl.textContent = tx('tapChooseMedia');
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
      labelEl.textContent = tx('tapChooseMedia');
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
  if (penalty > 0) state.points = Number(state.points || 0) - penalty;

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

async function quickAdjustPoints(delta) {
  if (!isOwnerMode) {
    showToast(t('Unlock Owner Mode to adjust points ♕', 'Desbloqueá el Modo Dueño para ajustar puntos ♕'));
    return;
  }
  const cfg = getAnimalConfig(currentAnimal);
  const note = delta === 10
    ? t(`Good ${getAnimalRoleLabel(currentAnimal)} bonus! ${cfg.treatEmoji}`, `¡Premio por portarse bien! ${cfg.treatEmoji}`)
    : t('Extra sweet bonus! ✨', '¡Bonus extra dulce! ✨');

  state.points = Number(state.points || 0) + delta;
  state.activity.unshift({
    id: Date.now(),
    type: delta >= 0 ? 'earn' : 'spend',
    amount: delta,
    note,
    time: formatNow()
  });
  notifyPointsChange(delta, note);
  await saveState();
  showToast(`${delta >= 0 ? '+' : ''}${delta} ${cfg.brandName}! ${cfg.treatEmoji}`);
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
  const delta = currentPointsMode === 'add' ? rawVal : -rawVal;
  const note = document.getElementById('pointsReasonInput').value.trim() || (
    currentPointsMode === 'add'
      ? t(`Earned ${cfg.brandName} ${cfg.treatEmoji}`, `${cfg.brandName} ganados ${cfg.treatEmoji}`)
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
  if (state.points < reward.cost) {
    showToast(t(`Need ${reward.cost - state.points} more ${cfg.brandName}! ${cfg.treatEmoji}`, `¡Necesitás ${reward.cost - state.points} ${cfg.brandName} más! ${cfg.treatEmoji}`));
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
  const redeemBody = t(`Spent ${reward.cost} ${cfg.brandName} • ${state.points} pts remaining`, `Gastó ${reward.cost} ${cfg.brandName} • Quedan ${state.points} pts`);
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

  state.userName = document.getElementById('settingsUserNameInput').value.trim() || getAnimalDefaultName(currentAnimal);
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
  const keepPin = state.ownerPin || '1234';
  const keepUser = state.userName || getAnimalDefaultName(currentAnimal);
  const keepPartner = state.partnerName || 'Owner';
  const keepRole = state.partnerRole || 'Caretaker';
  const keepOwnerUid = state.ownerUid || '';

  state = {
    ...JSON.parse(JSON.stringify(DEFAULT_ROOM_DATA)),
    animalType: currentAnimal,
    userName: keepUser,
    partnerName: keepPartner,
    partnerRole: keepRole,
    ownerPin: keepPin,
    ownerUid: keepOwnerUid
  };
  closeModal('resetModal');
  await saveState();
  showToast(t('Space reset to fresh defaults ✨', 'Espacio restablecido a valores iniciales ✨'));
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.add('hidden');
  if (modalId === 'reviewTaskModal') {
    const vidEl = document.getElementById('reviewVideoDisplay');
    if (vidEl) { vidEl.pause(); vidEl.src = ''; }
  }
  if (modalId === 'submitProofModal') {
    const prevVid = document.getElementById('proofVideoPreview');
    if (prevVid) { prevVid.pause(); prevVid.src = ''; }
  }
}

async function handleProfileAvatarUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const compressed = await compressImageFile(file, 220, 0.72);
    if (isOwnerMode) state.ownerAvatar = compressed;
    else state.bunnyAvatar = compressed;
    await saveState();
    showToast(t('Profile photo updated! 📷✨', '¡Foto de perfil actualizada! 📷✨'));
  } catch (e) {
    showToast(t('Could not upload photo—try another image', 'No se pudo subir la foto—probá con otra'));
  }
}

async function removeCurrentProfileAvatar() {
  if (isOwnerMode) state.ownerAvatar = '';
  else state.bunnyAvatar = '';
  await saveState();
  showToast(t('Profile photo removed', 'Foto de perfil eliminada'));
}

async function updateMyPresence() {
  if (!activeRoomCode) return;
  const field = isOwnerMode ? 'ownerLastSeen' : 'bunnyLastSeen';
  const now = Date.now();
  state[field] = now;
  saveLocalRoomBackup(activeRoomCode, state);

  if (isCloudReady && currentUser) {
    try { await updateDoc(getRoomDocRef(activeRoomCode), { [field]: now }); } catch (e) {}
  }
}

function startPresenceHeartbeat() {
  if (presenceHeartbeatInterval) clearInterval(presenceHeartbeatInterval);
  updateMyPresence();
  presenceHeartbeatInterval = setInterval(() => {
    updateMyPresence();
    renderPresenceAndChat();
  }, 20000);
}

function formatPresenceStatus(lastSeenMs) {
  if (!lastSeenMs) return { online: false, label: t('Offline', 'Desconectado') };
  const diffSec = Math.floor((Date.now() - lastSeenMs) / 1000);
  if (diffSec <= 75) return { online: true, label: t('Online now', 'En línea ahora') };
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return { online: false, label: t(`Last seen ${mins}m ago`, `Visto hace ${mins} min`) };
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return { online: false, label: t(`Last seen ${hrs}h ago`, `Visto hace ${hrs} h`) };
  return { online: false, label: t('Offline', 'Desconectado') };
}

function formatPartnerLocalTime() {
  const prefix = isOwnerMode ? 'bunny' : 'owner';
  const tz = state[`${prefix}Timezone`];
  if (!tz) return t('Your partner has not shared a time zone.', 'Tu pareja aún no compartió su zona horaria.');
  const city = state[`${prefix}City`];
  const country = state[`${prefix}Country`];
  const place = [city, country].filter(Boolean).join(', ');
  try {
    const formatted = new Intl.DateTimeFormat(currentLanguage === 'es' ? 'es-AR' : 'en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: tz
    }).format(new Date());
    return place
      ? t(`Partner local time: ${formatted} (${place})`, `Hora local de tu pareja: ${formatted} (${place})`)
      : t(`Partner local time: ${formatted}`, `Hora local de tu pareja: ${formatted}`);
  } catch (e) {
    return t('Your partner has not shared a time zone.', 'Tu pareja aún no compartió su zona horaria.');
  }
}

function getUnreadChatCount() {
  const myRole = isOwnerMode ? 'owner' : 'bunny';
  const lastReadId = Number(state[isOwnerMode ? 'ownerReadChatId' : 'bunnyReadChatId'] || 0);
  return (state.messages || []).filter(m => m.sender !== myRole && Number(m.id) > lastReadId).length;
}

async function markChatRead() {
  if (!activeRoomCode) return;
  const msgs = state.messages || [];
  if (msgs.length === 0) return;
  const latestId = Math.max(...msgs.map(m => Number(m.id) || 0));
  const field = isOwnerMode ? 'ownerReadChatId' : 'bunnyReadChatId';
  if (Number(state[field] || 0) >= latestId) return;

  state[field] = latestId;
  saveLocalRoomBackup(activeRoomCode, state);
  if (isCloudReady && currentUser) {
    try { await updateDoc(getRoomDocRef(activeRoomCode), { [field]: latestId }); } catch (e) {}
  }
}

async function sendChatMessage() {
  const input = document.getElementById('chatMessageInput');
  const text = input.value.trim();
  if (!text) return;

  const senderRole = isOwnerMode ? 'owner' : 'bunny';
  const senderName = isOwnerMode ? getDisplayPartnerName() : getDisplayUserName();
  const msgId = Date.now();

  if (!Array.isArray(state.messages)) state.messages = [];
  state.messages.push({ id: msgId, sender: senderRole, senderName, text, time: formatNow() });
  state.messages = state.messages.slice(-80);
  state[isOwnerMode ? 'ownerReadChatId' : 'bunnyReadChatId'] = msgId;

  const recipientRole = isOwnerMode ? 'bunny' : 'owner';
  pushSharedNotification(recipientRole, '💬', t(`New message from ${senderName}`, `Nuevo mensaje de ${senderName}`), text);
  dispatchRolePushNotification(recipientRole, 'chat', `💬 ${senderName}`, text);

  input.value = '';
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

function renderPresenceAndChat() {
  const cfg = getAnimalConfig(currentAnimal);
  const myAvatar = isOwnerMode ? state.ownerAvatar : state.bunnyAvatar;
  const partnerAvatar = isOwnerMode ? state.bunnyAvatar : state.ownerAvatar;
  const partnerLastSeen = isOwnerMode ? state.bunnyLastSeen : state.ownerLastSeen;
  const partnerDisplayName = isOwnerMode ? getDisplayUserName() : getDisplayPartnerName();

  const headerImg = document.getElementById('headerProfileImg');
  const headerPaw = document.getElementById('headerDefaultPawIcon');
  if (headerImg && headerPaw) {
    if (myAvatar) {
      headerImg.src = myAvatar;
      headerImg.classList.remove('hidden');
      headerPaw.classList.add('hidden');
    } else {
      headerImg.classList.add('hidden');
      headerPaw.classList.remove('hidden');
    }
  }

  const settingsImg = document.getElementById('settingsAvatarPreviewImg');
  const settingsFallback = document.getElementById('settingsAvatarFallbackEmoji');
  const removeAvatarBtn = document.getElementById('removeAvatarBtn');
  if (settingsImg && settingsFallback) {
    document.getElementById('settingsAvatarTitle').textContent = isOwnerMode
      ? t(`${getDisplayPartnerName()}'s Photo (Owner)`, `Foto de ${getDisplayPartnerName()} (Dueño)`)
      : t(`${getDisplayUserName()}'s Photo (${getAnimalRoleLabel(currentAnimal)})`, `Foto de ${getDisplayUserName()} (${getAnimalRoleLabel(currentAnimal)})`);
    settingsFallback.textContent = isOwnerMode ? '♕' : cfg.emoji;
    if (myAvatar) {
      settingsImg.src = myAvatar;
      settingsImg.classList.remove('hidden');
      settingsFallback.classList.add('hidden');
      if (removeAvatarBtn) removeAvatarBtn.classList.remove('hidden');
    } else {
      settingsImg.classList.add('hidden');
      settingsFallback.classList.remove('hidden');
      if (removeAvatarBtn) removeAvatarBtn.classList.add('hidden');
    }
  }

  const partnerImg = document.getElementById('partnerCardAvatarImg');
  const partnerPaw = document.getElementById('partnerCardDefaultPaw');
  if (partnerImg && partnerPaw) {
    if (partnerAvatar) {
      partnerImg.src = partnerAvatar;
      partnerImg.classList.remove('hidden');
      partnerPaw.classList.add('hidden');
    } else {
      partnerImg.classList.add('hidden');
      partnerPaw.classList.remove('hidden');
    }
  }

  const presence = formatPresenceStatus(partnerLastSeen);
  const partnerDot = document.getElementById('partnerOnlineDot');
  const partnerStatusEl = document.getElementById('partnerPresenceText');
  const partnerLocalTimeEl = document.getElementById('partnerLocalTimeText');
  if (partnerDot) partnerDot.className = `absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full ${presence.online ? 'bg-[#5EB589]' : 'bg-[#B59CA5]'} border-2 border-white`;
  if (partnerStatusEl) {
    partnerStatusEl.textContent = presence.online
      ? `${presence.label} • ${isOwnerMode ? getAnimalRoleLabel(currentAnimal) : getDisplayPartnerRole()}`
      : presence.label;
  }
  if (partnerLocalTimeEl) partnerLocalTimeEl.textContent = formatPartnerLocalTime();

  const chatHeaderName = document.getElementById('chatHeaderPartnerName');
  const chatHeaderPresence = document.getElementById('chatHeaderPresenceText');
  const chatHeaderDot = document.getElementById('chatHeaderOnlineDot');
  const chatHeaderImg = document.getElementById('chatHeaderAvatarImg');
  const chatHeaderEmoji = document.getElementById('chatHeaderAvatarEmoji');
  const clearChatBtn = document.getElementById('clearChatBtn');

  if (chatHeaderName) chatHeaderName.textContent = partnerDisplayName;
  if (chatHeaderPresence) chatHeaderPresence.textContent = presence.label;
  if (chatHeaderDot) chatHeaderDot.className = `absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ${presence.online ? 'bg-[#5EB589]' : 'bg-[#B59CA5]'} border-2 border-white`;
  if (clearChatBtn) clearChatBtn.classList.toggle('hidden', !isOwnerMode);

  if (chatHeaderImg && chatHeaderEmoji) {
    if (partnerAvatar) {
      chatHeaderImg.src = partnerAvatar;
      chatHeaderImg.classList.remove('hidden');
      chatHeaderEmoji.classList.add('hidden');
    } else {
      chatHeaderImg.classList.add('hidden');
      chatHeaderEmoji.textContent = isOwnerMode ? cfg.emoji : '♕';
      chatHeaderEmoji.classList.remove('hidden');
    }
  }

  const unreadCount = getUnreadChatCount();
  ['navChatBadge', 'sideNavChatBadge'].forEach(id => {
    const badge = document.getElementById(id);
    if (!badge) return;
    if (unreadCount > 0 && currentActiveTab !== 'chat') {
      badge.textContent = unreadCount;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  });

  const container = document.getElementById('chatMessagesContainer');
  if (!container) return;
  const msgs = state.messages || [];
  if (msgs.length === 0) {
    container.innerHTML = `
      <div class="my-auto text-center py-8 px-4 space-y-1.5 opacity-75">
        <div class="text-3xl">${cfg.emoji}💬</div>
        <div class="text-sm font-bold">${t(`Say hi to ${escapeHtml(partnerDisplayName)}!`, `¡Saludá a ${escapeHtml(partnerDisplayName)}!`)}</div>
        <div class="text-xs">${t('Messages sync live between both devices.', 'Los mensajes se sincronizan en vivo entre ambos dispositivos.')}</div>
      </div>`;
    return;
  }

  const myRole = isOwnerMode ? 'owner' : 'bunny';
  container.innerHTML = msgs.map(m => {
    const isMine = m.sender === myRole;

    if (m.type === 'punishment_single' || m.type === 'punishment_choice') {
      const opts = Array.isArray(m.options) ? m.options : [];
      const isChoice = m.type === 'punishment_choice';

      return `
        <div class="flex flex-col ${isMine ? 'items-end' : 'items-start'} max-w-[88%] ${isMine ? 'self-end' : 'self-start'}">
          <div class="surface-card rounded-2xl p-3.5 w-full space-y-2.5 border border-current/15">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold uppercase tracking-wide opacity-80">
                ${isChoice ? t('Pick 1 of 2 Punishments', 'Elegí 1 de 2 castigos') : t('Assigned Punishment', 'Castigo asignado')}
              </span>
              <span class="text-xs">🥀</span>
            </div>

            ${!isChoice ? `
              <div class="surface-soft rounded-xl px-3 py-2 text-xs md:text-sm font-bold flex items-center gap-2">
                <span>${escapeHtml(opts[0]?.emoji || '🥀')}</span>
                <span>${escapeHtml(opts[0]?.title || '')}</span>
              </div>
            ` : `
              <div class="space-y-1.5">
                ${opts.map(opt => {
                  const isPicked = String(m.chosenOptionId) === String(opt.id);
                  const alreadyDecided = Boolean(m.chosenOptionId);
                  const canPetClick = !isOwnerMode && !alreadyDecided;

                  return `
                    <button
                      type="button"
                      ${canPetClick ? `onclick="choosePunishmentOption(${m.id}, ${opt.id})"` : 'disabled'}
                      class="w-full px-3 py-2 rounded-xl text-xs md:text-sm font-bold flex items-center justify-between gap-2 text-left transition ${
                        isPicked
                          ? 'themed-accent-btn'
                          : alreadyDecided
                            ? 'surface-soft opacity-50'
                            : canPetClick
                              ? 'surface-soft hover:opacity-90 active:scale-[0.99] cursor-pointer'
                              : 'surface-soft opacity-85'
                      }"
                    >
                      <span class="flex items-center gap-2 min-w-0">
                        <span class="shrink-0">${escapeHtml(opt.emoji || '🥀')}</span>
                        <span class="truncate">${escapeHtml(opt.title || '')}</span>
                      </span>
                      ${isPicked ? '<span class="text-xs shrink-0">✓</span>' : ''}
                    </button>`;
                }).join('')}
              </div>
              <div class="text-[11px] font-semibold opacity-75">
                ${m.chosenOptionId
                  ? t(`Chosen: ${m.chosenLabel || ''}`, `Elegido: ${m.chosenLabel || ''}`)
                  : (!isOwnerMode
                    ? t('Tap one option above to choose.', 'Tocá una opción arriba para elegir.')
                    : t('Waiting for choice...', 'Esperando elección...'))}
              </div>
            `}
          </div>
          <span class="text-[10px] opacity-60 mt-0.5 px-1">${escapeHtml(m.time || '')}</span>
        </div>`;
    }

    return `
      <div class="flex flex-col ${isMine ? 'items-end' : 'items-start'} max-w-[82%] ${isMine ? 'self-end' : 'self-start'}">
        <div class="px-3.5 py-2.5 rounded-2xl text-xs md:text-sm font-semibold leading-snug break-words ${isMine ? 'themed-accent-btn rounded-br-xs' : 'surface-soft rounded-bl-xs'}">
          ${escapeHtml(m.text)}
        </div>
        <span class="text-[10px] opacity-60 mt-0.5 px-1">${escapeHtml(m.time)}</span>
      </div>`;
  }).join('');
}

function renderTaskCard(task, compact = false) {
  const status = task.status || 'todo';
  const isExample = Boolean(task.isPlaceholder);
  const displayTitle = localizeDynamicText(task.title);
  const displayHint = localizeDynamicText(task.proofHint);
  const roleLabel = getAnimalRoleLabel(currentAnimal);

  const proofBadge = task.requireProof
    ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full themed-secondary-btn">📷 ${escapeHtml(displayHint || t('Proof', 'Prueba'))}</span>`
    : '';
  const timeBadge = task.scheduledTime
    ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full surface-soft">⏰ ${escapeHtml(task.scheduledTime)}</span>`
    : '';
  const penaltyBadge = (isOwnerMode && task.penalty > 0 && !isExample)
    ? `<span class="text-[10px] font-bold opacity-65">-${task.penalty} ${t('if rejected', 'si se rechaza')}</span>`
    : '';
  const exampleBadge = isExample
    ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full surface-soft opacity-75">${t('Example', 'Ejemplo')}</span>`
    : '';

  let statusChip = '';
  let actionControl = '';

  if (status === 'todo') {
    statusChip = `<span class="text-[11px] font-bold themed-highlight-text">+${task.points} pts</span>`;
    if (isOwnerMode) {
      actionControl = `<span class="text-[11px] font-bold px-2.5 py-1 rounded-full surface-soft opacity-75">${t(`Waiting on ${roleLabel}`, `Esperando a ${roleLabel}`)}</span>`;
    } else if (isExample) {
      actionControl = `<button type="button" onclick="handleBunnyTaskAction(${task.id})" class="px-3 py-1.5 rounded-full surface-soft text-xs font-bold opacity-75 cursor-pointer">${t('Example', 'Ejemplo')}</button>`;
    } else {
      actionControl = `
        <button type="button" onclick="handleBunnyTaskAction(${task.id})"
          class="px-3.5 py-1.5 rounded-full themed-accent-btn font-bold text-xs shadow-xs active:scale-95 transition shrink-0 cursor-pointer">
          ${task.requireProof ? t('Done + Proof 📷', 'Listo + prueba 📷') : t('Mark Done ✓', 'Marcar hecha ✓')}
        </button>`;
    }
  } else if (status === 'review') {
    statusChip = `<span class="text-[11px] font-bold px-2 py-0.5 rounded-full themed-secondary-btn">⏳ ${t('Under Revision', 'En revisión')}</span>`;
    if (isOwnerMode) {
      actionControl = `
        <button type="button" onclick="openReviewTaskModal(${task.id})"
          class="px-3.5 py-1.5 rounded-full themed-accent-btn font-bold text-xs shadow-xs active:scale-95 transition shrink-0 cursor-pointer">
          ${t('Review', 'Revisar')} ${task.proofMediaType === 'video' ? '🎥' : (task.proofMediaType === 'image' ? '📷' : '♕')}
        </button>`;
    } else {
      actionControl = `<span class="text-[11px] font-bold opacity-75 px-2.5 py-1 rounded-full surface-soft">${t('Sent to Owner', 'Enviada al Dueño')}</span>`;
    }
  } else if (status === 'approved') {
    statusChip = `<span class="text-[11px] font-bold text-[#5EB589]">✓ ${t('Approved', 'Aprobada')} (+${task.points})</span>`;
    if (isOwnerMode && task.repeatable) {
      actionControl = `
        <button type="button" onclick="resetTaskToTodo(${task.id})"
          class="px-3 py-1.5 rounded-full surface-soft font-bold text-xs active:scale-95 transition shrink-0 cursor-pointer">
          🔄 ${t('Reset', 'Reiniciar')}
        </button>`;
    } else {
      actionControl = `<span class="text-xs font-bold text-[#5EB589] px-2">★</span>`;
    }
  } else if (status === 'rejected') {
    statusChip = `<span class="text-[11px] font-bold themed-highlight-text">✕ ${t('Rejected — Redo', 'Rechazada — rehacer')}</span>`;
    if (!isOwnerMode) {
      actionControl = `
        <button type="button" onclick="handleBunnyTaskAction(${task.id})"
          class="px-3.5 py-1.5 rounded-full themed-accent-btn font-bold text-xs active:scale-95 transition shrink-0 cursor-pointer">
          ${t('Redo Task', 'Rehacer tarea')} 🔄
        </button>`;
    } else {
      actionControl = `<span class="text-[11px] font-bold opacity-70">${t(`Returned to ${roleLabel}`, `Devuelta a ${roleLabel}`)}</span>`;
    }
  }

  return `
    <div class="surface-card rounded-[22px] p-3.5 flex items-center justify-between gap-2.5 ${status === 'approved' ? 'opacity-80' : ''}">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-10 h-10 rounded-full surface-soft flex items-center justify-center text-lg shrink-0">
          ${escapeHtml(task.emoji)}
        </div>
        <div class="min-w-0">
          <div class="font-bold text-sm leading-snug truncate ${status === 'approved' ? 'line-through opacity-75' : ''}">
            ${escapeHtml(displayTitle)}
          </div>
          <div class="flex items-center flex-wrap gap-1.5 mt-1">
            ${statusChip}
            ${exampleBadge}
            ${timeBadge}
            ${proofBadge}
            ${penaltyBadge}
          </div>
        </div>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        ${actionControl}
        ${isOwnerMode && !compact ? `
          <button type="button" onclick="deleteTask(${task.id})" title="Delete task"
            class="w-7 h-7 rounded-full surface-soft opacity-60 hover:opacity-100 text-xs font-bold flex items-center justify-center cursor-pointer">
            ✕
          </button>` : ''}
      </div>
    </div>`;
}

function renderAll() {
  const cfg = getAnimalConfig(currentAnimal);
  const roleLabel = getAnimalRoleLabel(currentAnimal);
  const activeName = isOwnerMode ? getDisplayPartnerName() : getDisplayUserName();
  const greetingHtml = `${t('Hi', 'Hola')}, <span class="themed-highlight-text">${escapeHtml(activeName)}</span>`;
  document.getElementById('greetingContainer').innerHTML = greetingHtml;
  const desktopGreeting = document.getElementById('desktopGreetingContainer');
  if (desktopGreeting) desktopGreeting.innerHTML = greetingHtml;

  document.getElementById('headerRoomCodeText').textContent = activeRoomCode || `${cfg.brandPrefix.toUpperCase()}-0000`;
  const sideRoomCode = document.getElementById('sideRoomCodeText');
  if (sideRoomCode) sideRoomCode.textContent = activeRoomCode || `${cfg.brandPrefix.toUpperCase()}-0000`;
  document.getElementById('settingsRoomCodeDisplay').textContent = activeRoomCode || `${cfg.brandPrefix.toUpperCase()}-0000`;

  const syncDot = document.getElementById('syncIndicatorDot');
  const sideSyncDot = document.getElementById('sideSyncDot');
  const syncBadge = document.getElementById('settingsSyncStatusBadge');
  if (isCloudReady) {
    syncDot.className = 'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#5EB589] border-2 border-white';
    if (sideSyncDot) sideSyncDot.className = 'w-2 h-2 rounded-full bg-[#5EB589]';
    syncBadge.textContent = t('☁️ Live Cloud Sync', '☁️ Sincronización en vivo');
  } else {
    syncDot.className = 'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#FFACC7] border-2 border-white';
    if (sideSyncDot) sideSyncDot.className = 'w-2 h-2 rounded-full bg-[#FFACC7]';
    syncBadge.textContent = t('📱 Local Backup Mode', '📱 Copia local');
  }

  const roleTarget = getCurrentPushRole();
  const roleAlerts = (state.notifications || []).filter(n => normalizePushTargetRole(n.target) === roleTarget);
  const readSet = getReadNotifIds();
  const unreadAlerts = roleAlerts.filter(n => !readSet.has(n.id));
  const alertDot = document.getElementById('headerAlertDot');
  const liveBanner = document.getElementById('liveAlertBanner');

  if (unreadAlerts.length > 0) {
    alertDot.classList.remove('hidden');
    const latest = unreadAlerts[0];
    document.getElementById('liveAlertBannerIcon').textContent = latest.icon || '🔔';
    document.getElementById('liveAlertBannerTitle').textContent = latest.title;
    document.getElementById('liveAlertBannerSub').textContent = latest.body;
    document.getElementById('liveAlertUnreadPill').textContent = unreadAlerts.length > 1
      ? t(`${unreadAlerts.length} New`, `${unreadAlerts.length} nuevas`)
      : t('New', 'Nueva');
    liveBanner.classList.remove('hidden');
  } else {
    alertDot.classList.add('hidden');
    liveBanner.classList.add('hidden');
  }

  document.getElementById('headerRoleEmoji').textContent = isOwnerMode ? '♕' : cfg.emoji;
  document.getElementById('headerRoleText').textContent = isOwnerMode
    ? t('Owner Mode', 'Modo Dueño')
    : t(`${roleLabel} Mode`, `Modo ${roleLabel}`);
  document.getElementById('headerLockIcon').textContent = isOwnerMode ? '🔓' : '🔒';

  document.getElementById('heroBalanceLabel').textContent = isOwnerMode
    ? t(`${getDisplayUserName()}'s ${cfg.brandName} ${cfg.treatEmoji}`, `${cfg.brandName} de ${getDisplayUserName()} ${cfg.treatEmoji}`)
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
  syncShopSubTabsForRole();
  renderPunishmentsPanel();
  document.getElementById('homeClearHistoryBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('clearLedgerWrapper').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('clearHistoryBtn').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('ownerRoomEditCard').classList.toggle('hidden', !isOwnerMode);
  document.getElementById('ownerResetCard').classList.toggle('hidden', !isOwnerMode);

  document.getElementById('settingsRoleTitle').textContent = isOwnerMode
    ? t(`Owner Mode Active (${getDisplayPartnerName()}) ♕`, `Modo Dueño activo (${getDisplayPartnerName()}) ♕`)
    : t(`${roleLabel} Mode Active (${getDisplayUserName()}) ${cfg.emoji}`, `Modo ${roleLabel} activo (${getDisplayUserName()}) ${cfg.emoji}`);
  document.getElementById('settingsRoleSubtitle').textContent = isOwnerMode
    ? t(`Switch back to ${getDisplayUserName()}'s ${roleLabel} view`, `Volver a la vista ${roleLabel} de ${getDisplayUserName()}`)
    : t('Unlock Owner Mode with your 4-digit PIN', 'Desbloqueá el Modo Dueño con tu PIN de 4 dígitos');
  document.getElementById('settingsRoleToggleBtn').textContent = isOwnerMode
    ? t(`Switch to ${roleLabel}`, `Cambiar a ${roleLabel}`)
    : t('Unlock Owner', 'Desbloquear Dueño');

  renderPushNotificationSettings();

  const tasks = state.tasks || [];
  const reviewCount = tasks.filter(t => t.status === 'review').length;
  const todoCount = tasks.filter(t => (t.status === 'todo' || t.status === 'rejected') && !t.isPlaceholder).length;
  const badgeCount = isOwnerMode ? reviewCount : todoCount;

  const navBadge = document.getElementById('navTasksBadge');
  const sideNavBadge = document.getElementById('sideNavTasksBadge');
  const homeBadge = document.getElementById('homeTasksCountBadge');
  if (badgeCount > 0) {
    navBadge.textContent = badgeCount;
    navBadge.classList.remove('hidden');
    if (sideNavBadge) {
      sideNavBadge.textContent = badgeCount;
      sideNavBadge.classList.remove('hidden');
    }
    homeBadge.textContent = isOwnerMode
      ? t(`${badgeCount} to review`, `${badgeCount} por revisar`)
      : t(`${badgeCount} todo`, `${badgeCount} pendientes`);
    homeBadge.classList.remove('hidden');
  } else {
    navBadge.classList.add('hidden');
    if (sideNavBadge) sideNavBadge.classList.add('hidden');
    homeBadge.classList.add('hidden');
  }

  const reviewBanner = document.getElementById('tasksReviewSummaryBanner');
  if (reviewCount > 0) {
    reviewBanner.classList.remove('hidden');
    document.getElementById('tasksReviewSummaryText').textContent = isOwnerMode
      ? t(`${reviewCount} task${reviewCount > 1 ? 's' : ''} waiting for your review!`, `¡${reviewCount} ${reviewCount > 1 ? 'tareas esperan' : 'tarea espera'} tu revisión!`)
      : t(`${reviewCount} task${reviewCount > 1 ? 's' : ''} under Owner revision`, `${reviewCount} ${reviewCount > 1 ? 'tareas en revisión del Dueño' : 'tarea en revisión del Dueño'}`);
  } else {
    reviewBanner.classList.add('hidden');
  }

  document.getElementById('tasksTabSubtitle').textContent = isOwnerMode
    ? t(`Review ${getDisplayUserName()}'s submissions & manage tasks`, `Revisá las entregas de ${getDisplayUserName()} y administrá tareas`)
    : t(`Complete tasks & attach proof to earn ${cfg.brandName}`, `Completá tareas y adjuntá pruebas para ganar ${cfg.brandName}`);

  const homeTasksEl = document.getElementById('homeTasksPreview');
  const priorityTasks = [
    ...tasks.filter(t => t.status === 'review'),
    ...tasks.filter(t => t.status === 'rejected'),
    ...tasks.filter(t => t.status === 'todo'),
    ...tasks.filter(t => t.status === 'approved')
  ];
  homeTasksEl.innerHTML = priorityTasks.length
    ? priorityTasks.slice(0, 3).map(t => renderTaskCard(t, true)).join('')
    : `<div class="surface-card rounded-[22px] p-4 text-center text-xs opacity-70">${t('No tasks yet! Owner can add tasks above ✅', '¡Todavía no hay tareas! El Dueño puede agregar arriba ✅')}</div>`;

  const fullTasksEl = document.getElementById('fullTasksList');
  fullTasksEl.innerHTML = priorityTasks.length
    ? priorityTasks.map(t => renderTaskCard(t, false)).join('')
    : `<div class="surface-card rounded-[24px] p-6 text-center text-sm opacity-70 md:col-span-2">${t('No tasks created yet.', 'Todavía no se crearon tareas.')}</div>`;

  const homeShop = document.getElementById('homeShopPreview');
  homeShop.innerHTML = state.rewards.slice(0, 2).map(r => {
    const isExample = Boolean(r.isPlaceholder);
    const displayTitle = localizeDynamicText(r.title);
    const canAfford = state.points >= r.cost && !isExample;
    return `
      <div class="surface-card rounded-[22px] p-3.5 flex items-center justify-between gap-2">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-11 h-11 rounded-full surface-soft flex items-center justify-center text-xl shrink-0">${escapeHtml(r.emoji)}</div>
          <div class="truncate">
            <div class="font-bold text-sm truncate">${escapeHtml(displayTitle)}</div>
            <div class="text-xs font-semibold opacity-75">
              ${isExample ? `${t('Example', 'Ejemplo')} • ` : ''}<span class="themed-highlight-text font-bold">${r.cost}</span> ${t('pts', 'pts')}
            </div>
          </div>
        </div>
        <button type="button" onclick="redeemReward(${r.id})"
          class="px-4 py-2 rounded-full ${canAfford && !isOwnerMode ? 'themed-accent-btn' : 'surface-soft opacity-70'} font-bold text-xs active:scale-95 transition shrink-0 cursor-pointer">
          ${isExample ? t('Example', 'Ejemplo') : (isOwnerMode ? `${r.cost} pts` : t('Redeem', 'Canjear'))}
        </button>
      </div>`;
  }).join('');

  const fullShop = document.getElementById('fullShopList');
  fullShop.innerHTML = state.rewards.length ? state.rewards.map(r => {
    const isExample = Boolean(r.isPlaceholder);
    const displayTitle = localizeDynamicText(r.title);
    const canAfford = state.points >= r.cost && !isExample;
    return `
      <div class="surface-card rounded-[24px] p-4 flex items-center justify-between gap-2">
        <div class="flex items-center gap-3.5 min-w-0">
          <div class="w-12 h-12 rounded-2xl surface-soft flex items-center justify-center text-2xl shrink-0">${escapeHtml(r.emoji)}</div>
          <div class="min-w-0">
            <div class="font-bold text-sm leading-snug truncate">${escapeHtml(displayTitle)}</div>
            <div class="text-xs font-semibold opacity-75 mt-0.5">
              ${isExample ? `${t('Example', 'Ejemplo')} • ` : ''}<span class="themed-highlight-text font-bold">${r.cost}</span> ${cfg.brandName}
            </div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="redeemReward(${r.id})"
            class="px-4 py-2 rounded-full ${canAfford && !isOwnerMode ? 'themed-accent-btn' : 'surface-soft opacity-70'} font-bold text-xs active:scale-95 transition cursor-pointer">
            ${isExample ? t('Example', 'Ejemplo') : (isOwnerMode ? `${r.cost} pts` : t('Redeem', 'Canjear'))}
          </button>
          ${isOwnerMode ? `<button type="button" onclick="deleteReward(${r.id})" class="w-7 h-7 rounded-full surface-soft opacity-60 hover:opacity-100 text-xs font-bold flex items-center justify-center cursor-pointer">✕</button>` : ''}
        </div>
      </div>`;
  }).join('') : `<div class="surface-card rounded-[24px] p-6 text-center text-sm opacity-70 md:col-span-2">${t('No rewards yet! Owner can add treats above 🍓', '¡Todavía no hay recompensas! El Dueño puede agregar premios arriba 🍓')}</div>`;

  const homeActivity = document.getElementById('homeActivityList');
  const recentItems = state.activity.slice(0, 3);
  homeActivity.innerHTML = recentItems.length ? recentItems.map(item => `
    <div class="surface-card rounded-[20px] px-4 py-3 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-2.5 h-2.5 rounded-full ${item.amount >= 0 ? 'bg-[#5EB589]' : 'bg-[#E07A9E]'} shrink-0"></span>
        <span class="text-sm font-semibold truncate">${escapeHtml(item.note)}</span>
      </div>
      <span class="text-sm font-bold ${item.amount >= 0 ? 'text-[#5EB589]' : 'themed-highlight-text'} shrink-0">
        ${item.amount >= 0 ? '+' : ''}${item.amount}
      </span>
    </div>`).join('') : `<div class="surface-card rounded-[20px] p-4 text-center text-xs opacity-70">${t(`No ${cfg.brandName} logged yet ✨`, `Todavía no hay ${cfg.brandName} registrados ✨`)}</div>`;

  const fullLedger = document.getElementById('fullLedgerList');
  fullLedger.innerHTML = state.activity.length ? state.activity.map(item => `
    <div class="surface-card rounded-[22px] p-3.5 flex items-center justify-between gap-2">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-9 h-9 rounded-full surface-soft flex items-center justify-center text-sm shrink-0">${item.amount >= 0 ? cfg.treatEmoji : '🎀'}</div>
        <div class="min-w-0">
          <div class="font-bold text-sm truncate">${escapeHtml(item.note)}</div>
          <div class="text-[11px] opacity-65">${escapeHtml(item.time)}</div>
        </div>
      </div>
      <span class="font-bold text-sm ${item.amount >= 0 ? 'text-[#5EB589]' : 'themed-highlight-text'} shrink-0">
        ${item.amount >= 0 ? '+' : ''}${item.amount} pts
      </span>
    </div>`).join('') : `<div class="surface-card rounded-[24px] p-6 text-center text-sm opacity-70 md:col-span-2">${t('Your ledger is clean and ready for good deeds!', '¡Tu historial está limpio y listo para sumar puntos!')}</div>`;

  const partnerNameEl = document.getElementById('partnerNameDisplay');
  const partnerBtnEl = document.getElementById('partnerCardActionBtn');
  if (isOwnerMode) {
    partnerNameEl.textContent = getDisplayUserName();
    partnerBtnEl.textContent = t(`${roleLabel} Mode`, `Modo ${roleLabel}`);
  } else {
    partnerNameEl.textContent = getDisplayPartnerName();
    partnerBtnEl.textContent = t('Owner Mode', 'Modo Dueño');
  }

  renderPresenceAndChat();
}

function formatNow() {
  const now = new Date();
  return now.toLocaleTimeString(currentLanguage === 'es' ? 'es-AR' : [], { hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#animalWheelContainer') && !e.target.closest('#animalWheelPopover')) {
    setAnimalWheelPopoverOpen(false);
  }
});

// Exponer handlers globales para atributos onclick del HTML
Object.assign(window, {
  setLanguage,
  setThemePalette,
  toggleTheme,
  switchTab,
  copyRoomCode,
  copyInviteLink,
  handleGreetingClick,
  handleProfileBadgeClick,
  handleRoleToggle,
  openAlertsModal,
  openPointsModal,
  quickAdjustPoints,
  setPointsMode,
  submitPointsModal,
  openAddTaskModal,
  setScheduledTimePreset,
  toggleTaskProofSwitch,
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
  redeemReward,
  openAddRewardModal,
  submitNewReward,
  deleteReward,
  saveLocalTimeProfile,
  requestSystemNotificationPermission,
  toggleRolePushNotifications,
  saveRolePushPreferences,
  handleProfileAvatarUpload,
  removeCurrentProfileAvatar,
  leaveSpaceToWelcome,
  saveSettingsFromTab,
  openConfirmResetModal,
  confirmResetApp,
  clearHistory,
  sendChatMessage,
  clearChatHistory,
  submitOwnerPin,
  clearAlertsForCurrentRole,
  closeModal,
  handleWelcomeJoin,
  handleWelcomeCreate,
  handleAnimalWheelPointerDown,
  handleAnimalWheelPointerMove,
  handleAnimalWheelPointerUp,
  handleAnimalWheelScroll,
  requestAnimalChange,
  cancelAnimalChange,
  confirmAnimalChange,
  spinAndRequestAnimalChange,
  switchShopSubTab,
  setPunishmentSendMode,
  togglePunishmentSelection,
  submitNewPunishment,
  deletePunishment,
  sendPunishmentToChat,
  choosePunishmentOption,
});

initApp();
