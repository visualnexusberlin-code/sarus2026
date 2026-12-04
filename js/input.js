// Teclado + mando (mapeo estándar). Devuelve un estado normalizado cada frame.
// Las acciones de carrera salen de controls.js (remapeables en Ajustes · Controles); los menús usan botones fijos.
import { controls } from './controls.js';

export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    addEventListener('keydown', (e) => {
      // fuera de carrera, Espacio/Intro sobre un botón enfocado lo activan (no se bloquean); en carrera son controles
      const onCtl = e.target?.closest?.('button, input, select, textarea, [role="button"]') && !document.body.classList.contains('racing');
      if (!onCtl && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) {
        this.pressed.add(e.code);
        // acciones de flanco (cohete, cámara) con la tecla que tengan asignada
        if (controls.keys('fire').includes(e.code)) this.pressed.add('ActFire');
        if (controls.keys('camera').includes(e.code)) this.pressed.add('ActCamera');
        // doble toque en una dirección → giro brusco
        const now = performance.now();
        const side = controls.keys('left').includes(e.code) ? 'L' : controls.keys('right').includes(e.code) ? 'R' : null;
        if (side) { if (now - (this.lastTap[side] || 0) < 280) this.pressed.add(side === 'L' ? 'QuickLeft' : 'QuickRight'); this.lastTap[side] = now; }
      }
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    this.padPrev = [];
    this.lastTap = {};
    this.state = { throttle: 0, brake: 0, steer: 0, abL: 0, abR: 0, boost: false, fire: false, quick: 0 };
  }

  // flancos de pulsación (teclas o botones del mando)
  hit(...codes) { return codes.some((c) => this.pressed.has(c)); }

  poll() {
    const s = this.state;
    const any = (a) => controls.keys(a).some((c) => this.keys.has(c));
    s.throttle = any('throttle') ? 1 : 0;
    s.brake = any('brake') ? 1 : 0;
    s.steer = (any('right') ? 1 : 0) - (any('left') ? 1 : 0);
    s.abL = any('airL') ? 1 : 0;
    s.abR = any('airR') ? 1 : 0;
    s.boost = any('boost');
    s.fire = this.hit('ActFire');

    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      if (controls.listening) {   // remapeando: solo se anota qué está pulsado, así el botón recién asignado no cuenta como pulsación nueva
        for (let i = 0; i < p.buttons.length; i++) this.padPrev[i] = p.buttons[i].pressed || p.buttons[i].value > 0.5;
        break;
      }
      const ax = p.axes[0] || 0;
      if (Math.abs(ax) > 0.12) s.steer = Math.sign(ax) * Math.pow((Math.abs(ax) - 0.12) / 0.88, 1.4);
      const b = (i) => p.buttons[i] ? p.buttons[i].value || (p.buttons[i].pressed ? 1 : 0) : 0;
      const val = (a) => Math.max(0, ...controls.pads(a).map(b));     // analógico (gatillos) o 0/1 (botones)
      s.throttle = Math.max(s.throttle, val('throttle'));
      s.brake = Math.max(s.brake, val('brake'));
      s.abL = Math.max(s.abL, val('airL'));
      s.abR = Math.max(s.abR, val('airR'));
      s.boost = s.boost || val('boost') > 0.5;
      // flancos: botones fijos de menú + acciones remapeables
      const edgeOf = (i) => { const now = b(i) > 0.5, was = !!this.padPrev[i]; return now && !was; };
      const fixed = [[3, 'PadY'], [9, 'PadStart'], [8, 'PadSelect'], [0, 'PadA'], [2, 'PadX'], [1, 'PadB'], [14, 'PadLeft'], [15, 'PadRight'], [4, 'PadLB'], [5, 'PadRB']];
      for (const [i, code] of fixed) if (edgeOf(i)) this.pressed.add(code);
      if (controls.pads('fire').some(edgeOf)) this.pressed.add('ActFire');
      if (controls.pads('camera').some(edgeOf)) this.pressed.add('ActCamera');
      for (const [a, side, quick] of [['airL', 'PL', 'QuickLeft'], ['airR', 'PR', 'QuickRight']]) {   // doble toque en aerofreno → giro brusco
        if (controls.pads(a).some(edgeOf)) {
          const t = performance.now();
          if (t - (this.lastTap[side] || 0) < 300) this.pressed.add(quick);
          this.lastTap[side] = t;
        }
      }
      for (let i = 0; i < p.buttons.length; i++) this.padPrev[i] = b(i) > 0.5;
      break;
    }
    if (this.touch) this.touch.apply(s);
    if (!s.fire) s.fire = this.hit('ActFire', 'TouchFire');
    s.quick = this.hit('QuickLeft') ? -1 : this.hit('QuickRight') ? 1 : 0;
    return s;
  }

  endFrame() { this.pressed.clear(); }
}
