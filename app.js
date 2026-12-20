// Calendario de Adviento de discos: una pared con un disco por día.
// Al elegir uno, el disco sale de su funda, va al tocadiscos, suena y se abren sus notas.
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";
import { EffectComposer } from "./vendor/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/postprocessing/OutputPass.js";
import { REGALOS, FIRMA, PARA } from "./contenido.js?v=202612202239";
import { crearMusica } from "./musica.js?v=202612202239";

await Promise.all(['500 80px Bodoni', 'italic 80px Bodoni', '80px "Pirata One"', '600 20px Figtree', '20px Figtree'].map(f => document.fonts.load(f)));

/* ---------- Fechas y lo ya abierto ---------- */
const DIAS = Array.from({ length: 18 }, (_, i) => i + 8);
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const conPrueba = location.hash === "#prueba";
document.documentElement.classList.toggle("con-prueba", conPrueba);
function diaMexico() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City", year: "numeric", month: "numeric", day: "numeric" })
    .formatToParts(new Date()).map(x => [x.type, +x.value]));
  if (p.year > 2026 || (p.year === 2026 && p.month === 12 && p.day > 25)) return 25;
  return p.year === 2026 && p.month === 12 ? p.day : 0;
}
let hoy = Math.max(diaMexico(), conPrueba ? 8 : 0);
const fecha = d => new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long" }).format(new Date(2026, 11, d));
const fechaCorta = d => `${d} dic`;
let vistos = new Set();
try { vistos = new Set(JSON.parse(localStorage.getItem("dani-discos") || "[]")); } catch {}
const guardar = () => { try { localStorage.setItem("dani-discos", JSON.stringify([...vistos])); } catch {} };

/* ---------- Motor ---------- */
const lienzo = document.getElementById("escena");
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const escena = new THREE.Scene();
escena.background = new THREE.Color(0x0f0b09);
escena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.12;
const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(escena, camara));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.6, 0.55, 0.85));
composer.addPass(new OutputPass());

const lienzoTex = (w, h, dibujar) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; dibujar(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const tramo = (p, a, b) => ease((p - a) / (b - a));
const acercar = (a, b, dt, v = 5) => a + (b - a) * (quieto ? 1 : Math.min(dt * v, 1));

/* ---------- Materiales ---------- */
const veta = lienzoTex(512, 512, (g, w, h) => {
  g.fillStyle = "#8a8a8a"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(${Math.random() < .5 ? "0,0,0" : "255,255,255"},${0.03 + Math.random() * 0.08})`; g.lineWidth = 1 + Math.random() * 3;
    const y = Math.random() * h; g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 6);
    g.stroke();
  }
});
veta.wrapS = veta.wrapT = THREE.RepeatWrapping; veta.colorSpace = THREE.NoColorSpace;
const nogal = new THREE.MeshPhysicalMaterial({ color: 0x3a2418, map: veta, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 });
const pared = new THREE.MeshStandardMaterial({ color: 0x241c18, roughness: 0.95 });
const piso = new THREE.MeshStandardMaterial({ color: 0x0e0907, map: veta, roughness: 0.5 });
const metal = new THREE.MeshStandardMaterial({ color: 0xd9d4cb, metalness: 1, roughness: 0.3 });
const laton = new THREE.MeshStandardMaterial({ color: 0xc9a05a, metalness: 1, roughness: 0.28 });
const negro = new THREE.MeshPhysicalMaterial({ color: 0x0d0b0a, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.25 });
const hueso = new THREE.MeshStandardMaterial({ color: 0xece5d8, roughness: 0.6 });

/* ---------- Sala ---------- */
const suelo = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), piso);
suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; escena.add(suelo);
const muro = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), pared); muro.position.set(0, 7, -0.35); muro.receiveShadow = true; escena.add(muro);

// Ventana con nieve, a la izquierda
const VX = -6.5, VY = 3.4, VW = 1.5, VH = 3.4;
const noche = new THREE.Mesh(new THREE.PlaneGeometry(VW, VH), new THREE.MeshBasicMaterial({ toneMapped: false, map: lienzoTex(64, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0b1426"); gr.addColorStop(.75, "#22314f"); gr.addColorStop(1, "#5b6c8c"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}) }));
noche.position.set(VX, VY, -0.34); escena.add(noche);
for (const [x, y, w, h] of [[0, VH / 2, VW + 0.16, 0.08], [0, -VH / 2, VW + 0.3, 0.1], [-VW / 2, 0, 0.08, VH], [VW / 2, 0, 0.08, VH], [0, 0, 0.04, VH], [0, VH * 0.15, VW, 0.04]]) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), hueso); b.position.set(VX + x, VY + y, -0.3); escena.add(b);
}
const NV = 160, posV = new Float32Array(NV * 3);
for (let i = 0; i < NV; i++) posV.set([VX + (Math.random() - .5) * VW, VY + (Math.random() - .5) * VH, -0.33], i * 3);
const geoV = new THREE.BufferGeometry(); geoV.setAttribute("position", new THREE.BufferAttribute(posV, 3));
const copo = lienzoTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "#fff"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
escena.add(new THREE.Points(geoV, new THREE.PointsMaterial({ size: 0.04, map: copo, transparent: true, depthWrite: false })));

/* ---------- Luces ---------- */
escena.add(new THREE.HemisphereLight(0xffe2c4, 0x140c08, 0.18));
const focoPared = new THREE.SpotLight(0xffd6a6, 0, 22, 0.55, 0.75, 1.6);
focoPared.position.set(1.5, 9, 7); focoPared.target.position.set(0, 3, 0); focoPared.castShadow = true; focoPared.shadow.mapSize.set(2048, 2048); focoPared.shadow.bias = -0.0004;
escena.add(focoPared, focoPared.target);
const lampara = new THREE.PointLight(0xffb978, 0, 5, 1.8); lampara.position.set(0.6, 2.5, 3.1); escena.add(lampara);
const frio = new THREE.PointLight(0x8fb0ff, 0, 6, 1.6); frio.position.set(VX + 0.3, VY, 0.6); escena.add(frio);

/* ---------- Mueble de discos ---------- */
const vertical = innerWidth / innerHeight < 0.85;   // en celular la pared va de 3 × 6
const COLS = vertical ? 3 : 6, FILAS = vertical ? 6 : 3, TABLA = 0.07, CELDA_W = 1.26, CELDA_H = 1.3, FONDO = 0.55;
const MW = COLS * CELDA_W + (COLS + 1) * TABLA, MH = FILAS * CELDA_H + (FILAS + 1) * TABLA, M_Y0 = 0.5;
focoPared.target.position.y = M_Y0 + MH / 2;
const mueble = new THREE.Group(); escena.add(mueble);
const tabla = (w, h, d, x, y, z) => { const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), nogal); t.position.set(x, y, z); t.castShadow = t.receiveShadow = true; mueble.add(t); };
for (let c = 0; c <= COLS; c++) tabla(TABLA, MH, FONDO, -MW / 2 + TABLA / 2 + c * (CELDA_W + TABLA), M_Y0 + MH / 2, 0);
for (let f = 0; f <= FILAS; f++) tabla(MW, TABLA, FONDO, 0, M_Y0 + TABLA / 2 + f * (CELDA_H + TABLA), 0);
tabla(MW, MH, 0.03, 0, M_Y0 + MH / 2, -FONDO / 2);
tabla(MW - 0.2, M_Y0, FONDO - 0.1, 0, M_Y0 / 2, 0);   // zoclo

/* ---------- Portadas: una serie diseñada como colección ---------- */
const PALETAS = [
  { fondo: "#6e1423", tinta: "#ece5d8", acento: "#e9b9a6" },
  { fondo: "#ece5d8", tinta: "#17110e", acento: "#6e1423" },
  { fondo: "#17110e", tinta: "#ece5d8", acento: "#c9a05a" },
  { fondo: "#1e3a2f", tinta: "#ece5d8", acento: "#c9a05a" },
  { fondo: "#c9a05a", tinta: "#17110e", acento: "#6e1423" }
];
const estiloDe = d => (d - 6) % 5, paletaDe = d => PALETAS[((d - 6) * 3 + 1) % 5];
function dibujarPortada(g, d, bloqueado) {
  const S = 512, pal = paletaDe(d), num = String(d);
  g.fillStyle = pal.fondo; g.fillRect(0, 0, S, S);
  g.textBaseline = "alphabetic";
  const chico = (t, x, y, alin = "left", peso = "600") => { g.font = `${peso} 19px Figtree`; g.textAlign = alin; g.fillStyle = pal.tinta; g.fillText(t, x, y); };
  switch (estiloDe(d)) {
    case 0:   // número enorme recortado
      g.font = "500 470px Bodoni"; g.fillStyle = pal.tinta; g.textAlign = "right"; g.fillText(num, S + 30, S + 70);
      chico("Diciembre", 34, 52); chico(`Para ${PARA}`, 34, 76, "left", "400"); break;
    case 1:   // anillos concéntricos, como surcos
      g.strokeStyle = pal.acento; g.lineWidth = 2;
      for (let r = 30; r < 240; r += 15) { g.beginPath(); g.arc(S * .56, S * .42, r, 0, 7); g.stroke(); }
      g.font = "italic 150px Bodoni"; g.fillStyle = pal.tinta; g.textAlign = "left"; g.fillText(num, 30, S - 34);
      chico("Diciembre", S - 34, S - 40, "right"); break;
    case 2:   // sol o luna sobre el horizonte
      g.fillStyle = pal.acento; g.beginPath(); g.arc(S * .62, S * .44, 140, 0, 7); g.fill();
      g.fillStyle = pal.fondo; g.fillRect(0, S * .56, S, S);
      g.fillStyle = pal.tinta; g.fillRect(34, S * .56, S - 68, 2);
      g.font = "500 190px Bodoni"; g.textAlign = "left"; g.fillText(num, 28, S - 30);
      chico("Diciembre", 34, 52); break;
    case 3:   // diagonal
      g.fillStyle = pal.acento; g.beginPath(); g.moveTo(S, S * .18); g.lineTo(S, S); g.lineTo(S * .1, S); g.fill();
      g.font = "500 250px Bodoni"; g.fillStyle = pal.fondo; g.textAlign = "right"; g.fillText(num, S - 30, S - 36);
      chico("Diciembre", 34, 52); chico(`Para ${PARA}`, 34, 76, "left", "400"); break;
    default:  // los 25 días de diciembre; el de este disco, lleno
      for (let i = 0; i < 25; i++) {
        const x = 70 + (i % 5) * 52, y = 236 + Math.floor(i / 5) * 52;
        g.beginPath(); g.arc(x, y, 14, 0, 7);
        if (i + 1 === d) { g.fillStyle = pal.acento; g.fill(); } else { g.strokeStyle = pal.tinta; g.globalAlpha = .45; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }
      }
      g.font = "italic 130px Bodoni"; g.fillStyle = pal.tinta; g.textAlign = "right"; g.fillText(num, S - 34, 150);
      chico("Diciembre", 34, 52);
  }
  if (bloqueado) {   // funda negra sellada: solo el número en relieve y la estampa de la fecha
    g.fillStyle = "#16110f"; g.fillRect(0, 0, S, S);
    g.strokeStyle = "rgba(236,229,216,.16)"; g.lineWidth = 2; g.font = "500 330px Bodoni"; g.textAlign = "center"; g.strokeText(num, S / 2, S * .74);
    const brillo = g.createLinearGradient(0, 0, S, S); brillo.addColorStop(.32, "rgba(255,255,255,0)"); brillo.addColorStop(.45, "rgba(255,255,255,.06)"); brillo.addColorStop(.55, "rgba(255,255,255,0)");
    g.fillStyle = brillo; g.fillRect(0, 0, S, S);
    g.fillStyle = "#c9a05a"; g.beginPath(); g.arc(S - 80, 80, 46, 0, 7); g.fill();
    g.fillStyle = "#16110f"; g.font = "500 34px Bodoni"; g.fillText(d, S - 80, 86); g.font = "600 13px Figtree"; g.fillText("dic", S - 80, 106);
  }
}

const fundas = [];
const traseraMat = new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.8 });
const cantoMat = new THREE.MeshStandardMaterial({ color: 0x120e0c, roughness: 0.8 });
DIAS.forEach((d, i) => {
  // orden en la pared: revuelto pero fijo
  const lugar = [7, 14, 2, 11, 0, 9, 16, 4, 13, 6, 1, 10, 15, 3, 12, 17, 8, 5][i];
  const c = lugar % COLS, f = FILAS - 1 - Math.floor(lugar / COLS);
  const casa = new THREE.Vector3(-MW / 2 + TABLA + c * (CELDA_W + TABLA) + CELDA_W / 2, M_Y0 + TABLA + f * (CELDA_H + TABLA) + 0.53, 0.02);
  const abierta = lienzoTex(512, 512, (g) => dibujarPortada(g, d, false));
  const cerrada = lienzoTex(512, 512, (g) => dibujarPortada(g, d, true));
  const frente = new THREE.MeshStandardMaterial({ map: cerrada, roughness: 0.55, emissive: 0xffffff, emissiveMap: abierta, emissiveIntensity: 0 });
  const malla = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.04, 0.025), [cantoMat, cantoMat, cantoMat, cantoMat, frente, traseraMat]);
  malla.castShadow = true; malla.userData.dia = d;
  const grupo = new THREE.Group(); grupo.add(malla); grupo.position.copy(casa); grupo.rotation.x = -0.07;
  escena.add(grupo);
  fundas.push({ d, grupo, frente, abierta, cerrada, casa, salida: 0 });
});

/* ---------- Consola, tocadiscos y atril ---------- */
const CONSOLA = new THREE.Vector3(0.4, 0, 2.7);
const consola = new THREE.Mesh(new RoundedBoxGeometry(4.4, 0.86, 1.05, 3, 0.03), nogal);
consola.position.set(CONSOLA.x, 0.43 + 0.08, CONSOLA.z); consola.castShadow = consola.receiveShadow = true; escena.add(consola);
for (const x of [-2, 2]) for (const z of [-0.4, 0.4]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.08, 8), laton); p.position.set(CONSOLA.x + x, 0.04, CONSOLA.z + z); escena.add(p); }
const TOPE = 0.94;

const tocadiscos = new THREE.Group(); tocadiscos.position.set(CONSOLA.x + 0.7, TOPE, CONSOLA.z); tocadiscos.rotation.y = -0.08; escena.add(tocadiscos);
const plinto = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.12, 1.2, 3, 0.025), negro); plinto.position.y = 0.06; plinto.castShadow = plinto.receiveShadow = true; tocadiscos.add(plinto);
const PLATO = new THREE.Vector3(-0.2, 0, 0.02);
const plato = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 96), metal); plato.position.set(PLATO.x, 0.14, PLATO.z); plato.castShadow = true; tocadiscos.add(plato);
const fieltro = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.006, 96), new THREE.MeshStandardMaterial({ color: 0x151313, roughness: 1 })); fieltro.position.set(PLATO.x, 0.163, PLATO.z); tocadiscos.add(fieltro);
const pivote = new THREE.Vector3(0.55, 0.12, -0.4);
const baseBrazo = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.06, 32), metal); baseBrazo.position.copy(pivote); tocadiscos.add(baseBrazo);
const giro = new THREE.Group(); giro.position.set(pivote.x, pivote.y + 0.09, pivote.z); tocadiscos.add(giro);
const LB = 0.8;
const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, LB, 12), metal); tubo.rotation.x = Math.PI / 2; tubo.position.z = LB / 2; giro.add(tubo);
const contrapeso = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 24), negro); contrapeso.rotation.x = Math.PI / 2; contrapeso.position.z = -0.08; giro.add(contrapeso);
const capsula = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.02, 0.08), negro); capsula.position.set(0, -0.02, LB + 0.02); giro.add(capsula);
giro.traverse(o => o.castShadow = true);
const anguloPara = r => { let mejor = 0, err = 9; for (let a = -1.4; a < 0.2; a += 0.002) { const e = Math.abs(Math.hypot(pivote.x + Math.sin(a) * (LB + 0.02) - PLATO.x, pivote.z + Math.cos(a) * (LB + 0.02) - PLATO.z) - r); if (e < err) { err = e; mejor = a; } } return mejor; };
const REPOSO = 0.12, TOCANDO = anguloPara(0.42);
giro.rotation.y = REPOSO;
const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5a1a1a, toneMapped: false })); led.position.set(-0.68, 0.12, 0.52); tocadiscos.add(led);

// Atril para la funda mientras suena
const ATRIL = new THREE.Vector3(CONSOLA.x - 1.15, TOPE + 0.53, CONSOLA.z + 0.05);
const atril = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.18), laton); atril.position.set(ATRIL.x, TOPE + 0.015, ATRIL.z + 0.08); escena.add(atril);

// Pino pequeño con luces en la consola
{
  const pino = new THREE.Group(); pino.position.set(CONSOLA.x - 1.85, TOPE, CONSOLA.z - 0.15); escena.add(pino);
  const maceta = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.16, 24), negro); maceta.position.y = 0.08; pino.add(maceta);
  const verde = new THREE.MeshStandardMaterial({ color: 0x15281f, roughness: 0.85 });
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.24 - i * 0.05, 0.3, 9), verde); c.position.y = 0.3 + i * 0.17; c.castShadow = true; pino.add(c); }
}

/* ---------- Guirnalda de pino con foquitos ---------- */
const foquitos = [];
{
  const yTope = M_Y0 + MH + 0.02, puntos = [];
  for (let i = 0; i <= 160; i++) { const t = i / 160, x = -MW / 2 - 0.15 + t * (MW + 0.3); puntos.push(new THREE.Vector3(x, yTope + 0.06 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.34, FONDO / 2 + 0.05)); }
  const curva = new THREE.CatmullRomCurve3(puntos);
  const N = 2600, aguja = new THREE.ConeGeometry(0.016, 0.13, 4); aguja.translate(0, 0.065, 0);
  const ramas = new THREE.InstancedMesh(aguja, new THREE.MeshStandardMaterial({ roughness: 0.85 }), N);
  const o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    o.position.copy(curva.getPointAt(Math.random())).add(new THREE.Vector3().randomDirection().multiplyScalar(0.03 + Math.random() * 0.035));
    o.rotation.set(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3); o.updateMatrix(); ramas.setMatrixAt(i, o.matrix);
    ramas.setColorAt(i, col.setHSL(0.34 + Math.random() * 0.07, 0.55, 0.16 + Math.random() * 0.14));
  }
  ramas.castShadow = true; escena.add(ramas);
  const geo = new THREE.SphereGeometry(0.024, 12, 8);
  for (let i = 0; i < 42; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false }));
    m.position.copy(curva.getPointAt((i + 0.5) / 42)).add(new THREE.Vector3((Math.random() - .5) * .05, -0.02 + (Math.random() - .5) * .06, 0.05)); escena.add(m); foquitos.push(m);
  }
  const esfera = new THREE.SphereGeometry(0.042, 20, 14), rojo = new THREE.MeshPhysicalMaterial({ color: 0x8a1022, roughness: 0.25, clearcoat: 1 });
  for (let i = 0; i < 11; i++) {
    const m = new THREE.Mesh(esfera, i % 3 === 1 ? laton : rojo);
    m.position.copy(curva.getPointAt((i + 0.5) / 11)).add(new THREE.Vector3(0, -0.07, 0.05)); m.castShadow = true; escena.add(m);
  }
}

/* ---------- El disco ---------- */
const discoGrupo = new THREE.Group(); escena.add(discoGrupo);
const discoTex = lienzoTex(1024, 1024, () => {});
const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.01, 128), [
  new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.4 }),
  new THREE.MeshPhysicalMaterial({ map: discoTex, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 }),
  new THREE.MeshStandardMaterial({ map: discoTex, roughness: 0.35 })
]);
disco.castShadow = true; discoGrupo.add(disco); discoGrupo.visible = false;
function pintarDisco(d) {
  const c = discoTex.image, g = c.getContext("2d"), S = 1024, k = S / 2 / 0.48, pal = paletaDe(d);
  g.setTransform(1, 0, 0, 1, S / 2, S / 2);
  g.fillStyle = "#070707"; g.beginPath(); g.arc(0, 0, S / 2, 0, 7); g.fill();
  for (let r = 0.18 * k; r < 0.465 * k; r += 1.8) { g.strokeStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.04})`; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
  g.fillStyle = pal.fondo; g.beginPath(); g.arc(0, 0, 0.175 * k, 0, 7); g.fill();
  g.fillStyle = pal.tinta; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `${0.12 * k}px "Pirata One"`; g.fillText(PARA, 0, -0.035 * k);
  g.font = `500 ${0.045 * k}px Bodoni`; g.fillText(`${d} de diciembre`, 0, 0.085 * k);
  g.fillStyle = "#000"; g.beginPath(); g.arc(0, 0, 0.008 * k, 0, 7); g.fill();
  discoTex.needsUpdate = true;
}

/* ---------- Contraportada: aquí se escribe el regalo ---------- */
const traseraTex = lienzoTex(1600, 1600, () => {});
const traseraActiva = new THREE.MeshStandardMaterial({ map: traseraTex, roughness: 0.6 });
const fotos = {};
const cargarFoto = src => fotos[src] ??= new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
function partir(g, texto, ancho) {
  const lineas = []; let l = "";
  for (const p of String(texto).split(/\s+/)) { const prueba = l ? `${l} ${p}` : p; if (g.measureText(prueba).width > ancho && l) { lineas.push(l); l = p; } else l = prueba; }
  if (l) lineas.push(l); return lineas;
}
const regaloDe = d => REGALOS[d] ?? { tipo: "Sorpresa", titulo: `Disco ${d}`, texto: [] };
async function pintarTrasera(d) {
  const r = regaloDe(d), pal = paletaDe(d), S = 1600, M = 130, A = S - 2 * M, g = traseraTex.image.getContext("2d");
  const foto = r.foto ? await cargarFoto(r.foto) : null;
  g.fillStyle = pal.fondo; g.fillRect(0, 0, S, S);
  g.textBaseline = "alphabetic"; g.textAlign = "left";
  g.font = "500 280px Bodoni"; g.fillStyle = pal.acento; g.fillText(d, M - 12, M + 210);
  g.fillStyle = pal.tinta; g.textAlign = "right";
  g.font = "600 52px Figtree"; g.fillText(r.tipo, S - M, M + 56);
  g.font = "400 46px Figtree"; g.globalAlpha = .8; g.fillText(fecha(d), S - M, M + 118); g.globalAlpha = 1;
  g.textAlign = "left";
  let y = M + 290;
  g.font = "italic 100px Bodoni";
  for (const l of r.titulo ? partir(g, r.titulo, A) : []) { y += 100; g.fillText(l, M, y); }
  y += 50;
  if (foto) {   // recorte tipo "cover"
    const h = 660, ar = A / h, fr = foto.width / foto.height;
    const sw = fr > ar ? foto.height * ar : foto.width, sh = fr > ar ? foto.height : foto.width / ar;
    g.drawImage(foto, (foto.width - sw) / 2, (foto.height - sh) * 0.35, sw, sh, M, y, A, h); y += h + 60;   // un poco arriba del centro, donde suelen estar las caras
  }
  const bloque = r.cancion ? [r.cancion.nombre, r.cancion.artista] : r.vale ? [r.vale, `Vale firmado por ${FIRMA}`] : r.pista ? [r.pista, "Este regalo es de verdad: búscalo"] : null;
  if (bloque) {
    g.fillRect(M, y, A, 3); y += 86;
    g.font = "italic 66px Bodoni"; for (const l of partir(g, bloque[0], A)) { g.fillText(l, M, y); y += 76; }
    g.font = "400 46px Figtree"; g.globalAlpha = .8; g.fillText(bloque[1], M, y); g.globalAlpha = 1;
    y += 40; g.fillRect(M, y, A, 3); y += 30;
  }
  // el texto se ajusta para caber antes de la firma
  const libre = S - M - 140 - y; let tam = 62, lineas = [];
  for (; tam >= 32; tam -= 2) { g.font = `400 ${tam}px Figtree`; lineas = (r.texto || []).flatMap(p => [...partir(g, p, A), ""]); const alto = lineas.reduce((h, l) => h + tam * (l ? 1.45 : 0.55), tam * 0.6); if (alto <= libre) break; }
  y += tam * 0.6;
  for (const l of lineas) { if (l) { y += tam * 1.45; g.fillText(l, M, y); } else y += tam * 0.55; }
  g.font = "italic 80px Bodoni"; g.fillStyle = pal.acento; g.fillText(FIRMA, M, S - M);
  g.fillStyle = pal.tinta; g.font = '64px "Pirata One"'; g.textAlign = "right"; g.fillText(PARA, S - M, S - M);
  traseraTex.needsUpdate = true;
  // mismo contenido para lectores de pantalla
  $("#lectura").textContent = [`Disco del ${d}. ${r.tipo}.`, r.titulo || "", ...(bloque || []), ...(r.texto || []), FIRMA].join(" ");
}

/* ---------- Cámara ---------- */
const vista = () => ({ pos: new THREE.Vector3(), mira: new THREE.Vector3() });
const vistaInicio = vista(), vistaPared = vista(), vistaDisco = vista(), vistaFunda = vista();
let angosto = false;
function ajustar() {
  const w = innerWidth, h = innerHeight, a = w / h, tan = Math.tan(THREE.MathUtils.degToRad(15));
  angosto = a < 0.85;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  camara.aspect = a; camara.updateProjectionMatrix();
  const dist = Math.max((MH / 2 + (vertical ? 1.1 : 1.3)) / tan, (MW / 2 + 0.15) / (tan * a));
  vistaPared.mira.set(0, M_Y0 + MH / 2 + (angosto ? 0.45 : 0.05), 0.6);
  vistaPared.pos.set(0, M_Y0 + MH / 2 + (angosto ? 0.65 : 0.25), 0.6 + dist);
  const centro = new THREE.Vector3(CONSOLA.x - 0.15, TOPE + 0.35, CONSOLA.z);
  if (angosto) { vistaDisco.mira.copy(centro).add(new THREE.Vector3(0, -0.2, 0)); vistaDisco.pos.copy(centro).add(new THREE.Vector3(0.5, 1.7, 1.75 / (tan * a) * 0.9)); }
  else { vistaDisco.mira.copy(centro).add(new THREE.Vector3(0.3, 0.1, 0)); vistaDisco.pos.copy(centro).add(new THREE.Vector3(0.7, 2.0, 6.4)); }
  // de cerca a la contraportada, dejando aire abajo para los botones
  const df = angosto ? 0.53 / (tan * a) : 0.66 / tan;
  vistaFunda.mira.copy(ATRIL).add(new THREE.Vector3(0, angosto ? -0.1 : -0.12, 0));
  vistaFunda.pos.copy(ATRIL).add(new THREE.Vector3(0, 0.12, df + 0.05));
  vistaInicio.mira.copy(tocadiscos.position).add(new THREE.Vector3(-0.2, 0.1, 0));
  vistaInicio.pos.copy(tocadiscos.position).add(new THREE.Vector3(0.9, 0.55, angosto ? 2.6 : 1.9));
}
addEventListener("resize", ajustar); ajustar();
camara.position.copy(vistaInicio.pos);
const miraActual = vistaInicio.mira.clone();

/* ---------- Interfaz ---------- */
const $ = s => document.querySelector(s);
let tAviso;
const avisar = t => { const a = $("#aviso"); a.textContent = t; a.classList.add("visible"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("visible"), 2600); };
function pintarCuenta() {
  const f = 25 - hoy;
  $("#cuenta").textContent = hoy < 6 ? "El primer disco se abre el 6 de diciembre" : f > 0 ? `Faltan ${f === 1 ? "un día" : f + " días"} para Navidad` : "Hoy es Navidad";
  $("#pista").textContent = hoy >= 25 ? "Ya puedes abrir el último disco" : "Elige el disco de hoy";
  const nav = $("#navTeclado"); nav.innerHTML = "";
  DIAS.forEach(d => { const b = document.createElement("button"); b.textContent = d <= hoy ? `Poner el disco del ${d}` : `Disco del ${d}, se abre el ${fecha(d)}`; b.onclick = () => elegir(d); nav.append(b); });
  fundas.forEach(f => f.frente.map = f.d <= hoy ? f.abierta : f.cerrada);
}
function mostrarAcciones(si) {
  const a = $("#acciones"); a.classList.toggle("visibles", si); a.setAttribute("aria-hidden", String(!si));
  const o = $("#oir");
  if (!si) { voz.pause(); o.textContent = "Escuchar el audio"; return; }
  const r = regaloDe(sonando.d), c = r.cancion, e = $("#escuchar");
  e.hidden = !c?.enlace; if (c?.enlace) e.href = c.enlace;
  o.hidden = !r.audio; if (r.audio && !voz.src.endsWith(r.audio)) voz.src = r.audio;
  $("#regresar").focus({ preventScroll: true });
}
$("#regresar").onclick = () => regresar();
// el audio del regalo se oye aquí mismo
const voz = new Audio();
voz.onended = voz.onpause = () => { $("#oir").textContent = "Escuchar el audio"; ajustarMusica(); };
voz.onplay = () => { $("#oir").textContent = "Pausar el audio"; ajustarMusica(); };
voz.onerror = () => $("#oir").hidden = true;   // si el archivo todavía no está, no se ofrece
$("#oir").onclick = () => voz.paused ? voz.play() : voz.pause();
addEventListener("keydown", e => { if (e.key === "Escape" && sonando && dir > 0) regresar(); });

let encendido = null;
$("#encender").onclick = () => {
  encendido = reloj.elapsedTime;
  document.body.classList.add("encendido");
  setTimeout(() => $("#entrada").remove(), 1200);
  ajustarMusica();
};

// música de fondo: empieza con las luces, se calla mientras suena el audio o si la pestaña no está a la vista
const musica = crearMusica();
let conMusica = true;
function ajustarMusica() {
  const debe = conMusica && encendido !== null && voz.paused && !document.hidden;
  if (debe && !musica.sonando) musica.iniciar(); else if (!debe && musica.sonando) musica.pausar();
}
$("#sonido").onclick = () => {
  conMusica = !conMusica;
  $("#sonido").setAttribute("aria-pressed", String(conMusica));
  $("#sonido").textContent = conMusica ? "Música: sí" : "Música: no";
  ajustarMusica();
};
document.addEventListener("visibilitychange", ajustarMusica);

if (conPrueba) {
  const sel = $("#simular");
  DIAS.forEach(d => sel.add(new Option(`${d} de diciembre`, d, false, d === hoy)));
  sel.onchange = () => { hoy = +sel.value; pintarCuenta(); };
}
pintarCuenta();

/* ---------- Secuencia: sacar, poner, tocar, leer ---------- */
const FIN = 4.6;
let sonando = null, p = 0, dir = 0, velocidad = 0;
const PRESENTA = new THREE.Vector3(-0.2, 2.15, 4.0);
async function elegir(d) {
  if (sonando || encendido === null) return;
  if (d > hoy) return avisar(`El disco del ${d} se abre el ${fecha(d)}.`);
  sonando = fundas.find(f => f.d === d); dir = 1; p = quieto ? FIN : 0;
  pintarDisco(d); discoGrupo.visible = true;
  sonando.grupo.children[0].material[5] = traseraActiva;
  document.body.classList.add("sonando");
  await pintarTrasera(d);
}
function regresar() { mostrarAcciones(false); dir = -1; if (quieto) p = 0; }
function fin() {
  vistos.add(sonando.d); guardar();
  discoGrupo.visible = false; sonando.grupo.position.copy(sonando.casa); sonando.grupo.rotation.set(-0.07, 0, 0);
  sonando.grupo.children[0].material[5] = traseraMat;
  const d = sonando.d; sonando = null; dir = 0;
  document.body.classList.remove("sonando");
  [...$("#navTeclado").children][d - 6]?.focus({ preventScroll: true });
}

const v = new THREE.Vector3(), w = new THREE.Vector3();
const platoMundo = () => tocadiscos.localToWorld(new THREE.Vector3(PLATO.x, 0.172, PLATO.z));
function pose() {
  const f = sonando;
  const s1 = tramo(p, 0, 0.6), s2 = tramo(p, 0.5, 1.4), s3 = tramo(p, 1.4, 2.0), s4 = tramo(p, 2.0, 2.8), s5 = tramo(p, 2.2, 3.1), s6 = tramo(p, 2.8, 3.3);
  // funda: sale del mueble, se presenta, se voltea y queda en el atril mostrando la contraportada
  v.copy(f.casa).add(new THREE.Vector3(0, 0, 0.75 * s1));
  v.lerp(PRESENTA, s2).lerp(ATRIL, s5);
  f.grupo.position.copy(v);
  f.grupo.rotation.set(-0.07 * (1 - s2) - 0.1 * s5, Math.PI * s5, Math.sin(s2 * Math.PI) * 0.06);
  // disco: dentro de la funda, se desliza hacia afuera y vuela al plato
  if (p < 1.4) { discoGrupo.position.copy(v); discoGrupo.rotation.set(Math.PI / 2, 0, 0); }
  else {
    w.copy(PRESENTA).add(new THREE.Vector3(0.78 * s3, 0, 0.03));
    w.lerp(platoMundo(), s4).add(new THREE.Vector3(0, Math.sin(s4 * Math.PI) * 0.45, 0));
    discoGrupo.position.copy(w);
    discoGrupo.rotation.set(Math.PI / 2 * (1 - s4), 0, 0);
  }
  giro.rotation.y = REPOSO + (TOCANDO - REPOSO) * s6;
  giro.position.y = pivote.y + 0.09 - 0.022 * tramo(p, 3.15, 3.35);
  return { cam: tramo(p, 0.2, 2.6), cerca: tramo(p, 3.3, 4.5), tocando: s6 > 0.98 };
}

/* ---------- Puntero ---------- */
const ray = new THREE.Raycaster(), puntero = new THREE.Vector2(), paralaje = new THREE.Vector2();
let sobre = null, ini = null;
const tocado = e => {
  puntero.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(puntero, camara);
  const h = ray.intersectObjects(fundas.map(f => f.grupo), true)[0];
  return h ? fundas.find(f => f.d === h.object.userData.dia) : null;
};
lienzo.addEventListener("pointermove", e => {
  paralaje.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  sobre = sonando || encendido === null ? null : tocado(e);
  lienzo.style.cursor = sobre ? "pointer" : "default";
});
lienzo.addEventListener("pointerdown", e => ini = [e.clientX, e.clientY]);
lienzo.addEventListener("pointerup", e => {
  if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 8) return;
  const f = !sonando && tocado(e); if (f) elegir(f.d);
});
lienzo.addEventListener("pointerleave", () => { sobre = null; paralaje.set(0, 0); });

/* ---------- Animación ---------- */
const reloj = new THREE.Clock();
function cuadro() {
  const dt = Math.min(reloj.getDelta(), 0.05), t = reloj.elapsedTime;
  // Entrada: al tocar "Encender las luces" se prenden la guirnalda y la sala, y la cámara se aleja
  const desde = encendido === null ? -1 : t - encendido;
  const luz = encendido === null ? 0.04 : quieto ? 1 : tramo(desde, 0.6, 3.2);
  focoPared.intensity = 95 * luz; lampara.intensity = 2.2 * Math.max(luz, encendido === null ? 0.25 : 0); frio.intensity = 2.5 * Math.max(luz, 0.3);
  const guirnalda = encendido === null ? 0 : quieto ? 1 : tramo(desde, 0.1, 1.8);
  foquitos.forEach((f, i) => f.material.color.setRGB(1, 0.72, 0.38).multiplyScalar(2.4 * tramo(guirnalda, i / 42 * 0.8, i / 42 * 0.8 + 0.2) * (0.85 + 0.15 * Math.sin(t * 1.7 + i * 1.3))));

  for (const f of fundas) {
    if (f === sonando) continue;
    f.salida = acercar(f.salida, f === sobre ? 1 : 0, dt, 10);
    f.grupo.position.z = f.casa.z + 0.1 * f.salida;
    f.grupo.rotation.x = -0.07 + 0.05 * f.salida;
    f.frente.emissiveIntensity = f.d === hoy && !vistos.has(f.d) ? 0.05 + 0.04 * Math.sin(t * 2.6) : 0;
  }

  let mezcla = 0, cerca = 0;
  if (sonando) {
    p = Math.min(FIN, Math.max(0, p + dt * dir * (dir < 0 ? 1.6 : 1)));
    const r = pose(); mezcla = r.cam; cerca = r.cerca;
    velocidad = acercar(velocidad, r.tocando && dir > 0 ? 3.5 : 0, dt, 1.5);
    if (dir > 0 && p >= FIN && !$("#acciones").classList.contains("visibles")) mostrarAcciones(true);
    if (dir < 0 && p <= 0) fin();
  } else velocidad = 0;
  disco.rotation.y -= velocidad * dt;
  led.material.color.setHex(velocidad > 0.5 ? 0xff9a3c : 0x3a1212);

  // Cámara: inicio, pared, tocadiscos y contraportada, con un poco de paralaje en la pared
  const base = encendido === null ? vistaInicio : vistaPared;
  const objetivoPos = v.copy(base.pos).lerp(vistaDisco.pos, mezcla).lerp(vistaFunda.pos, cerca)
    .add(new THREE.Vector3(paralaje.x * 0.35, -paralaje.y * 0.18, 0).multiplyScalar(1 - mezcla));
  const suave = quieto ? 1 : desde >= 0 && desde < 5 && !sonando ? Math.min(dt * 0.9, 1) : Math.min(dt * 2.4, 1);
  camara.position.lerp(objetivoPos, suave);
  miraActual.lerp(w.copy(base.mira).lerp(vistaDisco.mira, mezcla).lerp(vistaFunda.mira, cerca), quieto ? 1 : Math.min(dt * 3, 1));
  camara.lookAt(miraActual);

  if (!quieto) {
    for (let i = 0; i < NV; i++) { posV[i * 3 + 1] -= dt * (0.25 + (i % 5) * 0.08); posV[i * 3] += Math.sin(t + i) * 0.0008; if (posV[i * 3 + 1] < VY - VH / 2) posV[i * 3 + 1] = VY + VH / 2; }
    geoV.attributes.position.needsUpdate = true;
  }
  composer.render();
  requestAnimationFrame(cuadro);
}
cuadro();
window.__listo = true;
