// Aquí va el contenido de cada día. Cambia los textos de ejemplo por los reales.
//
// Campos que puede tener cada día:
//   tipo:    "Carta", "Canción", "Vale", "Foto", "Reto", "Regalo"
//   titulo:  el título grande
//   texto:   lista de párrafos
//   cancion: { nombre, artista, enlace }   (enlace opcional, por ejemplo de Spotify)
//   vale:    el texto del vale
//   foto:    ruta de la foto, por ejemplo "fotos/09.jpg"
//   pista:   dónde buscar un regalo físico

export const FIRMA = "Mafer";
export const PARA = "Dani";

export const REGALOS = {
  6: { tipo: "Carta", titulo: "Empieza la cuenta", texto: ["Desde junio, diciembre se veía lejísimos. Ya llegó.", "Cada día de aquí a Navidad hay un disco para ti en esta pared. Hoy solo quería decirte que me encanta ser tu persona."] },
  7: { tipo: "Canción", titulo: "La primera del mixtape", cancion: { nombre: "Nombre de la canción", artista: "Banda" }, texto: ["Por qué esta canción me recuerda a ti."] },
  8: { tipo: "Vale", titulo: "Hoy mandas tú", vale: "Tú eliges la peli, sin quejas", texto: ["Válido cualquier noche de diciembre."] },
  9: { tipo: "Foto", titulo: "Nuestra primera foto", foto: "fotos/09.jpg", texto: ["Lo que pasó ese día."] },
  10: { tipo: "Reto", titulo: "¿Cuánto sabes de nosotros?", texto: ["Cinco preguntas. Si aciertas todas, hay premio."] },
  11: { tipo: "Canción", titulo: "La segunda del mixtape", cancion: { nombre: "Nombre de la canción", artista: "Banda" }, texto: ["Por qué esta canción."] },
  12: { tipo: "Regalo", titulo: "Algo para hoy", pista: "Dónde buscarlo.", texto: ["Pista para encontrar el regalo."] },
  13: { tipo: "Carta", titulo: "Cosas que me encantan de ti", texto: ["La lista."] },
  14: { tipo: "Vale", titulo: "Cena en mi casa", vale: "Una cena que yo cocino", texto: ["Tú pones la fecha."] },
  15: { tipo: "Foto", titulo: "Un recuerdo", foto: "fotos/15.jpg", texto: ["La historia de esta foto."] },
  16: { tipo: "Reto", titulo: "Adivina la canción", texto: ["Un pedazo de la letra. ¿Cuál es?"] },
  17: { tipo: "Canción", titulo: "La tercera del mixtape", cancion: { nombre: "Nombre de la canción", artista: "Banda" }, texto: ["Por qué esta canción."] },
  18: { tipo: "Vale", titulo: "El próximo concierto", vale: "Te acompaño al concierto que elijas", texto: ["Sin importar qué tan pesado esté."] },
  19: { tipo: "Carta", titulo: "Lo que quiero para 2027", texto: ["Lo que quiero que hagamos juntos."] },
  20: { tipo: "Regalo", titulo: "Algo chiquito", pista: "Dónde buscarlo.", texto: ["Pista para encontrar el regalo."] },
  21: { tipo: "Foto", titulo: "Casi seis meses", foto: "fotos/21.jpg", texto: ["Un collage de estos meses."] },
  22: { tipo: "Reto", titulo: "Búsqueda", texto: ["La primera pista."] },
  23: { tipo: "Canción", titulo: "El mixtape completo", cancion: { nombre: "Diciembre para Dani", artista: "Playlist" }, texto: ["Todas las canciones juntas."] },
  24: { tipo: "Carta", titulo: "Nochebuena", texto: ["La carta de esta noche."] },
  25: { tipo: "Regalo", titulo: "Feliz Navidad", pista: "Dónde está el regalo final.", texto: ["El último disco."] }
};
