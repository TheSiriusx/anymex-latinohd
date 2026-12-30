const mangayomiSources = [
  {
    "name": "AnimeLatinoHD (catálogo)",
    "id": 1736025641,
    "baseUrl": "https://www.animelatinohd.com",
    "lang": "es",
    "typeSource": "single",
    "iconUrl": "https://raw.githubusercontent.com/TheSiriusx/anymex-latinohd/main/releases/0.1.2/images/catalogo.png",
    "dateFormat": "",
    "dateFormatLocale": "",
    "isNsfw": true,
    "hasCloudflare": false,
    "sourceCodeUrl": "https://raw.githubusercontent.com/TheSiriusx/anymex-latinohd/main/releases/0.1.2/javascript/anime/src/es/animelatinohd.js",
    "apiUrl": "",
    "version": "0.1.2",
    "isManga": false,
    "itemType": 1,
    "isFullData": false,
    "appMinVerReq": "0.5.0",
    "additionalParams": "",
    "sourceCodeLanguage": 1,
    "notes": "Metadatos públicos; episodios solo con autorización documentada. Búsqueda del directorio general.",
    "pkgPath": "anime/src/es/animelatinohd.js"
  }
];

// Adaptador de metadatos públicos. No extrae reproductores de AnimeLatinoHD.
// El catálogo de reproducción solo incluye entradas revisadas por el mantenedor.
const BASE = "https://www.animelatinohd.com";
const AUTHORIZED = [];
const CARD_SELECTOR = '#contenido a[href^="/anime/"]';
const NEXT_SELECTOR = 'nav[aria-label="Paginación"] a[aria-label="Página siguiente"]';
const SLUG = /^\/anime\/[a-z0-9-]+$/;

function absolute(path) {
  if (typeof path !== "string") return "";
  if (path.indexOf(BASE + "/") === 0) return path;
  if (/^\/(?!\/)/.test(path)) return BASE + path;
  return "";
}
function titlePath(url) {
  if (typeof url !== "string") return "";
  let p = url.trim();
  // AnymeX puede guardar una ruta relativa, absoluta o codificada.
  if (/^(?:https?%3a|%2f|anime%2f)/i.test(p)) {
    try { p = decodeURIComponent(p); } catch (_) { return ""; }
  }
  const host = /^(?:https?:)?\/\/(?:www\.)?animelatinohd\.com(?=\/|$)/i;
  if (host.test(p)) p = p.replace(host, "");
  else if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(p)) return "";
  if (p.indexOf("anime/") === 0) p = "/" + p;
  p = p.split(/[?#]/)[0].replace(/\/+$/, "").toLowerCase();
  return SLUG.test(p) ? p : "";
}
function normalizeTitle(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9áéíóúüñ]+/g, " ").trim();
}
function validPage(page) {
  const n = Number(page);
  if (!Number.isInteger(n) || n < 1) throw new Error("Página inválida");
  return n;
}
function textOf(el) { return el && typeof el.text === "string" ? el.text.trim() : ""; }
function entry(path) {
  return AUTHORIZED.find(function (x) { return x.path === path; });
}
function episodeKey(path, index) { return BASE + path + "#authorized-" + index; }

class DefaultExtension extends MProvider {
  constructor() {
    super();
    this.client = new Client();
    this.cache = {};
  }
  async document(url) {
    const response = await this.client.get(url);
    if (!response || typeof response.body !== "string" ||
        (response.statusCode != null && (response.statusCode < 200 || response.statusCode >= 300))) {
      throw new Error("No se pudo consultar el catálogo público");
    }
    return new Document(response.body);
  }
  async list(path, page) {
    const join = path.indexOf("?") === -1 ? "?" : "&";
    const doc = await this.document(BASE + path + join + "page=" + validPage(page));
    const cards = doc.select(CARD_SELECTOR) || [];
    const list = [];
    const seen = {};
    for (const card of cards) {
      const slug = titlePath(card.attr("href"));
      // El puente devuelve un Element vacío, no null, si no hay coincidencia.
      const name = textOf(card.selectFirst("h2")) || textOf(card.selectFirst("h3"));
      if (!slug || !name || seen[slug]) continue;
      seen[slug] = true;
      const img = card.selectFirst("img");
      const cover = img ? absolute(img.attr("src")) : "";
      const item = { name: name, link: BASE + slug, imageUrl: cover, url: BASE + slug };
      this.cache[slug] = item;
      list.push(item);
    }
    const next = doc.selectFirst(NEXT_SELECTOR);
    return { list: list, hasNextPage: list.length > 0 && !!(next && next.attr("href")) };
  }
  async getPopular(page) { return this.list("/latinos", page); }
  // La página /latinos es la única sección de novedades verificada.
  async getLatestUpdates(page) { return this.getPopular(page); }
  async search(query, page, filters) {
    const q = String(query || "").trim();
    if (!q) return this.getPopular(page);
    const result = await this.list("/directorio?search=" + encodeURIComponent(q), page);
    const key = normalizeTitle(q);
    result.list.sort((a, b) => Number(normalizeTitle(b.name) === key) - Number(normalizeTitle(a.name) === key));
    return result;
  }
  getFilterList() { return []; }
  getSourcePreferences() { return []; }
  async resolveTitlePath(input) {
    // Nunca solicita una URL arbitraria. Una portada antigua solo se acepta
    // si coincide inequívocamente con una ficha previamente cargada.
    const url = typeof input === "string" ? input : input && (input.link || input.url || input.name);
    const direct = titlePath(url);
    if (direct) return direct;
    if (typeof url !== "string") return "";
    const value = url.trim();
    if (!value || /^\d+$/.test(value)) return "";
    const known = Object.keys(this.cache).filter(key => {
      const item = this.cache[key];
      return (item.imageUrl && item.imageUrl === value) ||
          key.slice(7) === value.toLowerCase() ||
          normalizeTitle(item.name) === normalizeTitle(value);
    });
    if (known.length === 1) return known[0];
    // Algunas versiones o asignaciones guardan el título/slug en vez del enlace.
    // Busca únicamente coincidencia exacta de metadatos; no elige una secuela.
    if (/^[a-z0-9áéíóúüñ][a-z0-9áéíóúüñ ._!()'’:-]{0,159}$/i.test(value) &&
        !/^[a-z][a-z0-9+.-]*:/i.test(value)) {
      const query = value.replace(/[-_]+/g, " ");
      const found = await this.search(query, 1, []);
      const exact = found.list.filter(item => normalizeTitle(item.name) === normalizeTitle(query));
      if (exact.length === 1) return titlePath(exact[0].link);
    }
    return "";
  }
  async getDetail(url) {
    const path = await this.resolveTitlePath(url);
    if (!path) throw new Error("Ficha no reconocida. Pulsa ¿Título incorrecto? y elige el anime del catálogo.");
    const approved = entry(path);
    const cached = this.cache[path];
    const name = approved ? approved.title : cached ? cached.name : path.slice(7).replace(/-/g, " ");
    const episodes = approved ? approved.episodes.map(function (ep, i) {
      return { name: ep.name, url: episodeKey(path, i), scanlator: "Español latino", dateUpload: null };
    }).reverse() : [];
    return { name: name, title: name, description: approved ? approved.description || "" :
      "Ficha de catálogo. No hay episodios con autorización verificada en esta extensión.",
      imageUrl: cached ? cached.imageUrl : "", link: BASE + path, genre: [], status: 5, author: "", episodes: episodes, chapters: episodes };
  }
  async getVideoList(url) {
    if (typeof url !== "string") return [];
    const match = /^(https:\/\/www\.animelatinohd\.com\/anime\/[a-z0-9-]+)#authorized-(0|[1-9]\d*)$/.exec(url);
    if (!match) return [];
    const approved = entry(titlePath(match[1]));
    const ep = approved && approved.episodes[Number(match[2])];
    if (!ep) return [];
    return [{ url: ep.url, originalUrl: ep.url, quality: ep.quality || "Autorizado", headers: {}, subtitles: [] }];
  }
  async getPageList() { return []; }
}
