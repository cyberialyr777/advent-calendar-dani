// Prototipo 1: globo de nieve. Cada día aparece un objeto nuevo dentro del globo.
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { crearMotor, prepararDias, alCambiarDia, diaHoy, DIAS, mostrarTarjeta, avisarBloqueado, texturaCopo, acercar, quieto } from "./comun.js";

await document.fonts.load('84px "Pirata One"');
const m = crearMotor({ fov: 30, brillo: 0.55, umbral: 0.9 });
const { escena, camara, renderer } = m;
escena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.5;

/* Luces: una cálida desde arriba, un contraluz frío para el borde del cristal */
escena.add(new THREE.HemisphereLight(0x8fa6a0, 0x100c08, 0.35));
const foco = new THREE.SpotLight(0xffd9a0, 9, 20, 0.45, 0.6);
foco.position.set(3, 7, 4); foco.castShadow = true; foco.shadow.mapSize.set(1024, 1024); escena.add(foco);
const contra = new THREE.DirectionalLight(0x9fc3ff, 1.2); contra.position.set(-4, 3, -5); escena.add(contra);

const globo = new THREE.Group(); escena.add(globo);
const C = new THREE.Vector3(0, 1.25, 0), R = 1.55;   // centro y radio del cristal

/* Base de laca negra con el nombre grabado en dorado */
const perfil = [[0, -0.9], [1.55, -0.9], [1.63, -0.84], [1.62, -0.6], [1.48, -0.3], [1.36, -0.04], [1.3, 0.05], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y));
const laca = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0d, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
const base = new THREE.Mesh(new THREE.LatheGeometry(perfil, 96), laca); base.receiveShadow = true; globo.add(base);
const laton = new THREE.MeshStandardMaterial({ color: 0xc9a05a, metalness: 1, roughness: 0.25 });
const aro = new THREE.Mesh(new THREE.TorusGeometry(1.31, 0.035, 16, 96), laton); aro.rotation.x = Math.PI / 2; aro.position.y = 0.05; globo.add(aro);
{
  const c = document.createElement("canvas"); c.width = 2048; c.height = 128;
  const g = c.getContext("2d"); g.fillStyle = "#d9b26a"; g.font = '84px "Pirata One"'; g.textBaseline = "middle";
  const frase = "Dani   ✦   diciembre 2026   ✦   ";
  for (let x = 0, w = g.measureText(frase).width; x < c.width; x += w) g.fillText(frase, x, 66);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = 1;
  const banda = new THREE.Mesh(new THREE.CylinderGeometry(1.627, 1.627, 0.2, 128, 1, true),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, metalness: 0.8, roughness: 0.3 }));
  banda.position.y = -0.7; globo.add(banda);
}

/* Mundo de adentro: montículo de nieve, casita con luz, pinos */
const nieve = new THREE.MeshStandardMaterial({ color: 0xf1f3f6, roughness: 0.9 });
const monte = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), nieve);
monte.scale.set(1.36, 0.28, 1.36); monte.position.y = 0.04; monte.receiveShadow = true; globo.add(monte);
const alturaNieve = (x, z) => 0.04 + 0.28 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / 1.36 ** 2));

const casa = new THREE.Group(); casa.position.set(0.15, alturaNieve(0.15, -0.45), -0.45); casa.rotation.y = -0.35; globo.add(casa);
casa.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.34), laca), { castShadow: true }));
casa.children[0].position.y = 0.16;
const techo = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.3, 0.22, 4, 1), nieve);
techo.rotation.y = Math.PI / 4; techo.scale.set(1.15, 1, 0.95); techo.position.y = 0.43; casa.add(techo);
const luzVentana = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb04a, emissiveIntensity: 4 });
for (const x of [-0.1, 0.1]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.1), luzVentana); v.position.set(x, 0.18, 0.171); casa.add(v); }
const calor = new THREE.PointLight(0xffa94d, 1.2, 1.2); calor.position.set(0, 0.2, 0.35); casa.add(calor);

const pinoMat = new THREE.MeshStandardMaterial({ color: 0x11241b, roughness: 0.8 });
for (const [x, z, s] of [[-0.75, -0.35, 1], [-0.95, 0.15, 0.7], [0.85, -0.55, 0.85], [-0.4, -0.85, 0.75], [0.6, -0.95, 0.6]]) {
  const p = new THREE.Mesh(new THREE.ConeGeometry(0.16 * s, 0.55 * s, 7), pinoMat);
  p.position.set(x, alturaNieve(x, z) + 0.26 * s, z); p.castShadow = true; globo.add(p);
}

/* Un objeto por día, en espiral sobre la nieve */
const forma = (puntos) => new THREE.ExtrudeGeometry(new THREE.Shape(puntos.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).center();
const corazon = forma(Array.from({ length: 60 }, (_, i) => { const t = i / 60 * Math.PI * 2; return [16 * Math.sin(t) ** 3 / 160, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 160]; }));
const estrella = forma(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.045 : 0.11, a = i / 10 * Math.PI * 2 + Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; }));
const colores = [0x7d1424, 0xece5d8, 0xc9a05a, 0x0c0c0d];
function objetoDelDia(d, i) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color: d === 25 ? 0x9e1b2f : colores[i % 4], roughness: 0.3, clearcoat: 1, emissive: 0xffb04a, emissiveIntensity: 0 });
  const tipo = d === 25 ? "corazon" : ["regalo", "corazon", "esfera", "estrella", "regalo"][i % 5];
  if (tipo === "regalo") {
    const s = 0.13 + (i % 3) * 0.02;
    g.add(new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mat));
    for (const r of [0, Math.PI / 2]) { const c = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 1.02, s * 0.2), i % 4 === 0 ? laton : new THREE.MeshStandardMaterial({ color: 0x7d1424 })); c.rotation.y = r; g.add(c); }
    g.position.y = s / 2;
  } else if (tipo === "esfera") {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 32, 16), mat));
    const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 12), laton); tapa.position.y = 0.075; g.add(tapa);
    g.position.y = 0.07;
  } else {
    g.add(new THREE.Mesh(tipo === "corazon" ? corazon : estrella, tipo === "estrella" ? laton.clone() : mat));
    g.position.y = 0.11;
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.dia = d; } });
  const cont = new THREE.Group(); cont.add(g);
  if (d === 25) { cont.position.set(0, 1.35, 0); cont.scale.setScalar(3.2); }
  else {
    const a = i * 2.39996 + 0.8, r = 0.38 + (i / 19) * 0.75;           // espiral de ángulo dorado
    const x = Math.cos(a) * r, z = Math.sin(a) * r + 0.18;
    cont.position.set(x, alturaNieve(x, z), z); cont.rotation.y = -a;
  }
  cont.scale.multiplyScalar(0.001);
  globo.add(cont);
  return { d, cont, mat, escala: d === 25 ? 3.2 : 1, visto: false };
}
const objetos = DIAS.map(objetoDelDia);

/* Nieve dentro del globo: se asienta y se levanta al sacudir */
const N = 700, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
for (let i = 0; i < N; i++) {
  const v = new THREE.Vector3().randomDirection().multiplyScalar(Math.cbrt(Math.random()) * (R - 0.15)).add(C);
  pos.set([v.x, v.y, v.z], i * 3);
}
const geoNieve = new THREE.BufferGeometry(); geoNieve.setAttribute("position", new THREE.BufferAttribute(pos, 3));
globo.add(new THREE.Points(geoNieve, new THREE.PointsMaterial({ size: 0.035, map: texturaCopo(), transparent: true, depthWrite: false })));
let energia = 1;  // arranca sacudido: es la entrada

/* Cristal */
// Cristal transparente (sin transmission: así se ve el nombre de fondo a través del vidrio)
const cristal = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.MeshPhysicalMaterial({
  color: 0xffffff, roughness: 0, metalness: 0, clearcoat: 1, clearcoatRoughness: 0, transparent: true, opacity: 0.12, depthWrite: false, envMapIntensity: 1.2
}));
cristal.position.copy(C); cristal.renderOrder = 2; globo.add(cristal);

/* Cámara y control */
const ctrl = new OrbitControls(camara, m.lienzo);
Object.assign(ctrl, { enablePan: false, enableZoom: false, enableDamping: true, rotateSpeed: 0.6, minPolarAngle: 1.05, maxPolarAngle: 1.55 });
const mirada = new THREE.Vector3(0, 0.95, 0);
let distancia = 9, enfoque = null;  // enfoque: objeto al que la cámara se acerca
m.alAjustar((w, h) => {
  const tan = Math.tan(THREE.MathUtils.degToRad(15));
  distancia = Math.max(9.5, 2.1 / (tan * w / h));
});
camara.position.set(0, 6, quieto ? 9.5 : 22); ctrl.target.copy(mirada);

/* Sacudir: la velocidad del arrastre mete energía y ladea el globo */
let ultimo = null, ladeo = new THREE.Vector2();
m.lienzo.addEventListener("pointermove", e => {
  if (e.buttons && ultimo) {
    const dx = e.clientX - ultimo[0], dy = e.clientY - ultimo[1];
    energia = Math.min(1.5, energia + Math.hypot(dx, dy) * 0.004);
    ladeo.x += dy * 0.002; ladeo.y += dx * 0.002;
  }
  ultimo = [e.clientX, e.clientY];
  const t = m.tocar(e, objetos.map(o => o.cont));
  m.lienzo.style.cursor = t ? "pointer" : "grab";
});

function abrir(d) {
  if (d > diaHoy()) return avisarBloqueado(d);
  const o = objetos.find(o => o.d === d);
  o.visto = true; enfoque = o;
  setTimeout(() => mostrarTarjeta(d, () => { enfoque = null; }), quieto ? 0 : 1100);
}
m.alTocar(e => { const t = m.tocar(e, objetos.map(o => o.cont)); if (t) abrir(t.object.userData.dia); });
prepararDias(abrir);
alCambiarDia(() => { energia = 1; objetos.forEach(o => o.visto = false); });

const objetivo = new THREE.Vector3(), tmp = new THREE.Vector3();
m.animar((dt, t) => {
  const hoy = diaHoy();
  // Objetos: aparecen los que ya tocan; el de hoy brilla
  for (const o of objetos) {
    const s = o.d <= hoy ? o.escala : 0.001;
    o.cont.scale.setScalar(acercar(o.cont.scale.x, s, dt, 4));
    o.mat.emissiveIntensity = o.d === hoy && !o.visto ? 0.6 + 0.5 * Math.sin(t * 3) : 0;
    if (o.d === 25) o.cont.rotation.y += dt * 0.6;
    else o.cont.children[0].position.y = (o.cont.children[0].userData.y ??= o.cont.children[0].position.y) + (o.d === hoy ? Math.sin(t * 2) * 0.02 : 0);
  }
  // Nieve
  energia *= quieto ? 0 : Math.pow(0.55, dt);
  ladeo.multiplyScalar(Math.pow(0.02, dt));
  globo.rotation.x = acercar(globo.rotation.x, THREE.MathUtils.clamp(ladeo.x, -0.15, 0.15), dt, 8);
  globo.rotation.z = acercar(globo.rotation.z, THREE.MathUtils.clamp(-ladeo.y, -0.15, 0.15), dt, 8);
  for (let i = 0; i < N; i++) {
    const k = i * 3;
    let x = pos[k], y = pos[k + 1], z = pos[k + 2];
    const piso = alturaNieve(x, z) + 0.02;
    // remolino alrededor del eje + empuje hacia arriba con la energía
    vel[k] += (-(z) * 1.6 - x * 0.3) * energia * dt + (Math.random() - 0.5) * energia * dt * 4;
    vel[k + 2] += ((x) * 1.6 - z * 0.3) * energia * dt + (Math.random() - 0.5) * energia * dt * 4;
    vel[k + 1] += (energia * 2.6 * Math.random() - 0.35) * dt;
    for (let j = 0; j < 3; j++) vel[k + j] *= Math.pow(0.25, dt);
    x += vel[k] * dt; y += vel[k + 1] * dt; z += vel[k + 2] * dt;
    if (y < piso) { y = piso; vel[k] = vel[k + 1] = vel[k + 2] = 0; }
    tmp.set(x, y, z).sub(C);
    if (tmp.length() > R - 0.08) { tmp.setLength(R - 0.08).add(C); x = tmp.x; y = tmp.y; z = tmp.z; vel[k] *= -0.3; vel[k + 1] *= -0.3; vel[k + 2] *= -0.3; }
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
  }
  geoNieve.attributes.position.needsUpdate = true;

  // Cámara: entrada desde lejos, o acercarse al objeto abierto
  if (enfoque) {
    enfoque.cont.getWorldPosition(objetivo);
    ctrl.target.lerp(objetivo, Math.min(dt * 3, 1));
    tmp.copy(objetivo).add(new THREE.Vector3(0, 0.35, 1.1));
    camara.position.lerp(tmp, Math.min(dt * 2.5, 1));
    ctrl.enabled = false;
  } else {
    ctrl.enabled = true;
    ctrl.target.lerp(mirada, Math.min(dt * 3, 1));
    const d = camara.position.distanceTo(ctrl.target);
    if (Math.abs(d - distancia) > 0.01) camara.position.sub(ctrl.target).setLength(acercar(d, distancia, dt, 1.6)).add(ctrl.target);
  }
  ctrl.update();
});
