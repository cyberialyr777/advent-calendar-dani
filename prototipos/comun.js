// Lo que comparten los tres prototipos: fechas, regalos, tarjeta, avisos y el motor 3D.
import * as THREE from "three";
import { EffectComposer } from "./vendor/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/postprocessing/OutputPass.js";

export const PRIMER_DIA = 6, ULTIMO_DIA = 25;
export const DIAS = Array.from({ length: ULTIMO_DIA - PRIMER_DIA + 1 }, (_, i) => PRIMER_DIA + i);
export const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

function diaHoyMexico() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City", month: "numeric", day: "numeric" })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return +p.month === 12 ? +p.day : (+p.month < 12 ? 0 : 99);
}
let hoy = Math.min(Math.max(diaHoyMexico(), PRIMER_DIA), ULTIMO_DIA);
export const diaHoy = () => hoy;
export const fechaLarga = d => new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long" }).format(new Date(2026, 11, d));

// Contenido de ejemplo: se reemplaza por el real
const REGALOS = {
  6: { tipo: "Carta", titulo: "Empieza la cuenta", cuerpo: ["Desde junio, diciembre se veía lejísimos. Ya llegó.", "Cada día de aquí a Navidad vas a tener algo mío esperándote. Hoy solo quería decirte que me encanta ser tu persona."] },
  7: { tipo: "Canción", titulo: "La primera del mixtape", cancion: ["Nombre de la canción", "Banda"], cuerpo: ["Cada canción tiene un porqué. Esta me recuerda a la primera vez que…"] },
  8: { tipo: "Vale", titulo: "Hoy mandas tú", vale: ["Tú eliges la peli", "Válido cualquier noche de diciembre"], cuerpo: ["Sin quejarme. Bueno, casi."] },
  25: { tipo: "El gran día", titulo: "Feliz Navidad", cuerpo: ["Aquí va el regalo final o la última pista para encontrarlo."] }
};
export const regalo = d => REGALOS[d] ?? { tipo: "Sorpresa", titulo: `Día ${d}`, cuerpo: ["Aquí irá el regalo de este día."] };

/* ---------- Interfaz ---------- */
const $ = s => document.querySelector(s);
const escapar = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

let temporizador;
export function avisar(texto) {
  const a = $("#aviso");
  a.textContent = texto; a.classList.add("visible");
  clearTimeout(temporizador); temporizador = setTimeout(() => a.classList.remove("visible"), 2600);
}
export const avisarBloqueado = d => avisar(`El ${d} se abre el ${fechaLarga(d)}.`);

let alCerrar = null, enfocado = null;
export function mostrarTarjeta(d, cerrar) {
  const r = regalo(d), e = escapar;
  let extra = "";
  if (r.cancion) extra = `<div class="cancion"><div class="disco" aria-hidden="true"></div><div><strong>${e(r.cancion[0])}</strong><span>${e(r.cancion[1])}</span></div></div>`;
  if (r.vale) extra = `<div class="vale"><strong>${e(r.vale[0])}</strong><span>${e(r.vale[1])}</span></div>`;
  $("#tarjeta").innerHTML = `<p class="fecha">${e(r.tipo)}, ${fechaLarga(d)}</p>
    <h2 id="tituloTarjeta">${e(r.titulo)}</h2>${extra}
    ${r.cuerpo.map(p => `<p>${e(p)}</p>`).join("")}
    <p class="firma">Mafer</p>
    <button class="cerrar" type="button">Cerrar</button>`;
  $("#velo").classList.add("abierto");
  alCerrar = cerrar; enfocado = document.activeElement;
  $("#tarjeta .cerrar").focus();
}
function cerrarTarjeta() {
  $("#velo").classList.remove("abierto");
  alCerrar?.(); alCerrar = null; enfocado?.focus?.();
}
$("#velo").addEventListener("click", e => { if (e.target.id === "velo" || e.target.closest(".cerrar")) cerrarTarjeta(); });
addEventListener("keydown", e => { if (e.key === "Escape" && $("#velo").classList.contains("abierto")) cerrarTarjeta(); });

// Día simulado (solo prototipo) + botones ocultos para teclado
const cambios = [];
export const alCambiarDia = fn => cambios.push(fn);
export function prepararDias(abrir) {
  const sel = $("#simular"), nav = $("#navTeclado");
  DIAS.forEach(d => sel.add(new Option(`${d} de diciembre`, d, false, d === hoy)));
  const pintar = () => {
    const faltan = 25 - hoy;
    $("#cuenta").textContent = faltan ? `Faltan ${faltan === 1 ? "un día" : faltan + " días"} para Navidad` : "Hoy es Navidad";
    nav.innerHTML = "";
    DIAS.forEach(d => {
      const b = document.createElement("button");
      b.textContent = d <= hoy ? `Abrir el día ${d}` : `Día ${d}, se abre el ${fechaLarga(d)}`;
      b.onclick = () => abrir(d); nav.append(b);
    });
  };
  sel.onchange = () => { hoy = +sel.value; pintar(); cambios.forEach(f => f(hoy)); };
  pintar();
}

/* ---------- Motor: render con brillo (bloom) ---------- */
export function crearMotor({ fov = 35, brillo = 0.7, umbral = 0.82 } = {}) {
  const lienzo = $("#escena");
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(fov, 1, 0.1, 200);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(escena, camara));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), brillo, 0.5, umbral);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const alAjustar = [];
  const ajustar = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    alAjustar.forEach(f => f(w, h));
  };
  addEventListener("resize", ajustar);
  const reloj = new THREE.Clock();
  const motor = {
    renderer, escena, camara, lienzo, bloom,
    alAjustar: f => { alAjustar.push(f); ajustar(); },
    // Devuelve el objeto 3D tocado que tenga userData.dia
    tocar(e, objetos) {
      const p = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      const r = new THREE.Raycaster(); r.setFromCamera(p, camara);
      return r.intersectObjects(objetos, true).find(h => h.object.userData.dia !== undefined || h.object.userData.zona);
    },
    // Clic que no fue arrastre
    alTocar(fn) {
      let ini;
      lienzo.addEventListener("pointerdown", e => ini = [e.clientX, e.clientY]);
      lienzo.addEventListener("pointerup", e => { if (ini && Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) < 6) fn(e); });
    },
    animar(fn) {
      const cuadro = () => { const dt = Math.min(reloj.getDelta(), 0.05); fn(dt, reloj.elapsedTime); composer.render(); requestAnimationFrame(cuadro); };
      cuadro();
    }
  };
  ajustar();
  return motor;
}

// Copos de nieve como textura redonda
export function texturaCopo() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "#fff"); gr.addColorStop(0.35, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// Suavizado: va de a hacia b
export const acercar = (a, b, dt, v = 5) => a + (b - a) * (quieto ? 1 : Math.min(dt * v, 1));
