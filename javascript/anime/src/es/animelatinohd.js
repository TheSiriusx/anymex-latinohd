const mangayomiSources = [
  {
    "name": "AnimeLatinoHD (catálogo)",
    "id": 1736025641,
    "baseUrl": "https://www.animelatinohd.com",
    "lang": "es",
    "typeSource": "single",
    "iconUrl": "https://raw.githubusercontent.com/TheSiriusx/anymex-latinohd/main/images/catalogo.png",
    "dateFormat": "",
    "dateFormatLocale": "",
    "isNsfw": true,
    "hasCloudflare": false,
    "sourceCodeUrl": "https://raw.githubusercontent.com/TheSiriusx/anymex-latinohd/main/javascript/anime/src/es/animelatinohd.js",
    "apiUrl": "",
    "version": "0.2.0",
    "isManga": false,
    "itemType": 1,
    "isFullData": false,
    "appMinVerReq": "0.5.0",
    "additionalParams": "",
    "sourceCodeLanguage": 1,
    "notes": "Listado de episodios. Audio según disponibilidad. Fuentes web sin reproducción nativa.",
    "pkgPath": "anime/src/es/animelatinohd.js"
  }
];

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

// Leer datos publicados por la ficha sin ejecutar scripts de la página.
function catalogDetail(html, path) {
  const slug = path.slice(7);
  const numbers = new Set();
  let info = {};
  const tags = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = tags.exec(html))) {
    try {
      const candidate = JSON.parse(m[1]);
      if (/^(TVSeries|Movie|TVSeason|CreativeWork)$/.test(candidate["@type"]) &&
          (!candidate.url || titlePath(candidate.url) === path)) info = candidate;
    } catch (_) {}
  }
  const add = n => {
    if (/^\d{1,6}(?:\.\d{1,3})?$/.test(String(n))) numbers.add(Number(n));
  };
  const links = /href=["'](?:https:\/\/www\.animelatinohd\.com)?\/ver\/([a-z0-9-]+)\/(\d+(?:\.\d+)?)\/?["']/gi;
  while ((m = links.exec(html))) if (m[1] === slug) add(m[2]);
  // El HTML visible solo contiene una página de resultados en series largas.
  const data = html.split('\\"').join('"');
  const rows = /"episodes"\s*:\s*(\[[^\]]*\])/g;
  while ((m = rows.exec(data))) {
    try {
      const items = JSON.parse(m[1]);
      if (!Array.isArray(items)) continue;
      const prefix = data.slice(Math.max(0,m.index-8000),m.index);
      const owners = prefix.match(/"slug"\s*:\s*"[a-z0-9-]+"/g);
      if (owners && owners[owners.length-1].split('"')[3] !== slug) continue;
      if (!owners && !numbers.size && titlePath(info.url) !== path) continue;
      items.forEach(item => { if (item && item.id != null) add(item.number); });
      break;
    } catch (_) {}
  }
  return {info:info, episodes:Array.from(numbers).sort((a,b)=>b-a).map(n=>({
    name:"Episodio " + n, url:BASE + "/ver/" + slug + "/" + n,
    scanlator:"Catálogo web · audio por confirmar"
  }))};
}

class DefaultExtension extends MProvider {
  constructor() {
    super();
    this.client = new Client();
    this.cache = {};
  }
  async html(url) {
    const response = await this.client.get(url);
    if (!response || typeof response.body !== "string" ||
        (response.statusCode != null && (response.statusCode < 200 || response.statusCode >= 300))) {
      throw new Error("No se pudo consultar el catálogo público");
    }
    return response.body;
  }
  async document(url) {
    return new Document(await this.html(url));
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
    const detail = approved ? {info:{}} : catalogDetail(await this.html(BASE + path),path);
    const info = detail.info;
    const name = approved ? approved.title : info.name || (cached ? cached.name : path.slice(7).replace(/-/g, " "));
    const episodes = approved ? approved.episodes.map(function (ep, i) {
      return { name: ep.name, url: episodeKey(path, i), scanlator: "Español latino", dateUpload: null };
    }).reverse() : detail.episodes;
    return { name: name, title: name, description: approved ? approved.description || "" :
      (info.description || "Ficha de catálogo."),
      imageUrl: cached ? cached.imageUrl : (typeof info.image === "string" && info.image.startsWith("https://image.tmdb.org/") ? info.image : ""), link: BASE + path, genre: Array.isArray(info.genre) ? info.genre.filter(x => typeof x === "string") : [], status: 5, author: "", episodes: episodes, chapters: episodes };
  }
  async getVideoList(url) {
    if (typeof url !== "string") return [];
    if (/^https:\/\/www\.animelatinohd\.com\/ver\/[a-z0-9-]+\/\d+(?:\.\d+)?$/.test(url)) {
      const html = await this.html(url);
      // Solo elementos multimedia que el sitio entrega directamente.
      const doc = new Document(html);
      const videos = [];
      const seen = new Set();
      for (const tag of doc.select("main video[src], main video source[src]") || []) {
        const raw = tag.attr("src") || "";
        const src = raw.startsWith("/") ? absolute(raw) : raw;
        if (!/^https:\/\/www\.animelatinohd\.com\/[^\s?#]+\.(?:mp4|webm|m3u8)$/i.test(src) || seen.has(src)) continue;
        seen.add(src);
        const lang = tag.attr("srclang") || tag.attr("lang") || "";
        const label = /^es-(?:419|mx)$/i.test(lang) ? "Latino" : lang || "Audio sin identificar";
        videos.push({url:src,originalUrl:src,quality:label,headers:{},subtitles:[]});
      }
      if (videos.length) return videos.sort((a,b)=>Number(b.quality==="Latino")-Number(a.quality==="Latino"));
      const latino = /alt=["']Latino["']/i.test(html);
      const message = latino ? "La web ofrece una opción de audio latino." : "Audio latino sin confirmar.";
      throw new Error(message + " Reproductor web del episodio: " + url);
    }
    const match = /^(https:\/\/www\.animelatinohd\.com\/anime\/[a-z0-9-]+)#authorized-(0|[1-9]\d*)$/.exec(url);
    if (!match) return [];
    const approved = entry(titlePath(match[1]));
    const ep = approved && approved.episodes[Number(match[2])];
    if (!ep) return [];
    return [{ url: ep.url, originalUrl: ep.url, quality: ep.quality || "Autorizado", headers: {}, subtitles: [] }];
  }
  async getPageList() { return []; }
}
