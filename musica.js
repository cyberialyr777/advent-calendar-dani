// Música de fondo: "Noche de paz" (Franz Gruber, 1818, dominio público) como cajita musical,
// con acordes suaves y el crujido de un vinilo. Se genera aquí mismo, sin archivos de audio.

// [nota, duración en corcheas]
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
// un acorde por compás (6 corcheas)
const ACORDES = ["C", "C", "C", "C", "G", "G", "C", "C", "F", "C", "C", "C", "F", "C", "C", "C", "G", "G7", "C", "C", "C", "G", "C", "C"];
const NOTAS_ACORDE = { C: ["C3", "G3", "E4"], F: ["F2", "C3", "A3"], G: ["G2", "D3", "B3"], G7: ["G2", "F3", "B3"] };
const CORCHEA = 0.34, VUELTA = 24 * 6 * CORCHEA + 3;

const hz = n => { const i = "C C# D D# E F F# G G# A A# B".split(" ").indexOf(n.slice(0, -1)); return 440 * 2 ** ((i - 9) / 12 + (+n.slice(-1) - 4)); };

export function crearMusica() {
  let ctx, salida, siguiente = 0, temporizador = null, crujido;

  function preparar() {
    ctx = new AudioContext();
    salida = ctx.createGain(); salida.gain.value = 0;
    // eco de sala hecho con ruido que se apaga
    const eco = ctx.createConvolver(), largo = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, largo, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < largo; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / largo) ** 3; }
    eco.buffer = ir;
    const mojado = ctx.createGain(); mojado.gain.value = 0.35;
    salida.connect(ctx.destination); salida.connect(eco); eco.connect(mojado); mojado.connect(ctx.destination);
    // crujido de vinilo: chasquidos sueltos sobre un siseo muy bajo
    const seg = 4, b = ctx.createBuffer(1, ctx.sampleRate * seg, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.012 + (Math.random() < 0.0004 ? (Math.random() * 2 - 1) * 0.5 : 0);
    crujido = ctx.createBufferSource(); crujido.buffer = b; crujido.loop = true;
    const filtro = ctx.createBiquadFilter(); filtro.type = "bandpass"; filtro.frequency.value = 2600; filtro.Q.value = 0.6;
    const vol = ctx.createGain(); vol.gain.value = 0.5;
    crujido.connect(filtro); filtro.connect(vol); vol.connect(salida); crujido.start();
  }

  function campanita(t, f, v) {   // cajita musical: tono puro con un armónico brillante que se apaga rápido
    for (const [mult, amp, caida] of [[1, 1, 1.6], [3.01, 0.18, 0.35], [5.2, 0.06, 0.15]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f * mult;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * amp, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + caida);
      o.connect(g); g.connect(salida); o.start(t); o.stop(t + caida + 0.05);
    }
  }
  function colchon(t, f, dur) {   // acorde de fondo, entra y sale despacio
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.035, t + 0.6); g.gain.linearRampToValueAtTime(0, t + dur + 0.4);
    o.connect(g); g.connect(salida); o.start(t); o.stop(t + dur + 0.5);
  }
  function vuelta(t0) {
    let t = t0;
    for (const [n, c] of MELODIA) { campanita(t, hz(n), 0.22); t += c * CORCHEA; }
    ACORDES.forEach((a, i) => {
      const t1 = t0 + i * 6 * CORCHEA;
      for (const n of NOTAS_ACORDE[a]) colchon(t1, hz(n), 6 * CORCHEA);
      campanita(t1 + 3 * CORCHEA, hz(NOTAS_ACORDE[a][1]) * 2, 0.06);   // un toque suave a medio compás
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
