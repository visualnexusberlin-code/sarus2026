// ─────────────────────────────────────────────────────────────
//  SARUS · Ajustes › Controles: panel para remapear mando y teclado
//  Pulsa una casilla y luego la tecla o el botón nuevo. Esc (o 6 s sin nada) cancela; Supr/⌫ deja la casilla vacía.
// ─────────────────────────────────────────────────────────────
import { L } from './i18n.js';
import { ACTIONS, PAD_PRESETS, PAD_RESERVED, KEY_RESERVED, controls, detectPad, padName, keyName } from './controls.js';

const $ = (id) => document.getElementById(id);

export function initControlsUI({ beep = () => {} } = {}) {
  const panel = $('ctlPanel'); if (!panel) return { refreshHints() {} };
  let tab = 'pad', wait = null;            // wait = { kind, action, slot, el, t0, held }

  const note = (t) => { $('ctlNote').textContent = t || ''; };

  function render() {
    document.querySelectorAll('[data-ctl-tab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ctlTab === tab)));
    const pad = detectPad();
    $('ctlPad').textContent = tab === 'pad'
      ? (pad ? L('Mando conectado', 'Gamepad connected') + ' · ' + pad.id.replace(/\s*\(.*\)\s*/g, ' ').trim().slice(0, 48) : L('Ningún mando detectado · pulsa un botón del mando', 'No gamepad detected · press a button on it'))
      : L('Pulsa una casilla y luego la tecla nueva', 'Click a slot, then press the new key');
    // presets (solo mando)
    const pr = $('ctlPresets'); pr.innerHTML = ''; pr.hidden = tab !== 'pad';
    const cur = controls.presetId();
    for (const p of PAD_PRESETS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.style.whiteSpace = 'nowrap';
      b.textContent = L(p.es, p.en); b.setAttribute('aria-pressed', String(cur === p.id));
      b.addEventListener('click', () => { controls.applyPreset(p.id); beep(); note(L('Preset aplicado', 'Preset applied') + ' · ' + L(p.es, p.en)); render(); });
      pr.appendChild(b);
    }
    // filas
    const g = $('ctlGrid'); g.innerHTML = '';
    const kind = tab === 'pad' ? 'pad' : 'keys';
    for (const a of ACTIONS) {
      const name = document.createElement('span'); name.textContent = L(a.es, a.en); g.appendChild(name);
      for (const slot of [0, 1]) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'ctl-slot';
        if (kind === 'pad' && a.keyOnly) {
          if (slot === 0) { b.textContent = L('Stick izq.', 'Left stick'); b.disabled = true; b.classList.add('empty'); } else b.classList.add('na');
        } else {
          const v = controls.map[kind][a.id]?.[slot];
          const has = v !== null && v !== undefined;
          b.textContent = has ? (kind === 'pad' ? padName(v) : keyName(v)) : '—';
          b.classList.toggle('empty', !has);
          b.addEventListener('click', () => listen(kind, a.id, slot, b));
        }
        g.appendChild(b);
      }
    }
  }

  function stop(msg) {
    if (wait) wait.el.classList.remove('wait');
    wait = null; controls.listening = false;
    if (msg !== undefined) note(msg);
  }
  function listen(kind, action, slot, el) {
    stop();
    const pad = detectPad();
    if (kind === 'pad' && !pad) { note(L('Conecta el mando y pulsa cualquier botón para que el navegador lo vea', 'Connect the gamepad and press any button so the browser sees it')); return; }
    wait = { kind, action, slot, el, t0: performance.now(), held: pad ? pad.buttons.map((b) => b.pressed || b.value > 0.5) : [] };
    controls.listening = true;
    el.classList.add('wait'); el.textContent = '…';
    note(kind === 'pad' ? L('Pulsa el botón o gatillo nuevo · Esc cancela', 'Press the new button or trigger · Esc cancels') : L('Pulsa la tecla nueva · Esc cancela · Supr la quita', 'Press the new key · Esc cancels · Delete clears it'));
    requestAnimationFrame(tick);
  }
  function tick() {
    if (!wait) return;
    if (performance.now() - wait.t0 > 6000) { stop(L('Sin cambios', 'No change')); render(); return; }
    if (wait.kind === 'pad') {
      const p = detectPad();
      if (p) for (let i = 0; i < p.buttons.length; i++) {
        const on = p.buttons[i].pressed || p.buttons[i].value > 0.5;
        if (!on) { wait.held[i] = false; continue; }
        if (wait.held[i]) continue;                      // ya estaba pulsado al empezar: hay que soltarlo antes
        if (PAD_RESERVED.has(i)) { note(L('Ese botón está reservado (pausa / reiniciar)', 'That button is reserved (pause / restart)')); wait.held[i] = true; continue; }
        const { action, slot } = wait;
        const prev = owner('pad', i, action);
        controls.bind('pad', action, slot, i);
        stop(prev ? L(`${padName(i)} se quitó de «${prev}»`, `${padName(i)} was removed from “${prev}”`) : L('Guardado', 'Saved'));
        beep(); render();
        return;
      }
    }
    requestAnimationFrame(tick);
  }
  const owner = (kind, v, except) => {
    for (const a of ACTIONS) if (a.id !== except && (controls.map[kind][a.id] || []).includes(v)) return L(a.es, a.en);
    return null;
  };

  // teclado: se captura antes que el juego (fase de captura en window)
  addEventListener('keydown', (e) => {
    if (!wait || wait.kind !== 'keys') return;
    e.preventDefault(); e.stopImmediatePropagation();
    const { action, slot } = wait;
    if (e.code === 'Escape') { stop(L('Sin cambios', 'No change')); render(); return; }
    if (e.code === 'Delete' || e.code === 'Backspace') { controls.clear('keys', action, slot); stop(L('Casilla vacía', 'Slot cleared')); render(); return; }
    if (KEY_RESERVED.has(e.code)) { note(L(`${keyName(e.code)} está reservada (pausa, menús…)`, `${keyName(e.code)} is reserved (pause, menus…)`)); return; }
    const prev = owner('keys', e.code, action);
    controls.bind('keys', action, slot, e.code);
    stop(prev ? L(`${keyName(e.code)} se quitó de «${prev}»`, `${keyName(e.code)} was removed from “${prev}”`) : L('Guardado', 'Saved'));
    beep(); render();
  }, true);
  // mientras se espera una tecla, Esc no debe cerrar paneles: también se para keyup
  addEventListener('keyup', (e) => { if (wait && wait.kind === 'keys') e.stopImmediatePropagation(); }, true);

  document.querySelectorAll('[data-ctl-tab]').forEach((b) => b.addEventListener('click', () => { stop(''); tab = b.dataset.ctlTab; beep(); render(); }));
  $('ctlBack').addEventListener('click', () => close());
  $('ctlReset').addEventListener('click', () => { stop(); controls.reset(); beep(); note(L('Controles de fábrica restaurados', 'Default controls restored')); render(); });
  $('ctlOpen')?.addEventListener('click', () => open());
  addEventListener('gamepadconnected', () => { if (!panel.hidden) render(); });
  addEventListener('gamepaddisconnected', () => { if (!panel.hidden) render(); });

  function open() { panel.hidden = false; tab = detectPad() ? 'pad' : 'keys'; note(''); render(); beep(); }
  function close() { stop(); panel.hidden = true; beep(); refreshHints(); }

  // textos de ayuda de Ajustes (lista de teclas y línea del mando) según el mapeo actual
  function refreshHints() {
    const k = (a) => controls.keys(a).slice(0, 2).map(keyName).join(' / ') || '—';
    const set = (act, t) => { const el = document.querySelector(`.keys [data-act="${act}"]`); if (el) el.textContent = t; };
    set('throttle', k('throttle')); set('brake', k('brake'));
    set('steer', [0, 1].map((i) => controls.keys('left')[i] && controls.keys('right')[i] ? `${keyName(controls.keys('left')[i])} ${keyName(controls.keys('right')[i])}` : null).filter(Boolean).join(' / ') || '—');
    set('quick', `${keyName(controls.keys('left')[0])} ${keyName(controls.keys('left')[0])} / ${keyName(controls.keys('right')[0])} ${keyName(controls.keys('right')[0])}`);
    set('air', `${keyName(controls.keys('airL')[0])} / ${keyName(controls.keys('airR')[0])}`);
    set('boost', k('boost')); set('fire', k('fire')); set('camera', k('camera'));
    detectPad();
    const p = (a) => controls.pads(a).map(padName).join('/') || '—';
    const line = $('padLine');
    if (line) {
      // cada tramo es indivisible (.ph): si no cabe, salta entero a la línea siguiente
      const parts = [
        `${L('Mando', 'Gamepad')}: ${p('throttle')} ${L('acelerar', 'accelerate')}`,
        `${p('brake')} ${L('frenar', 'brake')}`,
        `${p('airL')}/${p('airR')} ${L('aerofrenos (doble toque: giro brusco)', 'air brakes (double tap: hard turn)')}`,
        `${p('boost')} boost`,
        `${p('fire')} ${L('cohete', 'rocket')}`,
      ];
      line.textContent = '';
      parts.forEach((t, i) => { const sp = document.createElement('span'); sp.className = 'ph'; sp.textContent = t; if (i < parts.length - 1) { const sep = document.createElement('span'); sep.className = 'sep'; sep.textContent = '·'; sp.append(' ', sep); } line.append(sp, ' '); });
    }
  }

  return { open, close, refreshHints, isOpen: () => !panel.hidden, isListening: () => !!wait };
}
