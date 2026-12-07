// Prototipo 2: el vinilo de diciembre. Cada día es una pista; la aguja la toca y se abre el regalo.
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";
import { crearMotor, prepararDias, alCambiarDia, diaHoy, DIAS, regalo, fechaLarga, mostrarTarjeta, avisarBloqueado, texturaCopo, acercar, quieto } from "./comun.js";

await document.fonts.load('80px "Pirata One"');
const m = crearMotor({ fov: 30, brillo: 0.8, umbral: 0.8 });
const { escena, camara, renderer } = m;
escena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.45;

escena.add(new THREE.HemisphereLight(0xb0a8a0, 0x0a0808, 0.25));
const foco = new THREE.SpotLight(0xfff0dc, 90, 25, 0.5, 0.7);
foco.position.set(-3.5, 8, 3); foco.castShadow = true; foco.shadow.mapSize.set(2048, 2048); escena.add(foco);
const rojo = new THREE.PointLight(0xff3040, 6, 10); rojo.position.set(3, 1.5, -3); escena.add(rojo);

/* Tornamesa */
const tocadiscos = new THREE.Group(); escena.add(tocadiscos);
const satin = new THREE.MeshPhysicalMaterial({ color: 0x0e0d0d, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 });
const metal = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, metalness: 1, roughness: 0.32 });
const plinto = new THREE.Mesh(new RoundedBoxGeometry(4.8, 0.36, 3.8, 4, 0.08), satin);
plinto.position.y = -0.18; plinto.receiveShadow = true; plinto.castShadow = true; tocadiscos.add(plinto);
const plato = new THREE.Mesh(new THREE.CylinderGeometry(1.64, 1.64, 0.08, 128), metal);
plato.position.set(-0.45, 0.04, 0); plato.castShadow = true; tocadiscos.add(plato);

/* Disco: surcos, separaciones entre pistas y etiqueta navideña */
const R_FUERA = 1.52, R_DENTRO = 0.62, ANCHO = (R_FUERA - R_DENTRO) / DIAS.length;
function texturaDisco() {
  const S = 2048, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d"), k = S / 2 / 1.56;      // pixeles por unidad
  g.translate(S / 2, S / 2);
  g.fillStyle = "#080808"; g.beginPath(); g.arc(0, 0, S / 2, 0, 7); g.fill();
  for (let r = R_DENTRO * k; r < R_FUERA * k; r += 2.2) {          // surcos finos
    g.strokeStyle = `rgba(255,255,255,${0.025 + Math.random() * 0.035})`; g.lineWidth = 1;
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
  }
  g.strokeStyle = "#000"; g.lineWidth = 5;                          // separación entre pistas
  for (let i = 0; i <= DIAS.length; i++) { g.beginPath(); g.arc(0, 0, (R_FUERA - i * ANCHO) * k, 0, 7); g.stroke(); }
  // Etiqueta
  g.fillStyle = "#7d1424"; g.beginPath(); g.arc(0, 0, 0.5 * k, 0, 7); g.fill();
  g.strokeStyle = "rgba(236,229,216,.35)"; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 0.46 * k, 0, 7); g.stroke();
  g.fillStyle = "#ece5d8"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `${0.17 * k}px "Pirata One"`; g.fillText("Diciembre", 0, -0.2 * k);
  g.font = `600 ${0.05 * k}px Figtree`; g.fillText("PARA DANI  ·  LADO A  ·  33⅓", 0, 0.2 * k);
  for (let i = 0; i < 8; i++) {                                     // copo sencillo arriba
    g.save(); g.translate(0, -0.36 * k); g.rotate(i * Math.PI / 4); g.fillRect(-1.5, 0, 3, 0.05 * k); g.restore();
  }
  g.fillStyle = "#000"; g.beginPath(); g.arc(0, 0, 0.025 * k, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const disco = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.56, 0.025, 128),
  [new THREE.MeshStandardMaterial({ color: 0x050505 }), new THREE.MeshPhysicalMaterial({ map: texturaDisco(), roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.18 }), new THREE.MeshStandardMaterial({ color: 0x050505 })]);
disco.position.set(-0.45, 0.095, 0); disco.castShadow = true; disco.userData.zona = "disco"; tocadiscos.add(disco);
const eje = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 16), metal); eje.position.set(-0.45, 0.14, 0); tocadiscos.add(eje);

/* Anillo de luz sobre la pista de hoy */
const anilloMat = new THREE.MeshBasicMaterial({ color: 0xf2b65a, transparent: true, opacity: 0.8, toneMapped: false, side: THREE.DoubleSide });
const anillo = new THREE.Mesh(new THREE.RingGeometry(1, 1.006, 160), anilloMat);
anillo.rotation.x = -Math.PI / 2; anillo.position.set(-0.45, 0.11, 0); tocadiscos.add(anillo);
const radioDe = d => R_FUERA - (d - DIAS[0] + 0.5) * ANCHO;

/* Brazo con pivote, contrapeso y cápsula */
const brazo = new THREE.Group(); brazo.position.set(1.55, 0.12, -1.15); tocadiscos.add(brazo);
const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.12, 48), metal); brazo.add(base);
const giro = new THREE.Group(); giro.position.y = 0.16; brazo.add(giro);
const L = 2.3;
const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, L, 16), metal); tubo.rotation.x = Math.PI / 2; tubo.position.z = L / 2; giro.add(tubo);
const contrapeso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 32), satin); contrapeso.rotation.x = Math.PI / 2; contrapeso.position.z = -0.25; giro.add(contrapeso);
const capsula = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, 0.24), satin); capsula.position.set(0, -0.04, L + 0.06); giro.add(capsula);
giro.traverse(o => o.castShadow = true);
// Ángulo del brazo para que la aguja caiga en un radio dado (búsqueda simple)
const centro = new THREE.Vector2(-0.45 - 1.55, 0 + 1.15);
const anguloPara = r => { let mejor = 0, err = 9; for (let a = -1.0; a < 0.2; a += 0.002) { const e = Math.abs(Math.hypot(Math.sin(a) * (L + 0.06) - centro.x, Math.cos(a) * (L + 0.06) - centro.y) - r); if (e < err) { err = e; mejor = a; } } return mejor; };
const REPOSO = 0.1;
let anguloMeta = REPOSO, alturaMeta = 0.16, velocidadMeta = 0, velocidad = 0;
giro.rotation.y = REPOSO;

/* Detalles: perilla de velocidad y luz de encendido */
const perilla = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 32), metal); perilla.position.set(-2.05, 0.04, 1.45); tocadiscos.add(perilla);
const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3040, toneMapped: false })); led.position.set(-1.7, 0.02, 1.5); tocadiscos.add(led);

/* Nieve cayendo sobre la escena */
const N = 900, pos = new Float32Array(N * 3);
for (let i = 0; i < N; i++) pos.set([(Math.random() - 0.5) * 14, Math.random() * 8, (Math.random() - 0.5) * 10], i * 3);
const geoNieve = new THREE.BufferGeometry(); geoNieve.setAttribute("position", new THREE.BufferAttribute(pos, 3));
escena.add(new THREE.Points(geoNieve, new THREE.PointsMaterial({ size: 0.05, map: texturaCopo(), transparent: true, depthWrite: false, opacity: 0.7 })));

/* Cámara: vista de tres cuartos desde arriba */
const mirada = new THREE.Vector3();
m.alAjustar((w, h) => {
  const angosto = w / h < 0.9;
  const tan = Math.tan(THREE.MathUtils.degToRad(15)), d = angosto ? 2.9 / (tan * w / h) : 11;
  mirada.set(angosto ? -0.2 : 0.9, 0, angosto ? 1.4 : 0.2);
  camara.position.set(mirada.x - 0.6, d * 0.78, mirada.z + d * 0.62);
  camara.lookAt(mirada);
});

/* Lista de pistas */
const lista = document.getElementById("pistas");
function pintarLista() {
  const hoy = diaHoy();
  lista.innerHTML = "";
  DIAS.forEach(d => {
    const li = document.createElement("li"), b = document.createElement("button");
    const abierta = d <= hoy;
    b.className = d === hoy ? "hoy" : "";
    if (!abierta) b.setAttribute("aria-disabled", "true");
    b.innerHTML = `<span class="n">${String(d).padStart(2, "0")}</span><span></span><span></span>`;
    b.children[1].textContent = abierta ? regalo(d).titulo : "Bloqueada";
    b.children[2].textContent = abierta ? (d === hoy ? "Hoy" : "") : fechaLarga(d).split(",")[0];
    b.onclick = () => abrir(d);
    li.append(b); lista.append(li);
  });
}

let sonando = null;
function abrir(d) {
  if (d > diaHoy()) return avisarBloqueado(d);
  sonando = d;
  anguloMeta = anguloPara(radioDe(d)); alturaMeta = 0.16; velocidadMeta = 3.5;
  setTimeout(() => mostrarTarjeta(d, () => { sonando = null; anguloMeta = REPOSO; velocidadMeta = 0; }), quieto ? 0 : 1500);
}
m.alTocar(e => {
  const t = m.tocar(e, [disco]);
  if (!t) return;
  const p = disco.worldToLocal(t.point.clone()), r = Math.hypot(p.x, p.z);
  if (r < R_DENTRO || r > R_FUERA) return;
  abrir(DIAS[Math.min(DIAS.length - 1, Math.floor((R_FUERA - r) / ANCHO))]);
});
m.lienzo.addEventListener("pointermove", e => {
  const t = m.tocar(e, [disco]); let sobre = false;
  if (t) { const p = disco.worldToLocal(t.point.clone()), r = Math.hypot(p.x, p.z); sobre = r > R_DENTRO && r < R_FUERA; }
  m.lienzo.style.cursor = sobre ? "pointer" : "default";
});
prepararDias(abrir);
pintarLista(); alCambiarDia(pintarLista);

m.animar((dt, t) => {
  // brazo: primero gira, luego baja la aguja
  giro.rotation.y = acercar(giro.rotation.y, anguloMeta, dt, 2.5);
  const llego = Math.abs(giro.rotation.y - anguloMeta) < 0.01;
  giro.position.y = acercar(giro.position.y, sonando && llego ? 0.1 : 0.2, dt, 6);
  velocidad = acercar(velocidad, velocidadMeta || 0.25, dt, 1.2);   // gira lento aunque no suene
  disco.rotation.y -= velocidad * dt;
  const hoy = diaHoy(), r = radioDe(hoy);
  anillo.scale.setScalar(r);
  anilloMat.opacity = sonando ? 0 : 0.45 + 0.35 * Math.sin(t * 2.5);
  led.material.color.setHex(sonando ? 0x40ff70 : 0xff3040);
  if (!quieto) {
    for (let i = 0; i < N; i++) { pos[i * 3 + 1] -= dt * (0.25 + (i % 7) * 0.06); if (pos[i * 3 + 1] < -0.4) pos[i * 3 + 1] = 8; }
    geoNieve.attributes.position.needsUpdate = true;
  }
});
