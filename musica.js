// Música de fondo: "Noche de paz" (Franz Gruber, 1818, dominio público) como balada de piano de los 50,
// en 12/8 con acordes en tresillo, sonando como un disco viejo, con viento afuera y una chimenea.
// Piano: Salamander Grand Piano V3 de Alexander Holm, licencia CC BY 3.0
// (creativecommons.org/licenses/by/3.0), recortado a mono y 5 segundos por nota.

const CORCHEA = 0.33;
// [nota, corcheas]; cada compás de la canción (3/4) son 6 corcheas = medio compás de 12/8
const MELODIA = [
  ["G4", 3], ["A4", 1], ["G4", 2], ["E4", 6],
  ["G4", 3], ["A4", 1], ["G4", 2], ["E4", 6],
  ["D5", 4], ["D5", 2], ["B4", 6],
  ["C5", 4], ["C5", 2], ["G4", 6],
  ["A4", 4], ["A4", 2], ["C5", 3], ["B4", 1], ["A4", 2],
  ["G4", 3], ["A4", 1], ["G4", 2], ["E4", 6],
  ["A4", 4], ["A4", 2], ["C5", 3], ["B4", 1], ["A4", 2],
  ["G4", 3], ["A4", 1], ["G4", 2], ["E4", 6],
  ["D5", 4], ["D5", 2], ["F5", 3], ["D5", 1], ["B4", 2],
  ["C5", 6], ["E5", 6],
  ["C5", 3], ["G4", 1], ["E4", 2], ["G4", 3], ["F4", 1], ["D4", 2],
  ["C4", 12]
];
const ACORDES = ["C", "C", "C", "C", "G", "G", "C", "C", "F", "C", "C", "A7", "Dm", "C", "C", "C", "G", "G7", "C", "C6", "C", "G7", "C", "C6"];
const VOCES = {   // mano derecha (acordes en tresillo) y [raíz, quinta] del bajo
  C: [["E3", "G3", "C4"], ["C2", "G2"]], C6: [["E3", "A3", "C4"], ["C2", "G2"]], F: [["F3", "A3", "C4"], ["F2", "C3"]],
  G: [["D3", "G3", "B3"], ["G2", "D3"]], G7: [["D3", "F3", "B3"], ["G2", "D3"]],
  A7: [["E3", "G3", "C#4"], ["A2", "E3"]], Dm: [["D3", "F3", "A3"], ["D2", "A2"]]
};
const VUELTA = ACORDES.length * 6 * CORCHEA + 2;

const MUESTRAS = ["C2", "D#2", "F#2", "A2", "C3", "D#3", "F#3", "A3", "C4", "D#4", "F#4", "A4", "C5", "D#5", "F#5", "A5", "C6"];
const semitono = n => "C C# D D# E F F# G G# A A# B".split(" ").indexOf(n.slice(0, -1)) + 12 * +n.slice(-1);

export function crearMusica(carpeta = "audios/piano/") {
  let ctx, salida, disco, siguiente = 0, temporizador = null, ruido, piano = null;

  function preparar() {
    // en iPhone, que suene como música aunque el teléfono esté en silencio
    if (navigator.audioSession) try { navigator.audioSession.type = "playback"; } catch {}
    ctx = new AudioContext();
    // todo pasa por un "tocadiscos": sin graves ni agudos de más, un poco saturado
    salida = ctx.createGain(); salida.gain.value = 0;
    disco = ctx.createGain();
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 110;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 4200; lp.Q.value = 0.9;
    const sat = ctx.createWaveShaper(), curva = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curva[i] = Math.tanh(1.6 * x) / Math.tanh(1.6); }
    sat.curve = curva;
    const eco = ctx.createConvolver(), largo = ctx.sampleRate * 1.8, ir = ctx.createBuffer(2, largo, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < largo; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / largo) ** 4; }
    eco.buffer = ir;
    const mojado = ctx.createGain(); mojado.gain.value = 0.25;
    disco.connect(eco); eco.connect(mojado); mojado.connect(hp); disco.connect(hp);
    hp.connect(lp); lp.connect(sat); sat.connect(salida); salida.connect(ctx.destination);

    ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const r = ruido.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
    crujido(); chimenea(); viento();

    piano = Promise.all(MUESTRAS.map(n => fetch(carpeta + n.replace("#", "s") + ".mp3")
      .then(x => x.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(buf => [semitono(n), buf])))
      .catch(() => null);
  }

  function bucle(seg, llenar, destino, vol, ...filtros) {
    const b = ctx.createBuffer(1, ctx.sampleRate * seg, ctx.sampleRate); llenar(b.getChannelData(0));
    const s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
    const g = ctx.createGain(); g.gain.value = vol;
    let n = s; for (const f of filtros) { n.connect(f); n = f; }
    n.connect(g); g.connect(destino); s.start();
    return g;
  }
  function filtro(tipo, frec, q = 0.7) { const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = frec; f.Q.value = q; return f; }

  function crujido() {   // la aguja sobre el vinilo: siseo y chasquidos
    bucle(5, d => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.015 + (Math.random() < 0.0005 ? (Math.random() * 2 - 1) * 0.6 : 0); },
      disco, 0.55, filtro("bandpass", 2500, 0.5));
  }
  function chimenea() {   // rumor del fuego y leña que truena (fuera del disco, en el cuarto)
    bucle(9, d => {
      let marron = 0, chispa = 0;
      for (let i = 0; i < d.length; i++) {
        marron = (marron + (Math.random() * 2 - 1) * 0.02) * 0.996;
        if (Math.random() < 0.0002) chispa = (Math.random() < 0.25 ? 0.8 : 0.3) * (Math.random() < 0.5 ? 1 : -1);
        chispa *= 0.982;
        d[i] = marron * 0.7 + chispa * (Math.random() * 2 - 1);
      }
    }, salida, 0.13, filtro("lowpass", 2800));
  }
  function viento() {   // tormenta de nieve afuera: ráfagas lentas que suben y bajan
    const bp = filtro("bandpass", 500, 1.4);
    const g = bucle(6, d => { let m = 0; for (let i = 0; i < d.length; i++) { m = m * 0.97 + (Math.random() * 2 - 1) * 0.3; d[i] = m; } }, salida, 0.0, bp);
    const ondas = [[0.07, 280, bp.frequency], [0.045, 0.05, g.gain]];
    g.gain.value = 0.07; bp.frequency.value = 520;
    for (const [frec, prof, param] of ondas) { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = frec; og.gain.value = prof; o.connect(og); og.connect(param); o.start(); }
  }

  function tecla(muestras, t, nota, vel, dur) {
    const st = semitono(nota); let mejor = muestras[0];
    for (const m of muestras) if (Math.abs(m[0] - st) < Math.abs(mejor[0] - st)) mejor = m;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = mejor[1]; s.playbackRate.value = 2 ** ((st - mejor[0]) / 12);
    g.gain.setValueAtTime(vel, t); g.gain.setValueAtTime(vel, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.35);
    s.connect(g); g.connect(disco); s.start(t); s.stop(t + dur + 0.4);
  }
  function escobilla(t, v) {
    const s = ctx.createBufferSource(), f = filtro("bandpass", 2000, 0.6), g = ctx.createGain();
    s.buffer = ruido; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    s.connect(f); f.connect(g); g.connect(disco); s.start(t, Math.random()); s.stop(t + 0.4);
  }

  function vuelta(m, t0) {
    let t = t0;   // melodía en octavas, como se tocaba en las baladas de piano
    for (const [n, c] of MELODIA) {
      const dur = c * CORCHEA, oct = n.slice(0, -1) + (+n.slice(-1) - 1);
      tecla(m, t, n, 0.55, dur); tecla(m, t, oct, 0.3, dur);
      t += dur;
    }
    ACORDES.forEach((a, i) => {
      const tc = t0 + i * 6 * CORCHEA, [mano, [raiz, quinta]] = VOCES[a];
      for (let k = 0; k < 6; k++) for (const n of mano) tecla(m, tc + k * CORCHEA + (k % 3 ? 0.012 : 0), n, k % 3 ? 0.07 : 0.11, CORCHEA * 0.9);
      tecla(m, tc, raiz, 0.4, 3 * CORCHEA); tecla(m, tc + 3 * CORCHEA, quinta, 0.32, 3 * CORCHEA);
      escobilla(tc + 3 * CORCHEA, i % 2 ? 0.05 : 0.03);   // golpe suave en el 2 y el 4 del 12/8
    });
  }
  function programar(m) {
    while (siguiente < ctx.currentTime + 1) { vuelta(m, siguiente); siguiente += VUELTA; }
    temporizador = setTimeout(() => programar(m), 500);
  }

  return {
    get sonando() { return temporizador !== null; },
    async iniciar() {
      if (!ctx) preparar();
      ctx.resume();
      salida.gain.cancelScheduledValues(ctx.currentTime);
      salida.gain.setTargetAtTime(0.6, ctx.currentTime, 0.8);
      if (temporizador !== null) return;
      temporizador = 0;   // marcado como sonando mientras cargan las notas del piano
      const m = await piano;
      if (!m || temporizador === null) return;
      siguiente = Math.max(siguiente, ctx.currentTime + 0.6);
      programar(m);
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
