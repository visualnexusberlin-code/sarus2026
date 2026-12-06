// Sonido de SARUS. Muestras propias de Dear (carpeta sfx/, recortadas, limpiadas y comprimidas con tools/sfx/proc.py)
// para turbina, choques, explosiones, adelantamientos, naves que sobrevuelan, cuenta atrás y ambiente de las intros;
// síntesis WebAudio como respaldo mientras cargan o si no están (visor de página única). La música manda: todos los
// efectos van a un bus con compresor, a nivel bajo, y la turbina y el ambiente se apartan un instante bajo cada golpe.
const SFX_DIR = 'sfx/';
const SFX = ['engine', 'impact', 'boom', 'riser', 'go', 'arrival', 'pass-1', 'pass-2', 'pass-3', 'pass-4', 'pass-5', 'ambience'];   // ambience sin el piano de fondo de la grabación (detone en tools/sfx/proc.py, 6 dic 2026)
const LOOP = { engine: [0.1, 2.48], ambience: [0.1, 23.17] };          // zona del bucle (pre/post-roll circular de 0,1 s)
const PASSES = ['pass-1', 'pass-2', 'pass-3', 'pass-4', 'pass-5'];
const rnd = (a, b) => a + Math.random() * (b - a);
export class Audio {
  constructor() {
    this.ctx = null; this.muted = false;
    const get = (k) => { try { return localStorage.getItem(k) !== '0'; } catch (e) { return true; } };
    this.musicOn = get('sarus-music'); this.sfxOn = get('sarus-sfx');
    // volúmenes 0…1 (Ajustes · Sonido). Por defecto algo por debajo del máximo: juntos al 100 % saturaban
    const vol = (k, d) => { try { const v = parseFloat(localStorage.getItem(k)); return isFinite(v) ? Math.max(0, Math.min(1, v)) : d; } catch (e) { return d; } };
    this.musicVol = vol('sarus-music-vol', 0.8); this.sfxVol = vol('sarus-sfx-vol', 0.7);
  }
  sfxGain() { return this.muted || !this.sfxOn ? 0 : 0.55 * this.sfxVol; }
  musicGain() { return 0.5 * this.musicVol; }
  setMusicVol(v) {
    this.musicVol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('sarus-music-vol', String(this.musicVol)); } catch (e) { /* sin almacenamiento */ }
    if (this.track) this.track.volume = this.musicGain();
  }
  setSfxVol(v) {
    this.sfxVol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('sarus-sfx-vol', String(this.sfxVol)); } catch (e) { /* sin almacenamiento */ }
    if (this.master) this.master.gain.setTargetAtTime(this.sfxGain(), this.ctx.currentTime, 0.05);
  }
  setMusicOn(on) {
    this.musicOn = on; try { localStorage.setItem('sarus-music', on ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
    if (this.track) this.track.muted = this.muted || !on;
  }
  setSfxOn(on) {
    this.sfxOn = on; try { localStorage.setItem('sarus-sfx', on ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
    if (this.master) this.master.gain.setTargetAtTime(this.sfxGain(), this.ctx.currentTime, 0.05);
  }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.sfxGain();
    // compresor del bus de efectos: ningún golpe salta por encima de la música
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -26; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.25;
    this.master.connect(comp).connect(c.destination);
    this.bed = c.createGain(); this.bed.connect(this.master);        // turbina + viento + ambiente: se apartan bajo los golpes
    this.buf = {}; this.passLog = []; this.lastT = {};

    // turbina: dos osciladores desafinados → paso bajo
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = 6; this.lp.frequency.value = 400;
    this.engGain = c.createGain(); this.engGain.gain.value = 0;
    this.o1 = c.createOscillator(); this.o1.type = 'sawtooth';
    this.o2 = c.createOscillator(); this.o2.type = 'square';
    this.o3 = c.createOscillator(); this.o3.type = 'sine';
    const g2 = c.createGain(); g2.gain.value = 0.35;
    const g3 = c.createGain(); g3.gain.value = 0.6;
    this.o1.connect(this.lp); this.o2.connect(g2).connect(this.lp); this.o3.connect(g3).connect(this.engGain);
    this.synth = c.createGain(); this.synth.gain.value = 1;          // turbina sintetizada (respaldo): se apaga al cargar la muestra
    this.lp.connect(this.synth).connect(this.engGain); this.engGain.connect(this.bed);
    [this.o1, this.o2, this.o3].forEach((o) => o.start());

    // viento: ruido → paso banda
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    const n = c.createBufferSource(); n.buffer = buf; n.loop = true;
    this.bp = c.createBiquadFilter(); this.bp.type = 'bandpass'; this.bp.Q.value = 0.7;
    this.windGain = c.createGain(); this.windGain.gain.value = 0;
    n.connect(this.bp).connect(this.windGain).connect(this.bed); n.start();

    // ambiente: zumbido grave del valle
    const amb = c.createOscillator(); amb.type = 'sine'; amb.frequency.value = 42;
    this.ambGain = c.createGain(); this.ambGain.gain.value = 0.05;
    amb.connect(this.ambGain).connect(this.synth); amb.start();
    this.ambBus = c.createGain(); this.ambBus.gain.value = 0; this.ambBus.connect(this.bed);
    this.load();
  }

  // Carga perezosa de las muestras (~440 KB en total). Si falla (sin red, visor de página única), sigue la síntesis.
  load() {
    const c = this.ctx;
    const decode = (ab) => new Promise((ok, ko) => { const p = c.decodeAudioData(ab, ok, ko); if (p && p.then) p.then(ok, ko); });
    SFX.forEach((k) => fetch(SFX_DIR + 'sfx-' + k + '.mp3').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then(decode).then((b) => { this.buf[k] = b; if (k === 'engine') this.sampleEngine(); if (k === 'ambience' && this.ambWanted) this.ambience(true); })
      .catch(() => { /* sin muestra: respaldo sintetizado */ }));
  }

  // turbina con la muestra en bucle: el tono y el filtro siguen a la velocidad; el sintetizado se retira
  sampleEngine() {
    const c = this.ctx, t = c.currentTime;
    const s = this.engSrc = c.createBufferSource(); s.buffer = this.buf.engine; s.loop = true;
    [s.loopStart, s.loopEnd] = LOOP.engine;
    this.engLp = c.createBiquadFilter(); this.engLp.type = 'lowpass'; this.engLp.Q.value = 0.9; this.engLp.frequency.value = 500;
    s.connect(this.engLp).connect(this.engGain); s.start(t, LOOP.engine[0] + Math.random() * 2);
    this.synth.gain.setTargetAtTime(0.12, t, 0.4);                  // queda solo un poco de cuerpo grave sintetizado
  }

  // Muestra puntual: gain, rate (tono), pan (−1…1 o [desde, hasta]), lp (Hz), dur del barrido, delay
  play(name, o = {}) {
    const b = this.buf?.[name]; if (!b || !this.ctx) return false;
    const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = o.rate || 1;
    let node = s;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; node = node.connect(f); }
    const g = c.createGain(); g.gain.value = o.gain ?? 0.3; node = node.connect(g);
    if (o.pan != null && c.createStereoPanner) {
      const p = c.createStereoPanner(); const [a, z] = Array.isArray(o.pan) ? o.pan : [o.pan, o.pan];
      p.pan.setValueAtTime(a, t); if (z !== a) p.pan.linearRampToValueAtTime(z, t + (o.dur || b.duration / (o.rate || 1)) * 0.85);
      node = node.connect(p);
    }
    node.connect(o.bus || this.master); s.start(t, o.offset || 0);
    if (o.duck) this.duck(o.duck);
    return true;
  }

  // la cama (turbina, viento, ambiente) se aparta un momento para que el golpe se lea sin subir su volumen
  duck(depth = 0.5, hold = 0.25) {
    if (!this.bed) return;
    const t = this.ctx.currentTime, gg = this.bed.gain;
    gg.cancelScheduledValues(t); gg.setTargetAtTime(1 - depth, t, 0.03); gg.setTargetAtTime(1, t + hold, 0.35);
  }

  // evita repetir: no vuelve a una de las dos últimas pasadas y espacia las llamadas
  pickPass() {
    const free = PASSES.filter((k) => this.buf[k] && !this.passLog.includes(k));
    const k = free.length ? free[(Math.random() * free.length) | 0] : null;
    if (k) { this.passLog.push(k); if (this.passLog.length > 2) this.passLog.shift(); }
    return k;
  }
  gap(key, sec) { const t = this.ctx ? this.ctx.currentTime : 0; if (t - (this.lastT[key] ?? -1e9) < sec) return false; this.lastT[key] = t; return true; }

  // Adelantamiento: up = el jugador gana el puesto (más presente y brillante); si lo pierde, más lejano y apagado
  overtake(up = true) {
    if (!this.ctx || !this.gap('overtake', up ? 2.2 : 3.5)) return;
    const k = this.pickPass(); if (!k) return;
    const side = Math.random() < 0.5 ? -1 : 1;
    this.play(k, up ? { gain: 0.3, rate: rnd(1.02, 1.14), pan: [-0.5 * side, 0.6 * side], lp: 6000, duck: 0.35 }
                    : { gain: 0.17, rate: rnd(0.9, 1.0), pan: [0.5 * side, -0.4 * side], lp: 1800 });
  }

  // Nave ajena a la carrera que sobrevuela la pista: lejana, grave, con barrido estéreo. near 0…1
  flyby(pan = 0, near = 0.5) {
    if (!this.ctx || !this.gap('flyby', rnd(7, 12))) return;
    const k = this.pickPass(); if (!k) return;
    const from = Math.max(-1, Math.min(1, pan)), to = -from * 0.6;
    this.play(k, { gain: 0.08 + near * 0.14, rate: rnd(0.78, 0.95), pan: [from, to], lp: 900 + near * 2200, bus: this.bed });
  }

  // Ambiente de las intros: cama en bucle desde un punto distinto cada vez
  ambience(on) {
    this.ambWanted = on;
    if (!this.ctx || !this.ambBus) return;
    const c = this.ctx, t = c.currentTime;
    if (on) {
      if (!this.buf.ambience) return;                    // se arranca al terminar de cargar
      if (!this.ambSrc) {
        const s = this.ambSrc = c.createBufferSource(); s.buffer = this.buf.ambience; s.loop = true;
        [s.loopStart, s.loopEnd] = LOOP.ambience;
        s.connect(this.ambBus); s.start(t, LOOP.ambience[0] + Math.random() * 20);
      }
      this.ambBus.gain.cancelScheduledValues(t); this.ambBus.gain.setTargetAtTime(0.2, t, 0.8);
    } else if (this.ambSrc) {
      const s = this.ambSrc; this.ambSrc = null;
      this.ambBus.gain.cancelScheduledValues(t); this.ambBus.gain.setTargetAtTime(0, t, 0.9);
      try { s.stop(t + 4.5); } catch (e) { /* ya parada */ }
    }
  }

  // Apertura de cada fase (sustituye al soplo sintetizado)
  arrival() { if (!this.play('arrival', { gain: 0.22, rate: rnd(0.94, 1.04) })) this.whoosh(); }

  // Cuenta atrás: subida tenue que culmina en el GO (≈3 s); GO: golpe grave que acompaña al arranque del tema
  countdown(sec = 3) {
    if (!this.buf?.riser) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = this.buf.riser;
    const g = c.createGain(); g.gain.setValueAtTime(0.02, t); g.gain.exponentialRampToValueAtTime(0.2, t + sec);
    g.gain.setTargetAtTime(0, t + sec + 0.15, 0.25);
    s.connect(g).connect(this.master); s.start(t, Math.max(0, 3.2 - sec)); s.stop(t + sec + 1.6);
  }
  go() { this.play('go', { gain: 0.26, duck: 0.4 }); }

  // Música (Obsidian Perimeter): incrustada en base64 en la versión publicada, archivo aparte en la web
  // name: 'perimeter' (Obsidian Perimeter, tema principal) | 'pursuit' (Obsidian Pursuit, Marte) | 'horizon' (Black Glass Horizon, Phobos y Europa) | 'observatory' (Glass Observatory, Tiphares y Miranda) | 'theorbo' (Theorbo in Motion, CALORIS) | 'velvet' (Velvet Velocity, NUEVA ITAKA) | 'ninth' (Beneath the Ninth, VIRGIL-CTHULHU ABYSS) | 'glacial' (Glacial Pursuit, ÍO)
  music(fromStart = false, name) {
    const want = name || this.trackName || 'perimeter';
    if (this.track && this.trackName !== want) { this.track.pause(); this.track = null; }
    if (!this.track) {
      const el = want === 'perimeter' ? document.getElementById('music-data') : null;
      const FILES = { perimeter: 'music-obsidian-perimeter.mp3', pursuit: 'music-obsidian-pursuit.mp3', horizon: 'music-black-glass-horizon.mp3', observatory: 'music-glass-observatory.mp3', theorbo: 'music-theorbo-in-motion.mp3', velvet: 'music-velvet-velocity.mp3', ninth: 'music-beneath-the-ninth.mp3', glacial: 'music-glacial-pursuit.mp3' };
      const src = el ? 'data:audio/mpeg;base64,' + el.textContent.trim() : (FILES[want] || FILES.perimeter);
      this.track = new window.Audio(src); this.track.loop = true; this.track.volume = this.musicGain();
      this.trackName = want; fromStart = true;
    }
    this.track.muted = this.muted || !this.musicOn;
    if (fromStart) { try { this.track.currentTime = 0; } catch (e) { /* aún sin cargar */ } }
    const p = this.track.play(); if (p && p.catch) p.catch(() => {});
  }

  // Voz de la cabecera (grabación de Dear: limpia, −3 semitonos, eco corto de cabina; tres frases con respiro): entra 1,8 s después del tema
  // y la música se aparta un poco mientras habla. Una vez por sesión; respeta el silencio y el interruptor de música.
  titleVoice(delay = 1.8) {
    if (this.voiceDone) return; this.voiceDone = true;
    const el = document.getElementById('voice-data');
    const v = this.voice = new window.Audio(el ? 'data:audio/mpeg;base64,' + el.textContent.trim() : 'vo-title.mp3');
    v.preload = 'auto';
    const duck = (to, ms) => {                       // rampa suave del volumen de la música
      clearInterval(this.duckT); const tr = this.track; if (!tr) return;
      const from = tr.volume, t0 = performance.now();
      this.duckT = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        if (this.track === tr) tr.volume = from + (to - from) * k;
        if (k >= 1) clearInterval(this.duckT);
      }, 30);
    };
    setTimeout(() => {
      if (this.muted || !this.musicOn) return;
      v.volume = Math.min(1, 0.55 + this.musicVol * 0.45);
      v.onended = () => duck(this.musicGain(), 1200);
      duck(this.musicGain() * 0.45, 400);
      const p = v.play(); if (p && p.catch) p.catch(() => duck(this.musicGain(), 400));
    }, delay * 1000);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.voice && this.muted) this.voice.pause();
    if (this.track) this.track.muted = this.muted || !this.musicOn;
    if (this.master) this.master.gain.setTargetAtTime(this.sfxGain(), this.ctx.currentTime, 0.05);
    return this.muted;
  }

  // Motores fuera (cortinilla de viaje, clasificación) o de vuelta (intro, salida)
  setEngines(on) {
    this.engOn = on;
    if (!on) this.ambience(false);
    if (!this.ctx || on) return;
    const t = this.ctx.currentTime;
    this.engGain.gain.cancelScheduledValues(t); this.engGain.gain.setTargetAtTime(0, t, 0.25);
    this.windGain.gain.cancelScheduledValues(t); this.windGain.gain.setTargetAtTime(0, t, 0.35);
  }

  engine(speed01, throttle, boost, active = true) {
    if (!this.ctx || this.engOn === false) return;
    const t = this.ctx.currentTime;
    const f = 48 + speed01 * 150 + throttle * 12 + boost * 25;
    this.o1.frequency.setTargetAtTime(f, t, 0.08);
    this.o2.frequency.setTargetAtTime(f * 1.503, t, 0.08);
    this.o3.frequency.setTargetAtTime(f * 0.5, t, 0.08);
    this.lp.frequency.setTargetAtTime(260 + speed01 * 1900 + throttle * 500 + boost * 900, t, 0.1);
    if (this.engSrc) {                                  // muestra: más sutil que la síntesis anterior
      this.engSrc.playbackRate.setTargetAtTime(0.72 + speed01 * 0.42 + throttle * 0.06 + boost * 0.08, t, 0.12);
      this.engLp.frequency.setTargetAtTime(320 + speed01 * 1250 + throttle * 250 + boost * 600, t, 0.12);
      this.engGain.gain.setTargetAtTime(active ? 0.06 + throttle * 0.05 + boost * 0.04 : 0.02, t, 0.15);
    } else this.engGain.gain.setTargetAtTime(active ? 0.05 + throttle * 0.05 + boost * 0.03 : 0.015, t, 0.1);
    this.bp.frequency.setTargetAtTime(300 + speed01 * 1600, t, 0.1);
    this.windGain.gain.setTargetAtTime(active ? speed01 * speed01 * 0.11 : 0.025, t, 0.2);
  }

  thud(strength = 1) {
    if (!this.ctx) return;
    if (this.buf.impact) {                               // roces seguidos contra el muro: un golpe cada 0,18 s como mucho
      if (!this.gap('thud', 0.18)) return;
      const k = Math.min(1, strength);
      this.play('impact', { gain: 0.08 + k * 0.3, rate: rnd(0.88, 1.12), lp: 1400 + k * 6000, pan: rnd(-0.25, 0.25), duck: 0.3 + k * 0.3 });
      return;
    }
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    const g = c.createGain(); g.gain.setValueAtTime(Math.min(0.6, 0.15 + strength * 0.4), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    s.connect(f).connect(g).connect(this.master); s.start(t); s.stop(t + 0.4);
  }

  beep(high = false) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = high ? 1320 : 660;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (high ? 0.7 : 0.25));
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.8);
  }

  chime(red = false) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    (red ? [440, 330] : [880, 1320, 1760]).forEach((f, i) => {
      const o = c.createOscillator(); o.type = red ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      const g = c.createGain(); const t0 = t + i * 0.05;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(red ? 0.08 : 0.12, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      o.connect(g).connect(this.master); o.start(t0); o.stop(t0 + 0.4);
    });
  }

  // Toma de energía verde (boost): carga tecnológica corta. Siseo filtrado que sube, zumbido digital que acelera
  // y un doble clic de cierre. Sin notas ni arpegio; ~0,26 s y discreto bajo la música.
  charge() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, out = this.fx || this.master;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3.5;
    bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(5200, t + 0.16);
    const ng = c.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.13, t + 0.05); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    s.connect(bp).connect(ng).connect(out); s.start(t); s.stop(t + 0.25);
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.15);
    const m = c.createOscillator(); m.type = 'square'; m.frequency.setValueAtTime(38, t); m.frequency.exponentialRampToValueAtTime(110, t + 0.15);
    const mg = c.createGain(); mg.gain.value = 0.5; const og = c.createGain(); og.gain.value = 0.5;
    m.connect(mg).connect(og.gain);                                       // pulsos de carga que se aceleran
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4; lp.frequency.setValueAtTime(600, t); lp.frequency.exponentialRampToValueAtTime(2600, t + 0.16);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.04); g.gain.setValueAtTime(0.09, t + 0.14); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o.connect(og).connect(lp).connect(g).connect(out); o.start(t); m.start(t); o.stop(t + 0.26); m.stop(t + 0.26);
    for (const [dt, f, a] of [[0.17, 3200, 0.06], [0.215, 2400, 0.045]]) {   // doble clic de cierre
      const k = c.createBufferSource(); k.buffer = this.noiseBuf;
      const hp = c.createBiquadFilter(); hp.type = 'bandpass'; hp.Q.value = 6; hp.frequency.value = f;
      const kg = c.createGain(); kg.gain.setValueAtTime(a, t + dt); kg.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.025);
      k.connect(hp).connect(kg).connect(out); k.start(t + dt); k.stop(t + dt + 0.03);
    }
  }

  // anillo: barrido cristalino ascendente + soplo de aire filtrado
  ring() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    [523, 784, 1046, 1568, 2093].forEach((f, i) => {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, t + i * 0.04); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + i * 0.04 + 0.5);
      const g = c.createGain(); const t0 = t + i * 0.04;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.07, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.8);
      o.connect(g).connect(this.master); o.start(t0); o.stop(t0 + 0.85);
    });
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(5000, t + 0.45);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    s.connect(f).connect(g).connect(this.master); s.start(t); s.stop(t + 0.65);
  }

  launch() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(400, t + 0.5);
    const g = c.createGain(); g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    s.connect(f).connect(g).connect(this.master); s.start(t); s.stop(t + 0.7);
  }

  boom(strength = 1) {
    if (!this.ctx) return;
    if (this.buf.boom) {                                 // lejos: más grave y apagada
      const k = Math.min(1, strength);
      this.play('boom', { gain: 0.1 + k * 0.32, rate: rnd(0.82, 1.05), lp: 700 + k * 7000, pan: rnd(-0.35, 0.35), duck: 0.25 + k * 0.35 });
      return;
    }
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(90, t + 0.9);
    const g = c.createGain(); g.gain.setValueAtTime(0.5 * strength, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    s.connect(f).connect(g).connect(this.master); s.start(t); s.stop(t + 1.2);
  }

  whoosh() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.6);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    s.connect(f).connect(g).connect(this.master); s.start(t); s.stop(t + 1);
  }
}
