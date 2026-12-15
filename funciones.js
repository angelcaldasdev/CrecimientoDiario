/* ==========================================================
   Crecimiento Diario - Lógica de la página (versión renovada)
   Usa la lista "listaDeArticulos" definida en articulos.js

   Contenido:
   1.  Utilidades generales
   2.  Tema claro / oscuro
   3.  Frase del día y cifras
   4.  Tarjetas, filtros y buscador de artículos
   5.  Lectura de un artículo completo (con rutas por #)
   6.  Menú, cabecera y secciones activas
   7.  Animaciones al hacer scroll
   8.  Reto de 7 días
   9.  Cuentas de usuario y suscripción
   10. Formulario de contacto
   11. Inicio
   ========================================================== */

// ---------- 1. Utilidades generales ----------
// Tonos de azul para diferenciar categorías (acorde a la paleta negro, azul y blanco)
const colores = ["#2F6BFF", "#4F86FF", "#2563EB", "#3B82F6", "#1D4ED8", "#5E8BFF", "#0EA5E9"];

// Convierte un título en un texto para la URL: "Por qué empezar" -> "por-que-empezar"
function crearSlug(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// A cada artículo se le agrega su "slug" y su número de minutos de lectura
const articulos = listaDeArticulos.map((articulo) => ({
  ...articulo,
  slug: crearSlug(articulo.titulo),
  minutos: calcularMinutosDeLectura(articulo.contenido)
}));

// Cada categoría tiene siempre el mismo color
const listaCategorias = [...new Set(articulos.map((a) => a.categoria))];
function colorDeCategoria(categoria) {
  return colores[listaCategorias.indexOf(categoria) % colores.length];
}

function formatearFecha(textoFecha) {
  // Se agrega la hora para evitar desfases de zona horaria
  const fecha = new Date(textoFecha + "T00:00:00");
  return fecha.toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" });
}

function calcularMinutosDeLectura(parrafos) {
  const totalPalabras = parrafos.join(" ").split(/\s+/).length;
  return Math.max(1, Math.round(totalPalabras / 200)); // ~200 palabras por minuto
}

// Lee y guarda datos en el navegador sin romper la página si falla
function leerGuardado(clave, valorPorDefecto) {
  try {
    const texto = localStorage.getItem(clave);
    return texto ? JSON.parse(texto) : valorPorDefecto;
  } catch (error) {
    return valorPorDefecto;
  }
}
function guardar(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (error) { /* modo privado */ }
}

// Aviso flotante breve
const elementoAviso = document.getElementById("aviso");
let temporizadorAviso;
function mostrarAviso(mensaje) {
  elementoAviso.textContent = mensaje;
  elementoAviso.classList.add("visible");
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => elementoAviso.classList.remove("visible"), 3200);
}

// ---------- 2. Tema claro / oscuro ----------
const botonTema = document.getElementById("botonTema");
const iconoTema = document.getElementById("iconoTema");

function aplicarTema(tema) {
  document.documentElement.setAttribute("data-tema", tema);
  iconoTema.textContent = tema === "oscuro" ? "☼" : "☾"; // muestra el tema al que se cambiará
  try { localStorage.setItem("cd_tema", tema); } catch (error) { /* sin guardado */ }
}

botonTema.addEventListener("click", () => {
  const actual = document.documentElement.getAttribute("data-tema");
  aplicarTema(actual === "oscuro" ? "claro" : "oscuro");
});

// ---------- 3. Frase del día y cifras ----------
const frasesMotivadoras = [
  "Un pequeño paso hoy vale más que un gran plan mañana.",
  "No tienes que ser perfecto, solo constante.",
  "Cada día es una nueva oportunidad para empezar de nuevo.",
  "Lo que haces todos los días importa más que lo que haces de vez en cuando.",
  "Tu futuro se construye con lo que decides hoy.",
  "Avanzar despacio sigue siendo avanzar.",
  "La disciplina es un acto de cariño hacia tu yo del futuro."
];

const elementoFrase = document.getElementById("fraseDelDia");
const botonNuevaFrase = document.getElementById("botonNuevaFrase");

// La frase inicial cambia cada día según la fecha
let indiceFraseActual = Math.floor(Date.now() / 86400000) % frasesMotivadoras.length;

function mostrarFrase() {
  elementoFrase.textContent = frasesMotivadoras[indiceFraseActual];
}

botonNuevaFrase.addEventListener("click", () => {
  elementoFrase.classList.add("cambiando");
  setTimeout(() => {
    indiceFraseActual = (indiceFraseActual + 1) % frasesMotivadoras.length;
    mostrarFrase();
    elementoFrase.classList.remove("cambiando");
  }, 300);
});

// Contador animado para las cifras de la portada
function animarContador(elemento, meta) {
  const duracion = 1200;
  const inicio = performance.now();
  function paso(ahora) {
    const avance = Math.min((ahora - inicio) / duracion, 1);
    elemento.textContent = Math.round(meta * (1 - Math.pow(1 - avance, 3)));
    if (avance < 1) requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
}

function mostrarCifras() {
  const totalMinutos = articulos.reduce((suma, a) => suma + a.minutos, 0);
  animarContador(document.getElementById("cifraArticulos"), articulos.length);
  animarContador(document.getElementById("cifraCategorias"), listaCategorias.length);
  animarContador(document.getElementById("cifraMinutos"), totalMinutos);
}

// ---------- 4. Tarjetas, filtros y buscador ----------
const contenedorArticulos = document.getElementById("listaArticulos");
const contenedorFiltros = document.getElementById("filtrosCategorias");
const campoBuscador = document.getElementById("buscadorArticulos");
const mensajeSinResultados = document.getElementById("sinResultados");
let categoriaSeleccionada = "Todos";
let textoBusqueda = "";

// Crea una tarjeta (sirve para la lista principal y para "relacionados")
function crearTarjeta(articulo, indiceRetraso) {
  const tarjeta = document.createElement("a");
  tarjeta.className = "tarjeta revelar";
  tarjeta.href = `#articulo/${articulo.slug}`;
  tarjeta.style.setProperty("--acento", colorDeCategoria(articulo.categoria));
  tarjeta.style.setProperty("--retraso", `${Math.min(indiceRetraso, 8) * 0.06}s`);

  const etiqueta = document.createElement("span");
  etiqueta.className = "etiqueta-cat";
  etiqueta.textContent = articulo.categoria;

  const titulo = document.createElement("h3");
  titulo.textContent = articulo.titulo;

  const resumen = document.createElement("p");
  resumen.className = "resumen";
  resumen.textContent = articulo.resumen;

  const pie = document.createElement("div");
  pie.className = "tarjeta-pie";
  const datos = document.createElement("span");
  datos.textContent = `${formatearFecha(articulo.fecha)} · ${articulo.minutos} min`;
  const leer = document.createElement("span");
  leer.className = "leer-mas";
  leer.innerHTML = "Leer <span>→</span>";
  pie.append(datos, leer);

  tarjeta.append(etiqueta, titulo, resumen, pie);
  return tarjeta;
}

function dibujarArticulos() {
  contenedorArticulos.textContent = ""; // limpiar antes de dibujar
  const busqueda = textoBusqueda.trim().toLowerCase();

  const articulosFiltrados = articulos.filter((articulo) => {
    const coincideCategoria = categoriaSeleccionada === "Todos" || articulo.categoria === categoriaSeleccionada;
    const coincideTexto = !busqueda ||
      `${articulo.titulo} ${articulo.resumen} ${articulo.categoria}`.toLowerCase().includes(busqueda);
    return coincideCategoria && coincideTexto;
  });

  articulosFiltrados.forEach((articulo, indice) => contenedorArticulos.appendChild(crearTarjeta(articulo, indice)));
  mensajeSinResultados.hidden = articulosFiltrados.length > 0;
  observarRevelados(contenedorArticulos);
}

function dibujarFiltros() {
  ["Todos", ...listaCategorias].forEach((nombreCategoria) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = nombreCategoria;
    boton.setAttribute("aria-pressed", String(nombreCategoria === categoriaSeleccionada));

    boton.addEventListener("click", () => {
      categoriaSeleccionada = nombreCategoria;
      contenedorFiltros.querySelectorAll("button").forEach((otro) =>
        otro.setAttribute("aria-pressed", String(otro === boton))
      );
      dibujarArticulos();
    });

    contenedorFiltros.appendChild(boton);
  });
}

campoBuscador.addEventListener("input", () => {
  textoBusqueda = campoBuscador.value;
  dibujarArticulos();
});

// ---------- 5. Lectura de un artículo completo ----------
const vistaInicio = document.getElementById("vistaInicio");
const vistaArticulo = document.getElementById("vistaArticulo");
const barraProgreso = document.getElementById("barraProgreso");
const cuerpoLectura = document.getElementById("lecturaCuerpo");
const botonLetra = document.getElementById("botonLetra");
const botonCopiar = document.getElementById("botonCopiar");
let articuloAbierto = null;

function mostrarArticulo(articulo) {
  articuloAbierto = articulo;
  vistaInicio.hidden = true;
  vistaArticulo.hidden = false;
  document.title = `${articulo.titulo} | Crecimiento Diario`;

  document.getElementById("lecturaMeta").textContent =
    `${articulo.categoria} · ${formatearFecha(articulo.fecha)} · ${articulo.minutos} min de lectura`;
  document.getElementById("lecturaTitulo").textContent = articulo.titulo;
  document.getElementById("lecturaResumen").textContent = articulo.resumen;

  // Párrafos (cada uno aparece con un pequeño retraso)
  cuerpoLectura.textContent = "";
  articulo.contenido.forEach((textoParrafo, posicion) => {
    const parrafo = document.createElement("p");
    parrafo.textContent = textoParrafo;
    parrafo.style.animationDelay = `${0.15 + posicion * 0.18}s`;
    cuerpoLectura.appendChild(parrafo);
  });

  dibujarNavegacionLectura(articulo);
  dibujarRelacionados(articulo);
  window.scrollTo({ top: 0, behavior: "instant" });
  actualizarProgreso();
}

function dibujarNavegacionLectura(articulo) {
  const contenedor = document.getElementById("lecturaNav");
  contenedor.textContent = "";
  const posicion = articulos.indexOf(articulos.find((a) => a.slug === articulo.slug));
  const masNuevo = articulos[posicion - 1];
  const masAntiguo = articulos[posicion + 1];

  function crearEnlace(destino, etiqueta) {
    const enlace = document.createElement("a");
    enlace.href = `#articulo/${destino.slug}`;
    const pequeno = document.createElement("small");
    pequeno.textContent = etiqueta;
    const fuerte = document.createElement("strong");
    fuerte.textContent = destino.titulo;
    enlace.append(pequeno, fuerte);
    return enlace;
  }

  // Si no hay anterior o siguiente, se deja un hueco para mantener la cuadrícula
  contenedor.appendChild(masNuevo ? crearEnlace(masNuevo, "← Más reciente") : document.createElement("span"));
  contenedor.appendChild(masAntiguo ? crearEnlace(masAntiguo, "Anterior →") : document.createElement("span"));
}

function dibujarRelacionados(articulo) {
  const seccion = document.getElementById("lecturaRelacionados");
  const lista = document.getElementById("listaRelacionados");
  lista.textContent = "";

  // Primero los de la misma categoría; si faltan, se completa con otros
  const mismos = articulos.filter((a) => a.slug !== articulo.slug && a.categoria === articulo.categoria);
  const otros = articulos.filter((a) => a.slug !== articulo.slug && a.categoria !== articulo.categoria);
  const sugeridos = [...mismos, ...otros].slice(0, 3);

  seccion.hidden = sugeridos.length === 0;
  sugeridos.forEach((a, indice) => {
    const tarjeta = crearTarjeta(a, indice);
    tarjeta.classList.add("visible"); // ya visibles, sin esperar el scroll
    lista.appendChild(tarjeta);
  });
}

function actualizarProgreso() {
  if (vistaArticulo.hidden) {
    barraProgreso.style.width = "0";
    return;
  }
  const alturaTotal = document.documentElement.scrollHeight - window.innerHeight;
  const porcentaje = alturaTotal > 0 ? (window.scrollY / alturaTotal) * 100 : 0;
  barraProgreso.style.width = `${Math.min(100, porcentaje)}%`;
}

botonLetra.addEventListener("click", () => {
  const activada = cuerpoLectura.classList.toggle("letra-grande");
  botonLetra.setAttribute("aria-pressed", String(activada));
  botonLetra.textContent = activada ? "Aa Letra normal" : "Aa Letra grande";
});

botonCopiar.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    mostrarAviso("Enlace copiado");
  } catch (error) {
    mostrarAviso("No se pudo copiar. Copia la dirección desde el navegador.");
  }
});

// Decide qué vista mostrar según lo que haya después del # en la dirección
function mostrarInicio(idSeccion) {
  articuloAbierto = null;
  vistaArticulo.hidden = true;
  vistaInicio.hidden = false;
  document.title = "Crecimiento Diario | Pequeños pasos, grandes cambios";
  actualizarProgreso();

  requestAnimationFrame(() => {
    const destino = idSeccion ? document.getElementById(idSeccion) : null;
    if (destino) destino.scrollIntoView(); else window.scrollTo(0, 0);
    observarRevelados(document);
  });
}

function enrutar() {
  const ruta = decodeURIComponent(window.location.hash.slice(1));
  if (ruta.startsWith("articulo/")) {
    const articulo = articulos.find((a) => a.slug === ruta.slice("articulo/".length));
    if (articulo) { mostrarArticulo(articulo); return; }
  }
  // Solo se mueve el scroll si veníamos de un artículo; si no, el navegador ya lo hace
  if (!vistaArticulo.hidden || !ruta) mostrarInicio(ruta);
}

window.addEventListener("hashchange", enrutar);

// ---------- 6. Menú, cabecera y secciones activas ----------
const cabecera = document.getElementById("cabecera");
const botonMenu = document.getElementById("botonMenu");
const menuPrincipal = document.getElementById("menuPrincipal");
const enlacesMenu = menuPrincipal.querySelectorAll("a");

botonMenu.addEventListener("click", () => {
  const abierto = menuPrincipal.classList.toggle("abierto");
  botonMenu.setAttribute("aria-expanded", String(abierto));
});
enlacesMenu.forEach((enlace) =>
  enlace.addEventListener("click", () => {
    menuPrincipal.classList.remove("abierto");
    botonMenu.setAttribute("aria-expanded", "false");
  })
);

window.addEventListener("scroll", () => {
  cabecera.classList.toggle("con-sombra", window.scrollY > 10);
  actualizarProgreso();
}, { passive: true });

// Resalta en el menú la sección que se está viendo
const observadorSecciones = new IntersectionObserver((entradas) => {
  entradas.forEach((entrada) => {
    if (!entrada.isIntersecting) return;
    const id = entrada.target.dataset.seccionId;
    enlacesMenu.forEach((enlace) => enlace.classList.toggle("activo", enlace.dataset.seccion === id));
  });
}, { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("[data-seccion-id]").forEach((seccion) => observadorSecciones.observe(seccion));

// ---------- 7. Animaciones al hacer scroll ----------
const observadorRevelar = new IntersectionObserver((entradas) => {
  entradas.forEach((entrada) => {
    if (entrada.isIntersecting) {
      entrada.target.classList.add("visible");
      observadorRevelar.unobserve(entrada.target);
    }
  });
}, { threshold: 0.12 });

function observarRevelados(contenedor) {
  contenedor.querySelectorAll(".revelar:not(.visible)").forEach((elemento) => observadorRevelar.observe(elemento));
}

// ---------- 8. Reto de 7 días ----------
const contenedorDias = document.getElementById("retoDias");
const textoEstadoReto = document.getElementById("retoEstado");
const barraReto = document.getElementById("retoBarra");
let diasCumplidos = leerGuardado("cd_reto", []); // lista de días marcados, ej. [0, 1, 4]

function dibujarReto() {
  contenedorDias.textContent = "";
  for (let dia = 0; dia < 7; dia++) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = `Día ${dia + 1}`;
    boton.setAttribute("aria-pressed", String(diasCumplidos.includes(dia)));
    boton.addEventListener("click", () => {
      diasCumplidos = diasCumplidos.includes(dia)
        ? diasCumplidos.filter((d) => d !== dia)
        : [...diasCumplidos, dia];
      guardar("cd_reto", diasCumplidos);
      dibujarReto();
      if (diasCumplidos.length === 7) mostrarAviso("¡Completaste tu reto de 7 días!");
    });
    contenedorDias.appendChild(boton);
  }

  const cantidad = diasCumplidos.length;
  barraReto.style.width = `${(cantidad / 7) * 100}%`;
  textoEstadoReto.textContent = cantidad === 0
    ? "Aún no marcas ningún día. ¡Empieza hoy!"
    : cantidad === 7
      ? "¡Reto completado! Eso es constancia."
      : `Llevas ${cantidad} de 7 días. ¡Sigue así!`;
}

document.getElementById("retoReiniciar").addEventListener("click", () => {
  diasCumplidos = [];
  guardar("cd_reto", diasCumplidos);
  dibujarReto();
});

// ---------- 9. Cuentas de usuario y suscripción ----------
/*
   IMPORTANTE: esta página está en GitHub Pages (no tiene servidor).
   Por eso las cuentas se guardan SOLO en el navegador de cada persona
   (localStorage). Sirve para practicar y para mostrar el flujo completo,
   pero no es seguridad real ni envía correos.
   Para cuentas reales hay que conectar un servicio como Firebase Authentication.
*/
const CLAVE_USUARIOS = "cd_usuarios";
const CLAVE_SESION = "cd_sesion";
const CLAVE_SUSCRIPTORES = "cd_suscriptores";

const ventanaAuth = document.getElementById("ventanaAuth");
const tituloAuth = document.getElementById("tituloAuth");
const pestanaIngresar = document.getElementById("pestanaIngresar");
const pestanaRegistro = document.getElementById("pestanaRegistro");
const formIngresar = document.getElementById("formIngresar");
const formRegistro = document.getElementById("formRegistro");
const mensajeIngresar = document.getElementById("mensajeIngresar");
const mensajeRegistro = document.getElementById("mensajeRegistro");

const botonAbrirAuth = document.getElementById("botonAbrirAuth");
const chipUsuario = document.getElementById("chipUsuario");
const nombreUsuario = document.getElementById("nombreUsuario");
const avatarUsuario = document.getElementById("avatarUsuario");
const saludoUsuario = document.getElementById("saludoUsuario");

const correoValido = (correo) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo);

// Convierte la contraseña en un código (hash) para no guardarla en texto plano
async function cifrarClave(clave, correo) {
  const texto = `${correo}::${clave}`;
  if (window.crypto && crypto.subtle) {
    const datos = new TextEncoder().encode(texto);
    const hash = await crypto.subtle.digest("SHA-256", datos);
    return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  return btoa(unescape(encodeURIComponent(texto))); // alternativa si el navegador no soporta crypto
}

function obtenerSesion() {
  const sesion = leerGuardado(CLAVE_SESION, null);
  if (!sesion) return null;
  return leerGuardado(CLAVE_USUARIOS, []).find((u) => u.correo === sesion.correo) || null;
}

function agregarSuscriptor(correo) {
  const lista = leerGuardado(CLAVE_SUSCRIPTORES, []);
  if (lista.includes(correo)) return false;
  lista.push(correo);
  guardar(CLAVE_SUSCRIPTORES, lista);
  return true;
}

function actualizarInterfazSesion() {
  const usuario = obtenerSesion();
  botonAbrirAuth.hidden = Boolean(usuario);
  chipUsuario.hidden = !usuario;

  if (usuario) {
    nombreUsuario.textContent = usuario.nombre.split(" ")[0];
    avatarUsuario.textContent = usuario.nombre.charAt(0).toUpperCase();
    saludoUsuario.textContent = `Hola, ${usuario.nombre.split(" ")[0]}. Qué bueno verte de nuevo`;
    document.getElementById("correoSuscripcion").value = usuario.correo;
  } else {
    saludoUsuario.textContent = "Crecimiento real, sin atajos";
  }
}

function cambiarPestana(modo) {
  const esIngresar = modo === "ingresar";
  pestanaIngresar.setAttribute("aria-selected", String(esIngresar));
  pestanaRegistro.setAttribute("aria-selected", String(!esIngresar));
  formIngresar.hidden = !esIngresar;
  formRegistro.hidden = esIngresar;
  tituloAuth.textContent = esIngresar ? "Bienvenido de nuevo" : "Crea tu cuenta gratis";
  mensajeIngresar.textContent = "";
  mensajeRegistro.textContent = "";
}

function abrirAuth(modo = "ingresar") {
  cambiarPestana(modo);
  if (!ventanaAuth.open) ventanaAuth.showModal();
}

pestanaIngresar.addEventListener("click", () => cambiarPestana("ingresar"));
pestanaRegistro.addEventListener("click", () => cambiarPestana("registro"));
botonAbrirAuth.addEventListener("click", () => abrirAuth("ingresar"));
document.getElementById("botonHeroeAuth").addEventListener("click", () => abrirAuth("registro"));
document.getElementById("botonSuscripcionCuenta").addEventListener("click", () => abrirAuth("registro"));
document.getElementById("botonCerrarAuth").addEventListener("click", () => ventanaAuth.close());
ventanaAuth.addEventListener("click", (evento) => { if (evento.target === ventanaAuth) ventanaAuth.close(); });

// Crear cuenta
formRegistro.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const nombre = document.getElementById("registroNombre").value.trim();
  const correo = document.getElementById("registroCorreo").value.trim().toLowerCase();
  const clave = document.getElementById("registroClave").value;
  const quiereBoletin = document.getElementById("registroSuscribir").checked;

  mensajeRegistro.classList.remove("ok");
  if (nombre.length < 2) { mensajeRegistro.textContent = "Escribe tu nombre."; return; }
  if (!correoValido(correo)) { mensajeRegistro.textContent = "Escribe un correo válido."; return; }
  if (clave.length < 6) { mensajeRegistro.textContent = "La contraseña debe tener al menos 6 caracteres."; return; }

  const usuarios = leerGuardado(CLAVE_USUARIOS, []);
  if (usuarios.some((u) => u.correo === correo)) {
    mensajeRegistro.textContent = "Ese correo ya tiene una cuenta. Inicia sesión.";
    return;
  }

  usuarios.push({ nombre, correo, clave: await cifrarClave(clave, correo), suscrito: quiereBoletin });
  guardar(CLAVE_USUARIOS, usuarios);
  if (quiereBoletin) agregarSuscriptor(correo);
  guardar(CLAVE_SESION, { correo });

  formRegistro.reset();
  ventanaAuth.close();
  actualizarInterfazSesion();
  mostrarAviso(`Bienvenido, ${nombre.split(" ")[0]}. Tu cuenta está lista.`);
});

// Iniciar sesión
formIngresar.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const correo = document.getElementById("ingresarCorreo").value.trim().toLowerCase();
  const clave = document.getElementById("ingresarClave").value;
  mensajeIngresar.classList.remove("ok");

  const usuario = leerGuardado(CLAVE_USUARIOS, []).find((u) => u.correo === correo);
  if (!usuario || usuario.clave !== await cifrarClave(clave, correo)) {
    mensajeIngresar.textContent = "Correo o contraseña incorrectos.";
    return;
  }

  guardar(CLAVE_SESION, { correo });
  formIngresar.reset();
  ventanaAuth.close();
  actualizarInterfazSesion();
  mostrarAviso(`Hola de nuevo, ${usuario.nombre.split(" ")[0]}.`);
});

// Cerrar sesión
document.getElementById("botonSalir").addEventListener("click", () => {
  try { localStorage.removeItem(CLAVE_SESION); } catch (error) { /* sin acceso */ }
  actualizarInterfazSesion();
  mostrarAviso("Cerraste sesión. ¡Vuelve pronto!");
});

// Formulario de suscripción por correo
const formSuscripcion = document.getElementById("formSuscripcion");
const mensajeSuscripcion = document.getElementById("mensajeSuscripcion");

formSuscripcion.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const correo = document.getElementById("correoSuscripcion").value.trim().toLowerCase();

  if (!correoValido(correo)) {
    mensajeSuscripcion.textContent = "Escribe un correo válido.";
    return;
  }
  const esNuevo = agregarSuscriptor(correo);
  mensajeSuscripcion.textContent = esNuevo
    ? "Listo, te suscribiste correctamente."
    : "Ese correo ya estaba suscrito. ¡Gracias!";
  if (esNuevo) mostrarAviso("Gracias por suscribirte.");
});

// ---------- 10. Formulario de contacto ----------
// Abre el programa de correo del visitante con el mensaje ya escrito
document.getElementById("formContacto").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const nombre = document.getElementById("contactoNombre").value.trim();
  const mensaje = document.getElementById("contactoMensaje").value.trim();
  const asunto = encodeURIComponent(`Mensaje desde Crecimiento Diario - ${nombre}`);
  const cuerpo = encodeURIComponent(`${mensaje}\n\n— ${nombre}`);
  window.location.href = `mailto:angel_rafael_01@hotmail.com?subject=${asunto}&body=${cuerpo}`;
});

// ---------- 11. Inicio ----------
document.getElementById("anioActual").textContent = new Date().getFullYear();
aplicarTema(document.documentElement.getAttribute("data-tema") || "claro");
mostrarFrase();
mostrarCifras();
dibujarFiltros();
dibujarArticulos();
dibujarReto();
actualizarInterfazSesion();
observarRevelados(document);
enrutar();