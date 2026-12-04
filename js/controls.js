// ─────────────────────────────────────────────────────────────
//  SARUS · controles remapeables (teclado + mando)
//  Cada acción tiene hasta dos teclas y hasta dos botones del mando (mapeo estándar del Gamepad API).
//  El mapeo se guarda en localStorage ('sarus-controls'). Sin nada guardado, rige el mapeo clásico de siempre.
//  Fijos (no remapeables): stick izquierdo para girar, Start/Options = pausa, Select/Share = reiniciar,
//  y la navegación de menús (A/✕ aceptar, B/○ volver, Intro, Esc…).
// ─────────────────────────────────────────────────────────────
import { L } from './i18n.js';

const STORE = 'sarus-controls';

// acciones remapeables, en el orden en que se muestran
export const ACTIONS = [
  { id: 'throttle', es: 'Acelerar', en: 'Accelerate' },
  { id: 'brake', es: 'Frenar', en: 'Brake' },
  { id: 'left', es: 'Girar izquierda', en: 'Steer left', keyOnly: true },
  { id: 'right', es: 'Girar derecha', en: 'Steer right', keyOnly: true },
  { id: 'airL', es: 'Aerofreno izquierdo', en: 'Left air brake' },
  { id: 'airR', es: 'Aerofreno derecho', en: 'Right air brake' },
  { id: 'boost', es: 'Boost', en: 'Boost' },
  { id: 'fire', es: 'Cohete', en: 'Rocket' },
  { id: 'camera', es: 'Cámara', en: 'Camera' },
];

const DEFAULT_KEYS = {
  throttle: ['KeyW', 'ArrowUp'], brake: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  airL: ['KeyQ', null], airR: ['KeyE', null], boost: ['Space', 'ShiftLeft', 'ShiftRight'], fire: ['KeyF', 'KeyX'], camera: ['KeyC', null],
};

// presets del mando (índices del mapeo estándar: 0 ✕/A · 1 ○/B · 2 □/X · 3 △/Y · 4 L1 · 5 R1 · 6 L2 · 7 R2 · 12-15 cruceta)
export const PAD_PRESETS = [
  { id: 'classic', es: 'Clásico · gatillo acelera', en: 'Classic · trigger accelerates',
    pad: { throttle: [7, null], brake: [6, null], airL: [4, null], airR: [5, null], boost: [0, null], fire: [2, null], camera: [3, null] } },
  { id: 'crossBoost', es: '✕ acelera · R2 boost', en: '✕ accelerates · R2 boost',
    pad: { throttle: [0, null], brake: [6, 1], airL: [4, null], airR: [5, null], boost: [7, null], fire: [2, null], camera: [3, null] } },
  { id: 'crossFire', es: '✕ acelera · R2 dispara', en: '✕ accelerates · R2 fires',
    pad: { throttle: [0, null], brake: [6, 1], airL: [4, null], airR: [5, null], boost: [2, null], fire: [7, null], camera: [3, null] } },
];

// botones que no se pueden asignar (pausa, reiniciar, botón central)
export const PAD_RESERVED = new Set([8, 9, 16]);
// teclas que el juego reserva (pausa, menús, etc.): no se dejan asignar
export const KEY_RESERVED = new Set(['Escape', 'KeyP', 'KeyR', 'KeyM', 'KeyH', 'KeyI', 'KeyV', 'KeyN', 'Enter', 'Tab']);

const clone = (o) => JSON.parse(JSON.stringify(o));
function defaults() { return { keys: clone(DEFAULT_KEYS), pad: clone(PAD_PRESETS[0].pad) }; }

function load() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (s && typeof s === 'object') {
      for (const a of ACTIONS) {
        if (Array.isArray(s.keys?.[a.id])) d.keys[a.id] = [0, 1, 2].map((i) => (typeof s.keys[a.id][i] === 'string' && !KEY_RESERVED.has(s.keys[a.id][i]) ? s.keys[a.id][i] : null));
        if (!a.keyOnly && Array.isArray(s.pad?.[a.id])) d.pad[a.id] = [0, 1].map((i) => (Number.isInteger(s.pad[a.id][i]) && !PAD_RESERVED.has(s.pad[a.id][i]) ? s.pad[a.id][i] : null));
      }
    }
  } catch (e) { /* sin almacenamiento o dato roto: mapeo clásico */ }
  return d;
}

export const controls = {
  map: load(),
  listening: false,           // mientras se espera una tecla/botón nuevo, el juego no lee el mando
  save() { try { localStorage.setItem(STORE, JSON.stringify(this.map)); } catch (e) { /* sin almacenamiento */ } },
  reset() { this.map = defaults(); this.save(); },
  applyPreset(id) { const p = PAD_PRESETS.find((x) => x.id === id); if (p) { this.map.pad = clone(p.pad); this.save(); } },
  presetId() { const j = JSON.stringify(this.map.pad); return PAD_PRESETS.find((p) => JSON.stringify(p.pad) === j)?.id || null; },
  keys(a) { return (this.map.keys[a] || []).filter(Boolean); },
  pads(a) { return (this.map.pad[a] || []).filter((i) => i !== null && i !== undefined); },
  // asigna una tecla/botón a una ranura; si ya lo usaba otra acción, se le quita (sin dobles asignaciones)
  bind(kind, action, slot, value) {
    const m = this.map[kind];
    for (const k of Object.keys(m)) m[k] = m[k].map((v) => (v === value ? null : v));
    if (!m[action]) m[action] = [null, null];
    m[action][slot] = value;
    if (kind === 'keys' && m[action].length > 2) m[action] = m[action].slice(0, 2);   // la 3.ª tecla de fábrica (Mayús der.) se suelta al remapear
    this.save();
  },
  clear(kind, action, slot) { if (this.map[kind][action]) { this.map[kind][action][slot] = null; this.save(); } },
};

// ── nombres legibles ──
let padStyle = 'xbox';
export function detectPad() {
  const p = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((g) => g && g.connected);
  if (p) padStyle = /054c|playstation|dualshock|dualsense|wireless controller/i.test(p.id) ? 'ps' : 'xbox';
  return p || null;
}
const PS = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS'];
const XB = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→', 'Guide'];
export function padName(i) { if (i === null || i === undefined) return '—'; return (padStyle === 'ps' ? PS : XB)[i] ?? `B${i}`; }

const KEYNAMES = { Space: L('Espacio', 'Space'), ShiftLeft: L('Mayús izq.', 'L Shift'), ShiftRight: L('Mayús der.', 'R Shift'),
  ControlLeft: L('Ctrl izq.', 'L Ctrl'), ControlRight: L('Ctrl der.', 'R Ctrl'), AltLeft: 'Alt', AltRight: 'AltGr', Enter: L('Intro', 'Enter'),
  Tab: L('Tab', 'Tab'), Backspace: '⌫', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
export function keyName(code) {
  if (!code) return '—';
  if (KEYNAMES[code]) return KEYNAMES[code];
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad/.test(code)) return 'Num ' + code.slice(6);
  return code;
}

// pista corta para banners/entrenamiento: «F», «Espacio», o el botón del mando si hay uno conectado
export function hint(action) {
  if (detectPad() && !ACTIONS.find((a) => a.id === action)?.keyOnly) { const i = controls.pads(action)[0]; if (i !== undefined) return padName(i); }
  return controls.keys(action).map(keyName).join(' / ') || '—';
}
