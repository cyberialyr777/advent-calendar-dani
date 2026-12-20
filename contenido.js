// Aquí va el contenido de cada día. Cambia los textos de ejemplo por los reales.
//
// Campos que puede tener cada día:
//   tipo:    "Carta", "Canción", "Vale", "Foto", "Reto", "Regalo"
//   titulo:  el título grande (opcional)
//   texto:   lista de párrafos
//   cancion: { nombre, artista, enlace }   (enlace opcional, por ejemplo de Spotify)
//   vale:    el texto del vale
//   foto:    ruta de la foto, por ejemplo "fotos/09.jpg"
//   pista:   dónde buscar un regalo físico
//   audio:   ruta de un audio que se oye en la página, por ejemplo "audios/22.m4a"

export const FIRMA = "Mafer";
export const PARA = "Dani";

export const REGALOS = {
  8: { tipo: "Carta", texto: ["Hola amor, espero te guste mucho este regalo. Lo hice especialmente para ti. Feliz Navidad ❤️"] },
  9: { tipo: "Canción", cancion: { nombre: "LOVE. (feat. Zacari)", artista: "Kendrick Lamar", enlace: "https://music.apple.com/mx/song/love-feat-zacari/1440881708" }, texto: ["Te dedico esta canción, amor. Me recuerda a ti."] },
  10: { tipo: "Vale", vale: "Una noche de peli, tú eliges", texto: ["Tú escoges la película y yo no me quejo, aunque sea de comedia o una súper indie y pretenciosa."] },
  11: { tipo: "Reto", texto: ["¿Dónde fue nuestra primera cita? ¿Cómo iba vestida yo?", "Mándame tus respuestas. Si aciertas las dos, te ganas un premio."] },
  12: { tipo: "Foto", foto: "fotos/12.jpg", texto: ["Nuestra primera foto juntos. Te amo mucho."] },
  13: { tipo: "Carta", titulo: "Cosas que me encantan de ti", texto: ["Me encanta la gran amabilidad que tienes, lo servicial que eres, tu paciencia y la devoción tan grande que puedes llegar a tener por mi amor.", "También me gusta la gran dedicación que le das a tu trabajo y a tus proyectos.", "Todo eso te hace tú, así que por eso te amo."] },
  14: { tipo: "Canción", cancion: { nombre: "Futile Devices (Doveman Remix)", artista: "Sufjan Stevens", enlace: "https://music.apple.com/mx/song/futile-devices-doveman-remix/1304616719" }, texto: ["La canción que me pongo cuando te extraño."] },
  15: { tipo: "Vale", vale: "Una cena que yo te cocino", texto: ["Tú pones la fecha."] },
  16: { tipo: "Reto", texto: ["Te dejo un pedacito de letra: “So close, no matter how far”. ¿De qué canción es?", "Si adivinas, tú eliges el plan del fin de semana."] },
  17: { tipo: "Foto", foto: "fotos/17.jpg", texto: ["Uno de mis recuerdos favoritos contigo ❤️ Te ves muy guapo."] },
  18: { tipo: "Vale", vale: "Una noche escuchando tus discos favoritos", texto: ["Completos, sin saltarnos ninguna canción."] },
  19: { tipo: "Carta", titulo: "Lo que quiero para 2027 contigo", texto: ["Saber más de ti. Pasar más tiempo juntos sin tener que estar en el trabajo. Ver más películas que te gusten a ti."] },
  20: { tipo: "Carta", texto: ["Sueño despierta con que vayamos de viaje por toda Europa. Me imagino que serían nuestros recuerdos más felices de todos, y de verdad quiero que lo hagamos."] },
  21: { tipo: "Foto", foto: "fotos/21.jpg", texto: ["Seis meses de nosotros."] },
  22: { tipo: "Audio", foto: "fotos/22.jpg", audio: "audios/22.m4a", texto: ["Aquí te dejo un audio contándote mi recuerdo favorito de nosotros."] },
  23: { tipo: "Canción", cancion: { nombre: "La playlist", artista: "Todas las canciones del calendario", enlace: "https://music.apple.com/mx/playlist/navidad-2026-dani-3/pl.u-WabZZvPte4DzeMg?l=en" }, texto: ["Todas las canciones del calendario en una sola playlist.", "Nothing Else Matters · Metallica", "LOVE. (feat. Zacari) · Kendrick Lamar", "Mystery of Love · Sufjan Stevens", "Wicked Game · Chris Isaak", "Embrace · Pastel Ghost", "Talk talk featuring troye sivan · Charli xcx & Troye Sivan"] },
  24: { tipo: "Carta", pista: "Pregúntame a mí por la pista", texto: ["Hoy tu regalo es una cartita de papel y está escondida en un lugar."] },
  25: { tipo: "Regalo", texto: ["Feliz Navidad, amor. Tu regalo te lo doy yo. Te amo."] }
};
