/* =========================================================
   INTOP de Venezuela - Funciones compartidas
   ========================================================= */
const API_URL = "https://script.google.com/macros/s/AKfycbywQxhAKkPPGE6CCXzcECj7qP1ikcbyzJ7loHa_IikFKVaA-BpILMHlczyXuiq51ndy4A/exec";
const EXTRAS_URL = "data/productos-extra.json";   // Modelos con curva que aún no estén en la hoja
const CURVAS_URL = "data/curvas.json";             // Datos de las curvas de rendimiento

// Escapa texto para insertarlo en HTML de forma segura
function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Unifica los nombres de columnas de la hoja (con o sin acento)
function normalizar(p) {
    return {
        Producto: p.Producto || p.Nombre || "",
        Categoria: p.Categoria || p["Categoría"] || "",
        Serie: String(p.Serie || "Genérico").trim(),
        Modelo: String(p.Modelo || "").trim(),
        Potencia: p.Potencia || "",
        Voltaje: p.Voltaje || "",
        Succ_Desc: p.Succ_Desc || "",
        HMAX: p.HMAX || "",
        QMAX: p.QMAX || "",
        AMP: p.AMP || "",
        Imagen: p.Imagen_URL || p.Imagen || "",
        Descripcion: p.Descripcion || p["Descripción"] || "",
        Stock: p.Stock || "",
        Visible: String(p.Visible).toUpperCase() === "TRUE",
        Marca: String(p.Marca || "").trim()
    };
}

const claveModelo = m => String(m || "").trim().toLowerCase();

// Carga los productos de Google Sheets y completa con los modelos nuevos que falten
let _cacheProductos = null;
async function cargarProductos() {
    if (_cacheProductos) return _cacheProductos;
    const [hoja, extras] = await Promise.allSettled([
        fetch(API_URL).then(r => r.json()),
        fetch(EXTRAS_URL).then(r => r.json())
    ]);
    let lista = hoja.status === "fulfilled" && Array.isArray(hoja.value) ? hoja.value.map(normalizar) : [];
    if (extras.status === "fulfilled" && Array.isArray(extras.value)) {
        const existentes = new Set(lista.map(p => claveModelo(p.Modelo)));
        extras.value.map(normalizar).forEach(p => { if (!existentes.has(claveModelo(p.Modelo))) lista.push(p); });
    }
    if (!lista.length) throw new Error("Sin datos");
    _cacheProductos = lista.filter(p => p.Visible && p.Modelo);
    return _cacheProductos;
}

let _cacheCurvas = null;
async function cargarCurvas() {
    if (_cacheCurvas) return _cacheCurvas;
    try { _cacheCurvas = await fetch(CURVAS_URL).then(r => r.json()); }
    catch (e) { _cacheCurvas = {}; }
    return _cacheCurvas;
}
function buscarCurva(curvas, modelo) {
    const k = claveModelo(modelo);
    const nombre = Object.keys(curvas).find(m => claveModelo(m) === k);
    return nombre ? { nombre, ...curvas[nombre] } : null;
}

const urlProducto = modelo => "producto.html?modelo=" + encodeURIComponent(modelo);

// ---------- Navegación ----------
function toggleMenu(forzarCierre) {
    const nav = document.getElementById("navLinks");
    const icono = document.querySelector(".menu-btn i");
    if (!nav) return;
    const abrir = forzarCierre ? false : !nav.classList.contains("abierto");
    nav.classList.toggle("abierto", abrir);
    if (icono) icono.className = abrir ? "fa-solid fa-xmark" : "fa-solid fa-bars";
}
document.addEventListener("click", e => {
    if (e.target.closest(".nav-links a")) toggleMenu(true);
});
window.addEventListener("scroll", () => {
    const nb = document.querySelector(".navbar");
    if (nb) nb.classList.toggle("con-sombra", window.scrollY > 10);
}, { passive: true });

// ---------- Animación al hacer scroll ----------
const observadorRevelar = "IntersectionObserver" in window
    ? new IntersectionObserver(entradas => entradas.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add("visible"); observadorRevelar.unobserve(en.target); }
    }), { rootMargin: "0px 0px -60px 0px" })
    : null;
function activarRevelar(raiz = document) {
    raiz.querySelectorAll(".revelar:not(.visible)").forEach(el => {
        if (observadorRevelar) observadorRevelar.observe(el); else el.classList.add("visible");
    });
}
document.addEventListener("DOMContentLoaded", () => {
    activarRevelar();
    const anio = document.getElementById("anio");
    if (anio) anio.textContent = new Date().getFullYear();
});
