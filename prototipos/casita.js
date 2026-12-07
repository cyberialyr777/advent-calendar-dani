// Prototipo 3: la casita, versión de cine. Casa alta de fachada negra; cada ventana es un día.
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { crearMotor, prepararDias, alCambiarDia, diaHoy, mostrarTarjeta, avisarBloqueado, texturaCopo, acercar, quieto } from "./comun.js";

await document.fonts.load('italic 80px Bodoni');
const m = crearMotor({ fov: 32, brillo: 1.1, umbral: 0.6 });
const { escena, camara, renderer } = m;
escena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.25;
escena.fog = new THREE.FogExp2(0x141c33, 0.045);

escena.add(new THREE.HemisphereLight(0x6f86c0, 0x0a0a12, 0.5));
const luna = new THREE.DirectionalLight(0xbfd0ff, 1.4); luna.position.set(-8, 12, 6); luna.castShadow = true;
luna.shadow.mapSize.set(2048, 2048); Object.assign(luna.shadow.camera, { left: -10, right: 10, top: 12, bottom: -2 }); escena.add(luna);

/* Materiales */
const negro = new THREE.MeshPhysicalMaterial({ color: 0x0d0d10, roughness: 0.55, clearcoat: 0.4 });
const hueso = new THREE.MeshStandardMaterial({ color: 0xece5d8, roughness: 0.6 });
const nieve = new THREE.MeshStandardMaterial({ color: 0xeef2f8, roughness: 0.95 });
const vino = new THREE.MeshPhysicalMaterial({ color: 0x6b1426, roughness: 0.35, clearcoat: 1 });
const pinoMat = new THREE.MeshStandardMaterial({ color: 0x0f1d18, roughness: 0.9 });

/* Suelo, luna y bosque */
const suelo = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), nieve); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; escena.add(suelo);
const lunaDisco = new THREE.Mesh(new THREE.CircleGeometry(1.6, 64), new THREE.MeshBasicMaterial({ color: 0xfff4dc, toneMapped: false, fog: false }));
lunaDisco.position.set(13, 9, -34); escena.add(lunaDisco);
{
  const geo = new THREE.ConeGeometry(1, 3, 7); geo.translate(0, 1.5, 0);
  const bosque = new THREE.InstancedMesh(geo, pinoMat, 160), o = new THREE.Object3D();
  for (let i = 0; i < 160; i++) {
    let x, z; do { x = (Math.random() - 0.5) * 60; z = -Math.random() * 40 + 22; } while (Math.abs(x) < 4.5 + Math.max(0, z) * 0.15);   // deja libre el camino
    const s = 0.6 + Math.random() * 1.4; o.position.set(x, 0, z); o.scale.set(s * 0.8, s * (1 + Math.random() * 0.6), s * 0.8); o.updateMatrix(); bosque.setMatrixAt(i, o.matrix);
  }
  bosque.castShadow = true; escena.add(bosque);
}
/* Farol con luz cálida */
const farol = new THREE.Group(); farol.position.set(-3.6, 0, 3.2); escena.add(farol);
{
  const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3, 12), negro); poste.position.y = 1.5; farol.add(poste);
  const foco = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false })); foco.position.y = 3.05; farol.add(foco);
  const luz = new THREE.PointLight(0xffa850, 8, 7, 1.5); luz.position.y = 3; farol.add(luz);
}

/* La casa */
const W = 4.4, D = 2.4, PB = 1.4, PISO = 1.1, PISOS = 4, TOPE = PB + PISO * PISOS, F = D / 2;
const casa = new THREE.Group(); escena.add(casa);
const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(W, TOPE, D), negro); cuerpo.position.y = TOPE / 2; cuerpo.castShadow = cuerpo.receiveShadow = true; casa.add(cuerpo);
// Frontón escalonado y su nieve
const pasos = 4, P = 0.42, forma = new THREE.Shape(); forma.moveTo(-W / 2, 0);
for (let i = 0; i < pasos; i++) { forma.lineTo(-W / 2 + i * P, (i + 1) * P); forma.lineTo(-W / 2 + (i + 1) * P, (i + 1) * P); }
for (let i = pasos - 1; i >= 0; i--) { forma.lineTo(W / 2 - (i + 1) * P, (i + 1) * P); forma.lineTo(W / 2 - i * P, (i + 1) * P); }
forma.lineTo(W / 2, 0);
const fronton = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: D, bevelEnabled: false }), negro);
fronton.position.set(0, TOPE, -F); fronton.castShadow = true; casa.add(fronton);
for (let i = 0; i < pasos; i++) for (const lado of [-1, 1]) {
  const ancho = i === pasos - 1 ? W - 2 * pasos * P + 2 * P : P;
  if (lado === 1 && i === pasos - 1) continue;
  const n = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.06, 0.09, D + 0.06), nieve);
  n.position.set(i === pasos - 1 ? 0 : lado * (W / 2 - i * P - P / 2), TOPE + (i + 1) * P + 0.04, 0); casa.add(n);
}
// Cornisas color hueso entre pisos
for (let i = 0; i <= PISOS; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, 0.06, 0.08), hueso); c.position.set(0, PB + i * PISO - 0.03, F + 0.04); casa.add(c); }

/* Interiores pintados: lo que se ve cuando la ventana se enciende */
function interior(tipo) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 320;
  const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 320);
  gr.addColorStop(0, "#ffd38a"); gr.addColorStop(1, "#d9662a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
  g.fillStyle = "#5a0f1c";                                   // cortinas
  g.beginPath(); g.moveTo(0, 0); g.lineTo(70, 0); g.quadraticCurveTo(30, 160, 46, 320); g.lineTo(0, 320); g.fill();
  g.beginPath(); g.moveTo(256, 0); g.lineTo(186, 0); g.quadraticCurveTo(226, 160, 210, 320); g.lineTo(256, 320); g.fill();
  g.fillStyle = "#2a0d0a";
  if (tipo === 0) { for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(128, 120 + i * 40); g.lineTo(78 - i * 8, 220 + i * 26); g.lineTo(178 + i * 8, 220 + i * 26); g.fill(); } g.fillRect(118, 296, 20, 24); }
  if (tipo === 1) { for (const [x, h] of [[100, 90], [128, 120], [156, 70]]) { g.fillRect(x - 9, 320 - h, 18, h); g.fillStyle = "#fff6d8"; g.beginPath(); g.ellipse(x, 300 - h, 7, 14, 0, 0, 7); g.fill(); g.fillStyle = "#2a0d0a"; } }
  if (tipo === 2) { g.beginPath(); g.moveTo(128, 280); g.bezierCurveTo(30, 200, 70, 120, 128, 170); g.bezierCurveTo(186, 120, 226, 200, 128, 280); g.fill(); }
  if (tipo === 3) { for (const x of [104, 152]) { g.beginPath(); g.arc(x, 200, 20, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, 300, 34, 80, 0, Math.PI, 0); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const interiores = [0, 1, 2, 3].map(interior);

function placa(dia) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 96;
  const g = c.getContext("2d"); g.fillStyle = "#ece5d8"; g.fillRect(0, 0, 256, 96);
  g.fillStyle = "#2a0d14"; g.font = "italic 72px Bodoni"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(dia, 128, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const ventanas = [];
function ventana(dia, x, y, w, h, i, redonda = false) {
  const v = new THREE.Group(); v.position.set(x, y, F); casa.add(v);
  const geo = redonda ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, h);
  const luz = new THREE.MeshBasicMaterial({ map: interiores[i % 4], color: 0x000000, toneMapped: false });
  const fondo = new THREE.Mesh(geo, luz); fondo.position.z = 0.004; v.add(fondo);
  const vidrio = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0x0a0d18, roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.55, clearcoat: 1 }));
  vidrio.position.z = 0.012; vidrio.userData.dia = dia; v.add(vidrio);
  if (redonda) { const aro = new THREE.Mesh(new THREE.TorusGeometry(w / 2, 0.04, 12, 48), hueso); v.add(aro); }
  else {
    for (const [mx, my, mw, mh] of [[0, h / 2, w + 0.1, 0.06], [0, -h / 2, w + 0.1, 0.06], [-w / 2, 0, 0.06, h], [w / 2, 0, 0.06, h], [0, 0, 0.03, h], [0, h * 0.12, w, 0.03]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(mw, mh, 0.06), hueso); b.position.set(mx, my, 0); v.add(b);
    }
    const repisa = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.05, 0.18), hueso); repisa.position.set(0, -h / 2 - 0.04, 0.06); v.add(repisa);
    const montón = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, w, 4, 8), nieve); montón.rotation.z = Math.PI / 2; montón.position.set(0, -h / 2 + 0.01, 0.07); v.add(montón);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.135), new THREE.MeshStandardMaterial({ map: placa(dia), roughness: 0.6 })); p.position.set(0, -h / 2 - 0.17, 0.01); v.add(p);
  }
  if (redonda) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.135), new THREE.MeshStandardMaterial({ map: placa(dia), roughness: 0.6 })); p.position.set(0, -w / 2 - 0.16, 0.01); v.add(p); }
  ventanas.push({ dia, v, luz, encendida: 0, vista: false });
}
// Días 6–24 revueltos: 2 en planta baja, 16 en los pisos, 1 en el frontón
const orden = [14, 9, 21, 7, 18, 11, 23, 16, 8, 20, 12, 24, 10, 17, 22, 13, 19, 15, 6];
const cols = [-1.5, -0.5, 0.5, 1.5];
let k = 0;
ventana(orden[k++], -1.5, 0.8, 0.62, 0.78, 0); ventana(orden[k++], 1.5, 0.8, 0.62, 0.78, 1);
for (let p = 0; p < PISOS; p++) cols.forEach((x, c) => ventana(orden[k++], x, PB + p * PISO + 0.58, 0.62, 0.78, p + c));
ventana(orden[k++], 0, TOPE + 0.85, 0.56, 0.56, 2, true);

/* Puerta del 25 con corona de corazón */
const puerta = new THREE.Group(); puerta.position.set(0, 0, F); casa.add(puerta);
const bisagra = new THREE.Group(); bisagra.position.set(-0.45, 0, 0.02); puerta.add(bisagra);
const hoja = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.25, 0.08), vino); hoja.position.set(0.45, 0.63, 0); hoja.castShadow = true; hoja.userData.dia = 25; bisagra.add(hoja);
const pts = Array.from({ length: 100 }, (_, i) => { const t = i / 100 * Math.PI * 2; return new THREE.Vector3(16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t), 0).multiplyScalar(0.012); });
const corona = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, 0.035, 8, true), pinoMat);
corona.position.set(0.45, 0.78, 0.06); corona.userData.dia = 25; bisagra.add(corona);
const dintel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.1), hueso); dintel.position.set(0, 1.3, 0.04); puerta.add(dintel);
const tras = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.24), new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false })); tras.position.set(0, 0.63, 0.005); puerta.add(tras);
ventanas.push({ dia: 25, luz: tras.material, encendida: 0, vista: false, v: puerta, puerta: true });

/* Nieve */
const N = 1600, pos = new Float32Array(N * 3);
for (let i = 0; i < N; i++) pos.set([(Math.random() - 0.5) * 30, Math.random() * 14, (Math.random() - 0.5) * 30], i * 3);
const geoNieve = new THREE.BufferGeometry(); geoNieve.setAttribute("position", new THREE.BufferAttribute(pos, 3));
escena.add(new THREE.Points(geoNieve, new THREE.PointsMaterial({ size: 0.07, map: texturaCopo(), transparent: true, depthWrite: false, opacity: 0.85 })));

/* Cámara: entra por el camino del bosque hasta la casa */
const ctrl = new OrbitControls(camara, m.lienzo);
Object.assign(ctrl, { enablePan: false, enableZoom: false, enableDamping: true, rotateSpeed: 0.4, minAzimuthAngle: -0.6, maxAzimuthAngle: 0.6, minPolarAngle: 1.2, maxPolarAngle: 1.62 });
const mirada = new THREE.Vector3(0, 4.1, 0);
let distancia = 17, enfoque = null;
m.alAjustar((w, h) => { const tan = Math.tan(THREE.MathUtils.degToRad(16)); distancia = Math.max(19, 3.6 / (tan * w / h)); mirada.y = w / h < 0.9 ? 5.2 : 4.9; });
camara.position.set(0, 1.4, quieto ? distancia : 40); ctrl.target.set(0, 3, 0);

function abrir(d) {
  if (d > diaHoy()) return avisarBloqueado(d);
  const v = ventanas.find(v => v.dia === d); v.vista = true; enfoque = v;
  setTimeout(() => mostrarTarjeta(d, () => { enfoque = null; }), quieto ? 0 : 1200);
}
const tocables = () => ventanas.map(v => v.v);
m.alTocar(e => { const t = m.tocar(e, tocables()); if (t) abrir(t.object.userData.dia); });
m.lienzo.addEventListener("pointermove", e => { m.lienzo.style.cursor = m.tocar(e, tocables()) ? "pointer" : "grab"; });
prepararDias(abrir);
alCambiarDia(() => ventanas.forEach(v => v.vista = false));

const meta = new THREE.Vector3(), tmp = new THREE.Vector3();
m.animar((dt, t) => {
  const hoy = diaHoy();
  for (const v of ventanas) {
    // apagada, parpadeo tibio si es hoy, encendida si ya se abrió (o ya pasó)
    const objetivo = v.dia < hoy || v.vista ? 1 : v.dia === hoy ? 0.35 + 0.2 * Math.sin(t * 3) + 0.05 * Math.sin(t * 17) : 0;
    v.encendida = acercar(v.encendida, objetivo, dt, 3);
    v.luz.color.setScalar(v.encendida * 1.6);
    if (v.puerta) { v.luz.color.setRGB(v.encendida * 2, v.encendida * 1.3, v.encendida * 0.6); bisagra.rotation.y = acercar(bisagra.rotation.y, v.vista ? -1.7 : 0, dt, 2); }
  }
  if (!quieto) {
    for (let i = 0; i < N; i++) { pos[i * 3 + 1] -= dt * (0.4 + (i % 5) * 0.1); pos[i * 3] += Math.sin(t + i) * 0.003; if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 14; }
    geoNieve.attributes.position.needsUpdate = true;
  }
  if (enfoque) {
    enfoque.v.getWorldPosition(meta); if (enfoque.puerta) meta.y += 0.65;
    ctrl.target.lerp(meta, Math.min(dt * 3, 1));
    camara.position.lerp(tmp.copy(meta).add(new THREE.Vector3(0, 0.1, 2.4)), Math.min(dt * 2.2, 1));
    ctrl.enabled = false;
  } else {
    ctrl.enabled = true;
    ctrl.target.lerp(mirada, Math.min(dt * 1.5, 1));
    const d = camara.position.distanceTo(ctrl.target);
    if (Math.abs(d - distancia) > 0.01) camara.position.sub(ctrl.target).setLength(acercar(d, distancia, dt, 0.9)).add(ctrl.target);
  }
  ctrl.update();
});
