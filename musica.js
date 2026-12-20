// Música de fondo: "Jingle Bells" (James Lord Pierpont, 1857, dominio público) en swing suave de los 50:
// vientos cálidos en la melodía, cuerdas de fondo, contrabajo, escobillas, cascabeles y una chimenea.
// Se genera aquí mismo, sin archivos de audio.

const BPM = 118, PULSO = 60 / BPM;

// [nota, pulsos]; cada compás suma 4
const MELODIA = [
  // estrofa
  ["D4", 1], ["B4", 1], ["A4", 1], ["G4", 1], ["D4", 3], ["D4", .5], ["D4", .5],
  ["D4", 1], ["B4", 1], ["A4", 1], ["G4", 1], ["E4", 4],
  ["E4", 1], ["C5", 1], ["B4", 1], ["A4", 1], ["F#4", 4],
  ["D5", 1], ["D5", 1], ["C5", 1], ["A4", 1], ["B4", 4],
  ["D4", 1], ["B4", 1], ["A4", 1], ["G4", 1], ["D4", 4],
  ["D4", 1], ["B4", 1], ["A4", 1], ["G4", 1], ["E4", 3], ["E4", 1],
  ["E4", 1], ["C5", 1], ["B4", 1], ["A4", 1], ["D5", 1], ["D5", 1], ["D5", 1], ["D5", 1],
  ["E5", 1], ["D5", 1], ["C5", 1], ["A4", 1], ["G4", 2], ["D5", 2],
  // coro
  ["B4", 1], ["B4", 1], ["B4", 2], ["B4", 1], ["B4", 1], ["B4", 2],
  ["B4", 1], ["D5", 1], ["G4", 1.5], ["A4", .5], ["B4", 4],
  ["C5", 1], ["C5", 1], ["C5", 1.5], ["C5", .5], ["C5", 1], ["B4", 1], ["B4", 1], ["B4", .5], ["B4", .5],
  ["B4", 1], ["A4", 1], ["A4", 1], ["B4", 1], ["A4", 2], ["D5", 2],
  ["B4", 1], ["B4", 1], ["B4", 2], ["B4", 1], ["B4", 1], ["B4", 2],
  ["B4", 1], ["D5", 1], ["G4", 1.5], ["A4", .5], ["B4", 4],
  ["C5", 1], ["C5", 1], ["C5", 1.5], ["C5", .5], ["C5", 1], ["B4", 1], ["B4", 1], ["B4", .5], ["B4", .5],
  ["D5", 1], ["D5", 1], ["C5", 1], ["A4", 1], ["G4", 4]
];
// un acorde por compás
const ACORDES = [
  "G", "G", "G", "C", "Am7", "D7", "D7", "G",
  "G", "G", "G", "C", "Am7", "D7", "Am7", "G",
  "G", "G", "G", "G7", "C", "G", "A7", "D7",
  "G", "G", "G", "G7", "C", "G", "D7", "G"
];
// voces de las cuerdas y [raíz, tercera, quinta] del contrabajo
const VOCES = {
  G: ["B3", "D4", "E4", "G4"], G7: ["B3", "D4", "F4", "G4"], C: ["E3", "G3", "A3", "C4"],
  Am7: ["A3", "C4", "E4", "G4"], D7: ["A3", "C4", "D4", "F#4"], A7: ["A3", "C#4", "E4", "G4"]
};
const BAJO = { G: ["G2", "B2", "D3"], G7: ["G2", "B2", "D3"], C: ["C3", "E3", "G2"], Am7: ["A2", "C3", "E3"], D7: ["D3", "F#2", "A2"], A7: ["A2", "C#3", "E3"] };
const COMPASES = ACORDES.length, VUELTA = COMPASES * 4 * PULSO;

const hz = n => { const i = "C C# D D# E F F# G G# A A# B".split(" ").indexOf(n.slice(0, -1)); return 440 * 2 ** ((i - 9) / 12 + (+n.slice(-1) - 4)); };
const swing = b => (b % 1 === 0.5 ? b + 1 / 6 : b);   // las corcheas a contratiempo caen tarde, como en el swing

export function crearMusica() {
  let ctx, salida, siguiente = 0, temporizador = null, ruido;

  function preparar() {
    ctx = new AudioContext();
    // cadena final: un poco de saturación y sin agudos de más, como un disco viejo
    salida = ctx.createGain(); salida.gain.value = 0;
    const sat = ctx.createWaveShaper(), curva = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curva[i] = Math.tanh(1.4 * x) / Math.tanh(1.4); }
    sat.curve = curva;
    const tibio = ctx.createBiquadFilter(); tibio.type = "lowpass"; tibio.frequency.value = 6500;
    salida.connect(sat); sat.connect(tibio); tibio.connect(ctx.destination);
    // sala
    const eco = ctx.createConvolver(), largo = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, largo, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < largo; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / largo) ** 4; }
    eco.buffer = ir;
    const mojado = ctx.createGain(); mojado.gain.value = 0.22;
    salida.connect(eco); eco.connect(mojado); mojado.connect(tibio);
    // ruido blanco para escobillas y cascabeles
    ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const r = ruido.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
    chimenea();
  }

  function chimenea() {   // rumor grave del fuego y chasquidos de leña, en bucle
    const seg = 7, b = ctx.createBuffer(1, ctx.sampleRate * seg, ctx.sampleRate), d = b.getChannelData(0);
    let marron = 0, chispa = 0;
    for (let i = 0; i < d.length; i++) {
      marron = (marron + (Math.random() * 2 - 1) * 0.02) * 0.995;
      if (Math.random() < 0.00025) chispa = (Math.random() < 0.2 ? 0.7 : 0.3) * (Math.random() < 0.5 ? 1 : -1);
      chispa *= 0.985;
      d[i] = marron * 0.6 + chispa * (Math.random() * 2 - 1);
    }
    const f = ctx.createBufferSource(); f.buffer = b; f.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200;
    const vol = ctx.createGain(); vol.gain.value = 0.16;
    f.connect(lp); lp.connect(vol); vol.connect(salida); f.start();
  }

  function viento(t, f, dur) {   // sección de clarinetes y saxos: cuadrada suave con vibrato que llega tarde
    const g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 1900; lp.Q.value = 0.5;
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    vib.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.005, t + Math.min(dur, 0.6));
    vib.connect(vg);
    for (const [tipo, desafina, v] of [["square", 0, 0.045], ["sawtooth", 6, 0.03], ["triangle", -5, 0.05]]) {
      const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = desafina;
      vg.connect(o.frequency);
      const og = ctx.createGain(); og.gain.value = v; o.connect(og); og.connect(lp);
      o.start(t); o.stop(t + dur + 0.2);
    }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.05); g.gain.setValueAtTime(1, t + dur * 0.9); g.gain.linearRampToValueAtTime(0, t + dur + 0.15);
    lp.connect(g); g.connect(salida); vib.start(t); vib.stop(t + dur + 0.2);
  }
  function cuerda(t, f, dur) {   // cuerdas: sierras desafinadas, filtradas y lentas
    const g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 1100;
    for (const d of [-8, 0, 9]) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.6); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.35); g.gain.setValueAtTime(0.012, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.5);
    lp.connect(g); g.connect(salida);
  }
  function contrabajo(t, f) {   // pulsado, redondo y corto
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = "triangle"; o.frequency.value = f; o2.frequency.value = f;
    lp.type = "lowpass"; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(250, t + 0.3);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.32, t + 0.012); g.gain.exponentialRampToValueAtTime(0.06, t + 0.35); g.gain.linearRampToValueAtTime(0, t + PULSO * 0.95);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(salida);
    o.start(t); o2.start(t); o.stop(t + PULSO); o2.stop(t + PULSO);
  }
  function golpeRuido(t, dur, v, tipo, frec, q = 0.7) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruido; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    f.type = tipo; f.frequency.value = frec; f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.03, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(salida); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  function vuelta(t0) {
    // melodía con swing; cada nota dura hasta la siguiente
    const inicios = []; let b = 0;
    for (const [, p] of MELODIA) { inicios.push(swing(b)); b += p; }
    MELODIA.forEach(([n], i) => { const fin = i + 1 < inicios.length ? inicios[i + 1] : b; viento(t0 + inicios[i] * PULSO, hz(n), (fin - inicios[i]) * PULSO * 0.94); });
    ACORDES.forEach((a, c) => {
      const tc = t0 + c * 4 * PULSO, sig = BAJO[ACORDES[(c + 1) % COMPASES]][0];
      for (const n of VOCES[a]) cuerda(tc, hz(n), 4 * PULSO);
      // contrabajo caminando: raíz, tercera, quinta y un paso cromático hacia el siguiente acorde
      const [r, t3, q5] = BAJO[a].map(hz);
      [r, t3, q5, hz(sig) * 2 ** (-1 / 12)].forEach((f, k) => contrabajo(tc + k * PULSO, f));
      for (let k = 0; k < 4; k++) {
        const tp = tc + k * PULSO;
        golpeRuido(tp, PULSO * 0.9, k % 2 ? 0.05 : 0.03, "bandpass", 2200, 0.4);          // escobilla que barre
        if (k % 2) golpeRuido(tp, 0.12, 0.08, "bandpass", 1800, 1.2);                       // toque en 2 y 4
        golpeRuido(tp, 0.09, 0.035, "highpass", 7000);                                       // cascabeles
        golpeRuido(tp + (2 / 3) * PULSO, 0.07, 0.022, "highpass", 7500);
      }
    });
  }
  function programar() {   // agenda la siguiente vuelta un poco antes de que acabe la actual
    while (siguiente < ctx.currentTime + 1) { vuelta(siguiente); siguiente += VUELTA; }
    temporizador = setTimeout(programar, 500);
  }

  return {
    get sonando() { return temporizador !== null; },
    iniciar() {
      if (!ctx) preparar();
      ctx.resume();
      if (temporizador === null) { siguiente = Math.max(siguiente, ctx.currentTime + 0.4); programar(); }
      salida.gain.cancelScheduledValues(ctx.currentTime);
      salida.gain.setTargetAtTime(0.9, ctx.currentTime, 0.8);
    },
    pausar() {
      if (!ctx || temporizador === null) return;
      clearTimeout(temporizador); temporizador = null;
      salida.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      // las notas ya agendadas no se pueden quitar una por una: se cierra todo y al volver empieza de nuevo
      const viejo = ctx;
      setTimeout(() => { if (temporizador === null && ctx === viejo) { ctx.close(); ctx = null; siguiente = 0; } }, 1500);
    }
  };
}
