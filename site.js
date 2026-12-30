/* Site vitrine Borin'Old Cars : contenu lu dans les mêmes fichiers que l'application (app/data/).
   Pages internes par ancre : #sorties, #sortie-<id>, #voitures, #voiture-<id>, #albums, #album-<id>. */
(function () {
  "use strict";

  // Données de l'application du club (même contenu, rien à saisir deux fois).
  const APP_URL = "https://borinoldcars.github.io/";
  const DATA = APP_URL + "app/data/";
  const $ = (s, root) => (root || document).querySelector(s);
  const $$ = (s, root) => [...(root || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  // Chemins du type « app/garage/… » : relatifs à la racine du site.
  const asset = (u) => !u ? "" : /^(https?:|data:|\/)/i.test(u) ? u : APP_URL + u;
  const isUrl = (u) => /^https?:\/\//i.test(u || "");
  const cap = (x) => (x ? String(x).charAt(0).toUpperCase() + String(x).slice(1) : "");
  const link = (kind, id) => `#${kind}-${encodeURIComponent(id)}`;

  async function load(file) {
    try {
      const r = await fetch(DATA + file + ".json", { cache: "no-cache" });
      return r.ok ? await r.json() : {};
    } catch (e) {
      return {};
    }
  }

  const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  function parseDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function longDate(s) {
    const d = parseDate(s);
    return d ? `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : "";
  }
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const isPast = (ev) => parseDate(ev.date) < today();
  // Sortie de l'encart réservée d'abord aux membres (encart.json « public_le ») : pas de bouton d'inscription sur le site avant cette date.
  const membersOnly = (ev) => { const e = D.encart || {}; return !!(e.public_le && e.evenement === ev.id && today() < parseDate(e.public_le)); };
  const membersNote = () => `<span class="btn-soon">${esc((D.encart || {}).mention_membres || "Réservations ouvertes aux membres")}</span>`;

  const carName = (v) => [v.marque, v.modele].filter(Boolean).join(" ") || "Véhicule";
  // Vitrine publique : prénom et initiale du nom.
  const owner = (v) => [v.prenom, v.nom ? v.nom.trim()[0] + "." : ""].filter(Boolean).join(" ");

  const CAR_ICON = '<svg class="car-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15.5 5.6 10a2 2 0 0 1 1.9-1.4h9a2 2 0 0 1 1.9 1.4l1.6 5.5"/><rect x="3" y="13.5" width="18" height="4.5" rx="1.5"/><circle cx="7" cy="18.5" r="1.5"/><circle cx="17" cy="18.5" r="1.5"/></svg>';
  const SOCIAL = [
    ["facebook", "Facebook", '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.4V21z"/></svg>'],
    ["instagram", "Instagram", '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle class="fill" cx="17.2" cy="6.8" r="1.1"/></svg>'],
    ["tiktok", "TikTok", '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M16.4 3c.3 2.2 1.6 3.6 3.8 3.8v3c-1.4.1-2.6-.3-3.8-1.1v6.1c0 3.4-2.6 5.7-5.6 5.7-3.2 0-5.4-2.6-5.2-5.6.2-2.9 2.8-5.1 5.9-4.7v3.1c-1.4-.4-2.9.5-3 2-.1 1.4 1 2.4 2.3 2.4 1.4 0 2.3-1 2.3-2.5V3z"/></svg>'],
  ];

  // ---------- Données ----------
  // Bannière des fêtes (index.html) : visible jusqu'au 6 janvier 2027 inclus.
  const fetes = document.getElementById("fetes");
  if (fetes && new Date() < new Date(2027, 0, 7)) fetes.hidden = false;

  const D = { cfg: {}, members: {}, events: [], albums: [], shop: {}, cars: [], roadbooks: {}, portraits: {}, affiches: {}, videos: {}, parcours: {} };

  function prepare(cfg, members, events, photos, shop) {
    D.cfg = cfg; D.members = members; D.shop = shop;
    D.events = (events.events || []).filter((e) => !e.exemple && parseDate(e.date)).sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => Object.assign({}, e, { image: localPoster(e.image) }));
    D.albums = (photos.albums || []).filter((a) => !a.exemple).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const extra = cfg.photos_vehicules || {};
    D.cars = (members.vehicules || []).map((v) => Object.assign({}, v, { photo: extra[v.id] || v.photo }))
      // Comité d'abord (dans l'ordre de config.json), puis les voitures en photo, puis par nom.
      .sort((a, b) => rank(a) - rank(b) || (b.photo ? 1 : 0) - (a.photo ? 1 : 0) || carName(a).localeCompare(carName(b), "fr"));
  }

  // Affiche copiée sur le site (affiches/index.json, mis à jour par un robot GitHub), sinon le lien Drive.
  function localPoster(url) {
    const m = /[?&]id=([\w-]+)|\/d\/([\w-]+)/.exec(url || "");
    const id = m && (m[1] || m[2]);
    return (id && D.affiches[id]) || url;
  }
  const driveImg = (id, w) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${w}`;
  // Vidéo d'album : copie MP4 du site (videos/index.json, convertie par un robot GitHub), sinon le lecteur Drive.
  const video = (id) => { const v = D.videos[id];
    return v ? { thumb: v.poster, full: v.mp4, video: "mp4" }
      : { thumb: driveImg(id, 480), full: `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`, video: true }; };
  // Contenu d'un album : photos, puis vidéos.
  const pics = (a) => (a.photos || []).map((u) => ({ thumb: u, full: u }))
    .concat((a.drive || []).map((id) => ({ thumb: driveImg(id, 400), full: driveImg(id, 1600) })))
    .concat((a.videos || []).map(video));
  // « 12 photos · 1 vidéo »
  function albumCount(list) {
    const v = list.filter((p) => p.video).length, n = list.length - v;
    return [n ? `${n} photo${n > 1 ? "s" : ""}` : "", v ? `${v} vidéo${v > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ");
  }
  const eventOfAlbum = (a) => D.events.find((e) => a.evenement === e.id || (a.date && a.date === e.date));
  const albumOfEvent = (ev) => D.albums.find((a) => a.evenement === ev.id || (a.date && a.date === ev.date));
  function albumCover(a) {
    if (a.couverture) return asset(a.couverture);
    const ev = eventOfAlbum(a);
    if (ev && ev.image) return ev.image;
    const p = pics(a)[0];
    return p ? p.thumb : "";
  }

  // ---------- Éléments réutilisés ----------
  function eventCard(ev, isNext) {
    const past = isPast(ev);
    const form = !past && !membersOnly(ev) && isUrl(ev.inscription) ? ev.inscription : "";
    const album = past && albumOfEvent(ev);
    const hours = [ev.heure, ev.fin].filter(Boolean).join(" – ");
    return `<article class="event${isNext ? " next" : ""}${past ? " past" : ""}">
      <div class="body">
        <div class="top">
          <div class="info">
            ${ev.ruban === "rose" ? '<span class="rose">Octobre rose</span>' : ""}
            <span class="date">${esc(longDate(ev.date))}</span>
            <h3><a href="${link("sortie", ev.id)}">${esc(ev.titre)}</a></h3>
            <div class="meta">${[hours, ev.lieu].filter(Boolean).map(esc).join(" · ")}</div>
            ${ev.prix ? `<div class="price">${esc(ev.prix)}</div>` : ""}
          </div>
          ${ev.image ? `<a class="thumb" href="${link("sortie", ev.id)}" tabindex="-1"><img referrerpolicy="no-referrer" src="${esc(ev.image)}" alt="Affiche : ${esc(ev.titre)}" loading="lazy" onerror="this.parentNode.remove()"></a>` : ""}
        </div>
        <div class="actions">
          ${form ? signupButton(ev, form) : ""}
          ${album ? `<a class="btn outline" href="${link("album", album.id)}">Voir les photos</a>` : ""}
          <a class="btn outline" href="${link("sortie", ev.id)}">Détails</a>
        </div>
      </div>
    </article>`;
  }

  // Fonction au comité (config.json → comite) : rang et intitulé.
  function roleOf(v) {
    const list = D.cfg.comite || [];
    const i = list.findIndex((r) => r.membre === v.slug);
    return i < 0 ? null : { rang: i, fonction: list[i].fonction };
  }
  const rank = (v) => { const r = roleOf(v); return r ? r.rang : 999; };

  function carCard(v) {
    const r = roleOf(v);
    return `<a class="car" href="${link("voiture", v.id)}" data-s="${esc([carName(v), v.version, v.couleur, v.annee, owner(v)].join(" ").toLowerCase())}" data-b="${esc((v.marque || "").trim().toLowerCase())}">
        <div class="ph">${v.photo ? `<img src="${esc(asset(v.photo))}" alt="${esc(carName(v))}" loading="lazy">` : CAR_ICON}</div>
        <div class="info">${r ? `<span class="role">${esc(r.fonction)}</span>` : ""}<strong>${esc(carName(v))}</strong><span>${[v.annee, owner(v)].filter(Boolean).map(esc).join(" · ")}</span></div>
      </a>`;
  }

  function albumCard(a) {
    const n = albumCount(pics(a));
    const c = albumCover(a);
    return `<a class="album" href="${link("album", a.id)}">
        ${c ? `<img referrerpolicy="no-referrer" src="${esc(c)}" alt="" loading="lazy" onerror="this.remove()">` : ""}
        <div class="cap"><strong>${esc(a.titre)}</strong><span>${esc(longDate(a.date))}${n ? ` · ${n}` : ""}</span></div>
      </a>`;
  }

  // ---------- Visionneuse ----------
  const lb = $("#lightbox");
  const lbImg = $("img", lb);
  const lbVideo = $(".lb-video", lb);
  const lbOpen = $(".lb-open", lb);
  const lbMp4 = $(".lb-mp4", lb);
  let lbList = [], lbIndex = 0;
  function showPhoto(i) {
    lbIndex = (i + lbList.length) % lbList.length;
    // Éléments : lien d'image, ou { src, video } (vidéo Drive dans un lecteur intégré).
    const it = typeof lbList[lbIndex] === "string" ? { src: lbList[lbIndex] } : lbList[lbIndex];
    const drive = it.video === true, mp4 = it.video === "mp4";
    lbImg.hidden = !!it.video;
    lbVideo.hidden = lbOpen.hidden = !drive;
    lbMp4.hidden = !mp4;
    lbMp4.pause();
    if (!it.video) lbImg.src = it.src; else lbImg.removeAttribute("src");
    if (drive) { lbVideo.src = it.src; lbOpen.href = it.src.replace(/\/preview$/, "/view"); } else lbVideo.removeAttribute("src");
    if (mp4) { lbMp4.src = it.src; lbMp4.play().catch(() => {}); } else { lbMp4.removeAttribute("src"); lbMp4.load(); }
    $(".lb-count", lb).textContent = lbList.length > 1 ? `${lbIndex + 1} / ${lbList.length}` : "";
    $$(".lb-nav", lb).forEach((b) => { b.hidden = lbList.length < 2; });
  }
  function openPhotos(list, i) { lbList = list; showPhoto(i || 0); lb.hidden = false; document.body.classList.add("noscroll"); }
  function closePhoto() { lb.hidden = true; lbImg.removeAttribute("src"); lbVideo.removeAttribute("src"); lbMp4.pause(); lbMp4.removeAttribute("src"); lbMp4.load(); document.body.classList.remove("noscroll"); }
  lb.addEventListener("click", (e) => {
    if (e.target.closest(".lb-prev")) showPhoto(lbIndex - 1);
    else if (e.target.closest(".lb-next")) showPhoto(lbIndex + 1);
    else if (e.target !== lbImg && e.target !== lbVideo && e.target !== lbMp4 && !e.target.closest(".lb-open")) closePhoto();
  });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") closePhoto();
    if (e.key === "ArrowLeft") showPhoto(lbIndex - 1);
    if (e.key === "ArrowRight") showPhoto(lbIndex + 1);
  });
  let touchX = null;
  lb.addEventListener("touchstart", (e) => { touchX = e.target === lbMp4 ? null : e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX == null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50 && lbList.length > 1) showPhoto(lbIndex + (dx < 0 ? 1 : -1));
  });

  // ---------- Accueil ----------
  function renderHome() {
    const { cfg, members } = D;
    if (cfg.slogan) $("[data-slogan]").textContent = cfg.slogan;
    if (cfg.email) {
      $$("[data-mail]").forEach((a) => {
        a.href = a.href.replace(/^mailto:[^?]*/, "mailto:" + cfg.email);
        if (a.hasAttribute("data-mail-text")) a.textContent = cfg.email;
      });
    }
    if (cfg.adresse) $("[data-adresse]").textContent = cfg.adresse;
    const r = cfg.reseaux || {};
    $("#social").innerHTML = SOCIAL.filter(([k]) => isUrl(r[k])).map(([k, label, icon]) =>
      `<a href="${esc(r[k])}" target="_blank" rel="noopener">${icon}<span>${label}</span></a>`).join("");

    const bySlug = new Map((members.members || []).map((m) => [m.slug, m]));
    $("#comite").innerHTML = (cfg.comite || []).map((c) => {
      const m = bySlug.get(c.membre);
      if (!m) return "";
      // Toutes ses voitures, chacune vers sa fiche.
      const cars = D.cars.filter((v) => v.slug === c.membre).sort((x, y) => carName(x).localeCompare(carName(y), "fr"));
      const list = cars.length ? cars.map((v) => `<li><a href="${link("voiture", v.id)}">${esc(carName(v))}</a></li>`).join("")
        : m.marque ? `<li>${esc(carName(m))}</li>` : "";
      const photo = D.portraits[c.membre];
      return `<div class="member${photo ? " has-photo" : ""}">${photo ? `<img class="member-photo" src="${esc(photo)}" alt="${esc(m.prenom)} ${esc(m.nom)}" loading="lazy">` : ""}<strong>${esc(m.prenom)} ${esc(m.nom)}</strong><span>${esc(c.fonction)}</span>${list ? `<ul class="member-cars">${list}</ul>` : ""}</div>`;
    }).join("");

    // Chiffres
    const year = new Date().getFullYear();
    const set = (k, v) => { const el = $(`[data-stat="${k}"]`); if (el) el.textContent = v; };
    set("membres", (members.members || []).length || "—");
    set("vehicules", D.cars.length || "—");
    set("sorties", D.events.filter((e) => e.date.startsWith(String(year))).length || "—");
    set("annee", year);
    const n = D.albums.reduce((t, a) => t + pics(a).filter((p) => !p.video).length, 0);
    set("photos", n ? n.toLocaleString("fr-BE") : "—");

    // Agenda : prochaines sorties, sinon les dernières.
    // La sortie mise en avant dans l'encart (encart.json) n'est pas répétée en carte juste en dessous.
    const featured = D.encart && D.encart.titre ? D.encart.evenement : "";
    const upcoming = D.events.filter((e) => !isPast(e) && e.id !== featured);
    const shown = featured && D.events.some((e) => e.id === featured && !isPast(e));
    const list = upcoming.length ? upcoming.slice(0, 6) : shown ? [] : D.events.slice(-3).reverse();
    $("#events").innerHTML = shown && !list.length ? "" : list.length
      ? (upcoming.length ? "" : '<p class="muted wide">Pas de sortie annoncée pour le moment. Nos dernières sorties :</p>') + list.map((ev, i) => eventCard(ev, upcoming.length && i === 0)).join("")
      : '<p class="muted">L\'agenda sera bientôt publié.</p>';

    // Garage : les voitures du comité (à défaut, les premières en photo).
    const comite = D.cars.filter(roleOf);
    $("#cars").innerHTML = (comite.length ? comite : D.cars.filter((v) => v.photo).slice(0, 8)).map(carCard).join("")
      + `<div class="more"><a class="btn outline" href="#voitures">Voir les voitures des membres</a></div>`;

    // Albums des dernières sorties.
    $("#albums").innerHTML = D.albums.slice(0, 3).map(albumCard).join("");

    // Boutique
    const shop = D.shop;
    // Bon de commande Tally : page du site ; autre lien : nouvel onglet.
    if (isUrl(shop.commande) && !tallyId(shop.commande)) {
      Object.assign($("#order"), { href: shop.commande, target: "_blank", rel: "noopener" });
    }
    $("#shop-note").textContent = shop.note || "";
    $("#shop").innerHTML = (shop.articles || []).map((a) => `<div class="item">
        <div class="ph">${a.image ? `<img src="${esc(asset(a.image))}" alt="${esc(a.nom)}" loading="lazy">` : ""}</div>
        <div class="info"><strong>${esc(a.nom)}</strong>
          <span class="price">${typeof a.prix === "number" ? a.prix.toLocaleString("fr-BE") + " €" : esc(a.prix)}</span>
          ${(a.tailles || []).length ? `<span class="sizes">${a.tailles.map(esc).join(" · ")}</span>` : ""}
        </div>
      </div>`).join("");
  }

  // Revue de presse (presse.json : titre, media, date AAAA-MM-JJ, lien, extrait facultatif), la plus récente d'abord.
  function renderPress(data) {
    const list = ((data && data.articles) || []).filter((a) => isUrl(a.lien))
      .sort((x, y) => (y.date || "").localeCompare(x.date || ""));
    if (!list.length) return;
    $("#press").innerHTML = list.map((a) => {
      let site = a.media || "";
      if (!site) { try { site = new URL(a.lien).hostname.replace(/^www\./, ""); } catch (e) { /* lien invalide */ } }
      // Vidéo YouTube : miniature et « Voir la vidéo ».
      const yt = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{11})/.exec(a.lien);
      return `<a class="press-item${yt ? " press-video" : ""}" href="${esc(a.lien)}" target="_blank" rel="noopener">
        ${yt ? `<span class="press-thumb"><img src="https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"><span class="press-play" aria-hidden="true">▶</span></span>`
          : a.image ? `<span class="press-thumb"><img src="${esc(a.image)}" alt="" loading="lazy"></span>` : ""}
        <span class="press-meta">${[site, a.date ? longDate(a.date).replace(/^\S+ /, "") : ""].filter(Boolean).map(esc).join(" · ")}</span>
        <strong>${esc(a.titre || "Lire l'article")}</strong>
        ${a.extrait ? `<span class="press-quote">« ${esc(a.extrait)} »</span>` : ""}
        <span class="press-more">${yt ? "Voir la vidéo ›" : "Lire l'article ›"}</span>
      </a>`;
    }).join("");
    $("#presse").hidden = false;
  }

  // Page « Actualités du club » (actus.json de ce dépôt), de la plus récente à la plus ancienne.
  function newsItem(n) {
    const ext = isUrl(n.lien);
    return `<article class="news-item">
        ${n.image ? `<img src="${esc(n.image)}" alt="" loading="lazy">` : ""}
        <div class="news-body">
          ${n.date ? `<p class="press-meta">${esc(longDate(n.date))}</p>` : ""}
          <h2>${esc(n.titre)}</h2>
          ${n.texte ? `<p>${esc(n.texte)}</p>` : ""}
          ${n.lien ? `<a class="press-more" href="${esc(n.lien)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${esc(n.lien_texte || "En savoir plus")} ›</a>` : ""}
          ${(n.liens || []).filter((l) => isUrl(l.url)).map((l) => `<a class="press-more" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.texte || "En savoir plus")} ›</a>`).join("")}
        </div>
      </article>`;
  }
  function pageNews() {
    const list = ((D.actus && D.actus.actus) || []).filter((n) => n.titre)
      .sort((x, y) => (y.date || "").localeCompare(x.date || ""));
    return {
      title: "Actualités du club",
      html: `${back("#top", "Accueil")}
        <div class="page-head"><p class="kicker">Actualités</p><h1>Actualités du club</h1>
        <p class="muted">Les nouvelles de Borin'Old Cars : actions, résultats, remerciements.</p></div>
        ${list.length ? `<div class="news">${list.map(newsItem).join("")}</div>` : '<p class="empty">Pas encore d\'actualité.</p>'}`,
    };
  }

  // Vidéo de l'encart : copie MP4 du site (robot « Conversion des vidéos »), sinon le lecteur Drive.
  function encartVideo(id) {
    const v = D.videos[id];
    return v ? `<video controls playsinline preload="none" poster="${esc(v.poster)}" src="${esc(v.mp4)}"></video>`
      : `<iframe src="https://drive.google.com/file/d/${encodeURIComponent(id)}/preview" title="Vidéo du parcours" allow="autoplay; fullscreen" allowfullscreen loading="lazy"></iframe>`;
  }
  // Encart « à la une » de l'agenda (encart.json de ce dépôt), affiché jusqu'au jour de la sortie liée.
  function renderEncart() {
    const e = D.encart || {}, box = $("#encart");
    const ev = D.events.find((x) => x.id === e.evenement);
    if (!e.titre || !ev || isPast(ev)) { box.hidden = true; return; }
    const form = membersOnly(ev) ? membersNote() : isUrl(ev.inscription) ? signupButton(ev, ev.inscription).replace(`class="btn"`, `class="btn gold"`) : "";
    box.innerHTML = `<article class="encart">
        ${ev.image ? `<button class="encart-poster" data-zoom="${esc(ev.image)}" aria-label="Agrandir l'affiche"><img referrerpolicy="no-referrer" src="${esc(ev.image)}" alt="Affiche : ${esc(ev.titre)}" onerror="this.parentNode.remove()"></button>` : ""}
        <div class="encart-body">
          ${e.kicker ? `<p class="kicker">${esc(e.kicker)}</p>` : ""}
          <h3>${esc(e.titre)}</h3>
          ${e.texte ? `<p>${esc(e.texte)}</p>` : ""}
          ${(e.infos || []).length ? `<dl class="encart-infos">${e.infos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
          <div class="actions">${form}<a class="btn outline" href="${link("sortie", ev.id)}">Voir la sortie</a></div>
          ${e.video ? `<div class="encart-video">${e.video_titre ? `<p class="kicker">${esc(e.video_titre)}</p>` : ""}${encartVideo(e.video)}</div>` : ""}
        </div>
        ${(e.horaires || []).length ? `<div class="encart-times${e.horaires.some(([h]) => h.length > 5) ? " menu" : ""}"><p class="kicker">${esc(e.horaires_titre || "Horaires")}</p>
          <ol>${e.horaires.map(([h, l]) => `<li><time>${esc(h)}</time><span>${esc(l)}</span></li>`).join("")}</ol>
          ${e.note ? `<p class="small">${esc(e.note)}</p>` : ""}
          ${((D.parcours[ev.id] || {}).rues || []).length ? `<p class="small"><a href="${link("sortie", ev.id)}">Les ${D.parcours[ev.id].rues.length} rues du parcours ›</a></p>` : ""}</div>` : ""}
      </article>`;
    box.hidden = false;
    const z = $("[data-zoom]", box);
    if (z) z.addEventListener("click", () => openPhotos([z.dataset.zoom], 0));
  }

  function renderSponsors(data) {
    const list = (data && data.sponsors) || [];
    if (!list.length) return;
    $("#sponsors").innerHTML = list.map((sp) => {
      const inner = `<img src="${esc(sp.logo)}" alt="${esc(sp.nom)}" loading="lazy">
        <span class="sp-name">${esc(sp.nom)}</span>${sp.description ? `<span class="sp-desc">${esc(sp.description)}</span>` : ""}`;
      return isUrl(sp.lien)
        ? `<a class="sponsor" href="${esc(sp.lien)}" target="_blank" rel="noopener">${inner}</a>`
        : `<div class="sponsor">${inner}</div>`;
    }).join("");
    $("#partenaires").hidden = false;
  }

  // ---------- Pages ----------
  const back = (href, label) => `<a class="back" href="${href}">‹ ${esc(label)}</a>`;
  const notFound = (href, label, what) => `${back(href, label)}<p class="empty">${what} introuvable.</p>`;

  function pageEvents() {
    const upcoming = D.events.filter((e) => !isPast(e));
    const past = D.events.filter(isPast).reverse();
    return {
      title: "Agenda",
      html: `${back("#agenda", "Accueil")}
        <div class="page-head"><p class="kicker">Agenda</p><h1>Les sorties du club</h1>
        <p class="muted">Balades, rassemblements et expositions : toutes les dates de la saison.</p></div>
        <h2 class="list-title">À venir</h2>
        <div class="events">${upcoming.length ? upcoming.map((ev, i) => eventCard(ev, i === 0)).join("") : '<p class="muted wide">Pas de sortie annoncée pour le moment.</p>'}</div>
        ${past.length ? `<h2 class="list-title">Sorties passées</h2><div class="events">${past.map((ev) => eventCard(ev)).join("")}</div>` : ""}`,
    };
  }

  function pageEvent(id) {
    const ev = D.events.find((e) => e.id === id);
    if (!ev) return { title: "Sortie", html: notFound("#sorties", "Agenda", "Sortie") };
    const past = isPast(ev);
    const form = !past && !membersOnly(ev) && isUrl(ev.inscription) ? ev.inscription : "";
    const album = albumOfEvent(ev);
    const hours = ev.heure ? (ev.fin ? `de ${ev.heure} à ${ev.fin}` : `à partir de ${ev.heure}`) : "";
    const maps = ev.lieu ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.lieu)}` : "";
    return {
      title: ev.titre,
      html: `${back("#sorties", "Agenda")}
        <article class="detail">
          ${ev.image ? `<button class="detail-poster" data-zoom="${esc(ev.image)}" aria-label="Agrandir l'affiche"><img referrerpolicy="no-referrer" src="${esc(ev.image)}" alt="Affiche : ${esc(ev.titre)}" onerror="this.parentNode.remove()"></button>` : ""}
          <div class="detail-body">
            ${ev.ruban === "rose" ? '<span class="pill rose-pill">Octobre rose</span>' : ""}
            ${past ? '<span class="pill">Sortie passée</span>' : ""}
            <h1>${esc(ev.titre)}</h1>
            <dl class="facts">
              <dt>Date</dt><dd>${esc(cap(longDate(ev.date)))}</dd>
              ${hours ? `<dt>Horaire</dt><dd>${esc(hours)}</dd>` : ""}
              ${ev.lieu ? `<dt>Lieu</dt><dd>${esc(ev.lieu)}${maps ? ` · <a href="${esc(maps)}" target="_blank" rel="noopener">Itinéraire</a>` : ""}</dd>` : ""}
              ${ev.prix ? `<dt>Prix</dt><dd>${esc(ev.prix)}</dd>` : ""}
            </dl>
            ${ev.description ? `<p class="story">${esc(ev.description).replace(/\n/g, "<br>")}</p>` : ""}
            <div class="actions">
              ${form ? signupButton(ev, form) : (!past && membersOnly(ev) ? membersNote() : "")}
              ${album ? `<a class="btn outline" href="${link("album", album.id)}">Voir les photos (${pics(album).length || "album"})</a>` : ""}
              ${D.roadbooks[ev.id] ? `<a class="btn outline" href="${link("roadbook", ev.id)}">Road book</a>` : ""}
            </div>
          </div>
        </article>
        ${routeList(D.parcours[ev.id])}`,
      bind(root) {
        const z = $("[data-zoom]", root);
        if (z) z.addEventListener("click", () => openPhotos([z.dataset.zoom], 0));
      },
    };
  }

  // Rues traversées par une sortie (parcours.json de l'application), dans l'ordre, avec les heures de passage.
  function routeList(p) {
    if (!p || !(p.rues || []).length) return "";
    return `<section class="route-list" id="rues">
        <p class="kicker">Le parcours</p>
        <h2>${esc(p.titre || "Les rues traversées")}</h2>
        ${p.texte ? `<p class="muted">${esc(p.texte)}</p>` : ""}
        <ol>${p.rues.map(([rue, h]) => `<li><span>${esc(rue)}</span>${h ? `<time>${esc(h)}</time>` : ""}</li>`).join("")}</ol>
      </section>`;
  }

  function pageCars() {
    const byKey = new Map();
    D.cars.forEach((v) => { const b = (v.marque || "").trim(); if (b && !byKey.has(b.toLowerCase())) byKey.set(b.toLowerCase(), cap(b)); });
    const brands = [...byKey.entries()].sort((a, b) => a[1].localeCompare(b[1], "fr"));
    return {
      title: "Le garage",
      html: `${back("#garage", "Accueil")}
        <div class="page-head"><p class="kicker">Le garage</p><h1>Les voitures de nos membres</h1>
        <p class="muted">${D.cars.length} véhicules, des années 50 aux youngtimers.</p></div>
        <div class="search"><input id="q" type="search" placeholder="Rechercher une marque, un modèle…" aria-label="Rechercher une voiture"></div>
        <div class="chips" id="brands"><button class="chip on" data-b="">Toutes</button>${brands.map(([k, b]) => `<button class="chip" data-b="${esc(k)}">${esc(b)}</button>`).join("")}</div>
        <div class="cars" id="all-cars">${D.cars.map(carCard).join("")}</div>
        <p class="empty" id="nocar" hidden>Aucune voiture ne correspond.</p>`,
      bind(root) {
        let brand = "";
        const q = $("#q", root);
        const filter = () => {
          const t = q.value.trim().toLowerCase();
          let n = 0;
          $$(".car", root).forEach((c) => {
            const ok = (!brand || c.dataset.b === brand) && (!t || c.dataset.s.includes(t));
            c.hidden = !ok;
            if (ok) n++;
          });
          $("#nocar", root).hidden = n > 0;
        };
        q.addEventListener("input", filter);
        $("#brands", root).addEventListener("click", (e) => {
          const b = e.target.closest(".chip");
          if (!b) return;
          brand = b.dataset.b;
          $$(".chip", root).forEach((c) => c.classList.toggle("on", c === b));
          filter();
        });
      },
    };
  }

  function pageCar(id) {
    const v = D.cars.find((x) => x.id === id);
    if (!v) return { title: "Voiture", html: notFound("#voitures", "Garage", "Voiture") };
    const moteur = [
      v.moteur ? (/[,.]/.test(v.moteur) || +v.moteur < 20 ? v.moteur + " L" : v.moteur + " cm³") : "",
      v.cylindres ? v.cylindres + " cylindres" : "",
      v.puissance ? v.puissance + " ch" : "",
    ].filter(Boolean).join(" · ");
    const boite = [cap(v.boite), v.rapports ? v.rapports + " rapports" : ""].filter(Boolean).join(", ");
    const facts = [
      ["Année", v.annee], ["Couleur", cap(v.couleur)], ["Moteur", moteur],
      ["Carburant", cap(v.carburant)], ["Boîte", boite], ["Origine", cap(v.pays)], ["État", cap(v.etat)],
    ].filter((f) => f[1]);
    const autres = D.cars.filter((x) => x.slug && x.slug === v.slug && x.id !== v.id);
    return {
      title: carName(v),
      html: `${back("#voitures", "Garage")}
        <article class="detail car-detail">
          <div class="car-hero">${v.photo ? `<img src="${esc(asset(v.photo))}" alt="${esc(carName(v))}">` : CAR_ICON}</div>
          <div class="detail-body">
            <h1>${esc(carName(v))}</h1>
            ${v.version ? `<p class="version">${esc(v.version)}</p>` : ""}
            <p class="muted">Voiture de ${esc(owner(v))}, membre du club</p>
            ${facts.length ? `<dl class="facts">${facts.map((f) => `<dt>${f[0]}</dt><dd>${esc(f[1])}</dd>`).join("")}</dl>` : ""}
            ${v.histoire ? `<h2 class="list-title">Son histoire</h2><p class="story">${esc(v.histoire).replace(/\n/g, "<br>")}</p>` : ""}
          </div>
        </article>
        ${autres.length ? `<h2 class="list-title">Également dans son garage</h2><div class="cars">${autres.map(carCard).join("")}</div>` : ""}`,
    };
  }

  function pageAlbums() {
    return {
      title: "Photos",
      html: `${back("#photos", "Accueil")}
        <div class="page-head"><p class="kicker">En images</p><h1>Les albums photos</h1>
        <p class="muted">Les souvenirs de nos sorties.</p></div>
        ${D.albums.length ? `<div class="albums">${D.albums.map(albumCard).join("")}</div>` : '<p class="empty">Aucun album pour le moment.</p>'}`,
    };
  }

  function pageAlbum(id) {
    const a = D.albums.find((x) => x.id === id);
    if (!a) return { title: "Album", html: notFound("#albums", "Albums", "Album") };
    const list = pics(a);
    const ev = eventOfAlbum(a);
    const folder = a.dossier ? `https://drive.google.com/drive/folders/${encodeURIComponent(a.dossier)}` : "";
    return {
      title: a.titre,
      html: `${back("#albums", "Albums")}
        <div class="page-head"><p class="kicker">Album photos</p><h1>${esc(a.titre)}</h1>
        <p class="muted">${esc(cap(longDate(a.date)))}${list.length ? ` · ${albumCount(list)}` : ""}</p>
        ${ev ? `<p><a class="link" href="${link("sortie", ev.id)}">À propos de cette sortie ›</a></p>` : ""}</div>
        ${list.length ? `<div class="mosaic">${list.map((p, i) => `<button data-i="${i}"${p.video ? ' class="video"' : ""} aria-label="${p.video ? "Lire la vidéo" : "Agrandir la photo"} ${i + 1}"><img referrerpolicy="no-referrer" src="${esc(p.thumb)}" alt="" loading="lazy" onerror="${p.video ? "this.style.visibility='hidden'" : "this.parentNode.remove()"}">${p.video ? '<span class="play" aria-hidden="true">▶</span>' : ""}</button>`).join("")}</div>`
          : folder ? `<p><a class="btn" href="${esc(folder)}" target="_blank" rel="noopener">Voir les photos sur Google Drive</a></p>`
          : '<p class="empty">Pas encore de photos dans cet album.</p>'}`,
      bind(root) {
        const full = list.map((p) => ({ src: p.full, video: p.video }));
        const m = $(".mosaic", root);
        if (m) m.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) openPhotos(full, +b.dataset.i); });
      },
    };
  }

  // ---------- Formulaires Tally intégrés ----------
  // Un lien tally.so (adhésion, inscription à une sortie) s'affiche dans une page du site.
  // Les réponses arrivent dans Tally comme avant ; les questions se modifient dans Tally.
  const tallyId = (url) => { const m = /^https?:\/\/tally\.so\/(?:r|embed)\/([A-Za-z0-9]+)/i.exec(url || ""); return m ? m[1] : ""; };
  function tallyEmbed(formId, title, label) {
    const src = `https://tally.so/embed/${formId}?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1`;
    return `<div class="tally-box" data-title="${esc(label || "Votre inscription")}">
          <iframe data-tally-src="${src}" src="${src}" loading="lazy" width="100%" height="600" frameborder="0" marginheight="0" marginwidth="0" title="${esc(title)}"></iframe>
        </div>
        <p class="small muted">Le formulaire ne s'affiche pas ? <a href="https://tally.so/r/${formId}" target="_blank" rel="noopener">Ouvrez-le dans un nouvel onglet</a>.</p>`;
  }
  function loadTally() {
    // Script officiel de Tally : ajuste la hauteur du formulaire à son contenu.
    if (window.Tally) { window.Tally.loadEmbeds(); return; }
    if (document.querySelector('script[src="https://tally.so/widgets/embed.js"]')) return;
    const s = document.createElement("script");
    s.src = "https://tally.so/widgets/embed.js";
    s.onload = () => window.Tally && window.Tally.loadEmbeds();
    document.body.appendChild(s);
  }
  // Bouton « S'inscrire » : page d'inscription du site pour un formulaire Tally, sinon le lien tel quel.
  function signupButton(ev, form) {
    return tallyId(form)
      ? `<a class="btn" href="${link("inscription", ev.id)}">S'inscrire</a>`
      : `<a class="btn" href="${esc(form)}" target="_blank" rel="noopener">S'inscrire</a>`;
  }

  const ADHESION_FORM = "OD46PM";
  function pageAdhesion() {
    const email = D.cfg.email || "contact@borinoldcars.be";
    return {
      title: "Adhésion",
      html: `${back("#contact", "Accueil")}
        <div class="page-head"><p class="kicker">Nous rejoindre</p><h1>Demande d'adhésion</h1>
        <p class="muted">Remplissez le formulaire ci-dessous pour demander à rejoindre le club.
        Une question avant de vous lancer ? Écrivez-nous à <a href="mailto:${esc(email)}">${esc(email)}</a>.</p></div>
        ${tallyEmbed(ADHESION_FORM, "Demande d'adhésion à Borin'Old Cars", "Votre demande d'adhésion")}`,
      bind: loadTally,
    };
  }

  function pageCommande() {
    const shop = D.shop || {};
    const formId = tallyId(shop.commande) || "obWkOx";
    const articles = shop.articles || [];
    return {
      title: "Commander",
      html: `${back("#boutique", "Boutique")}
        <div class="page-head"><p class="kicker">Boutique</p><h1>Bon de commande</h1>
        ${shop.note ? `<p class="muted">${esc(shop.note)}</p>` : ""}</div>
        ${articles.length ? `<div class="order-items">${articles.map((a) => `<div class="order-item">
            ${a.image ? `<img src="${esc(asset(a.image))}" alt="" loading="lazy">` : ""}
            <span>${esc(a.nom)}</span><strong>${typeof a.prix === "number" ? a.prix.toLocaleString("fr-BE") + " €" : esc(a.prix)}</strong>
          </div>`).join("")}</div>` : ""}
        ${tallyEmbed(formId, "Bon de commande Borin'Old Cars", "Votre commande")}`,
      bind: loadTally,
    };
  }

  // Road book d'une sortie : PDF Google Drive affiché dans la page, avec téléchargement.
  function pageRoadbook(id) {
    const ev = D.events.find((e) => e.id === id);
    // Valeur : id du PDF, ou { "pdf": id, "gpx": id } quand il y a aussi une trace GPS.
    const rb = ev && D.roadbooks[ev.id];
    const fileId = rb && (typeof rb === "string" ? rb : rb.pdf);
    if (!fileId) return { title: "Road book", html: notFound("#sorties", "Agenda", "Road book") };
    const f = encodeURIComponent(fileId);
    const gpx = typeof rb === "object" && rb.gpx ? encodeURIComponent(rb.gpx) : "";
    return {
      title: `Road book · ${ev.titre}`,
      html: `${back(link("sortie", ev.id), ev.titre)}
        <div class="page-head"><p class="kicker">Road book</p><h1>${esc(ev.titre)}</h1>
        <p class="muted">${esc(cap(longDate(ev.date)))}</p>
        <div class="actions"><a class="btn" href="https://drive.google.com/uc?export=download&id=${f}" target="_blank" rel="noopener">Télécharger le road book (PDF)</a>
        ${gpx ? `<a class="btn" href="https://drive.google.com/uc?export=download&id=${gpx}" target="_blank" rel="noopener">Télécharger le GPX</a>` : ""}</div></div>
        <div class="pdf-box"><iframe src="https://drive.google.com/file/d/${f}/preview" title="Road book : ${esc(ev.titre)}" loading="lazy" allow="autoplay"></iframe></div>
        <p class="small muted">Le road book ne s'affiche pas ? <a href="https://drive.google.com/file/d/${f}/view" target="_blank" rel="noopener">Ouvrez-le dans Google Drive</a>.</p>`,
    };
  }

  function pageInscription(id) {
    const ev = D.events.find((e) => e.id === id);
    const formId = ev && tallyId(ev.inscription);
    if (!ev || !formId) return { title: "Inscription", html: notFound("#sorties", "Agenda", "Inscription") };
    if (!isPast(ev) && membersOnly(ev)) {
      return { title: ev.titre, html: `${back(link("sortie", ev.id), ev.titre)}<p class="empty">Les réservations sont pour l'instant réservées aux membres du club. Elles seront ouvertes à tous à partir du ${esc(longDate(D.encart.public_le))}.</p>` };
    }
    if (isPast(ev)) {
      return { title: ev.titre, html: `${back(link("sortie", ev.id), ev.titre)}<p class="empty">Les inscriptions à cette sortie sont closes : elle a eu lieu le ${esc(longDate(ev.date))}.</p>` };
    }
    const hours = ev.heure ? (ev.fin ? `de ${ev.heure} à ${ev.fin}` : `à partir de ${ev.heure}`) : "";
    return {
      title: `Inscription · ${ev.titre}`,
      html: `${back(link("sortie", ev.id), ev.titre)}
        <div class="page-head head-poster"><div><p class="kicker">Inscription</p><h1>${esc(ev.titre)}</h1>
        <p class="muted">${[cap(longDate(ev.date)), hours, ev.lieu, ev.prix].filter(Boolean).map(esc).join(" · ")}</p></div>
        ${ev.image ? `<button class="detail-poster" data-zoom="${esc(ev.image)}" aria-label="Agrandir l'affiche"><img referrerpolicy="no-referrer" src="${esc(ev.image)}" alt="Affiche : ${esc(ev.titre)}" onerror="this.parentNode.remove()"></button>` : ""}</div>
        ${tallyEmbed(formId, `Inscription : ${ev.titre}`)}`,
      bind(root) {
        const z = $("[data-zoom]", root);
        if (z) z.addEventListener("click", () => openPhotos([z.dataset.zoom], 0));
        loadTally();
      },
    };
  }

  // ---------- Navigation ----------
  const ROUTES = [
    [/^sorties$/, pageEvents], [/^sortie-(.+)$/, pageEvent],
    [/^voitures$/, pageCars], [/^voiture-(.+)$/, pageCar],
    [/^actualites$/, pageNews], [/^albums$/, pageAlbums], [/^album-(.+)$/, pageAlbum],
    [/^adhesion$/, pageAdhesion], [/^inscription-(.+)$/, pageInscription], [/^commande$/, pageCommande], [/^roadbook-(.+)$/, pageRoadbook],
  ];
  const main = $("main"), page = $("#page");
  const baseTitle = document.title;
  let ready = false;

  function route() {
    let h = location.hash.slice(1);
    try { h = decodeURIComponent(h); } catch (e) { /* ancre mal formée */ }
    for (const [re, fn] of ROUTES) {
      const m = re.exec(h);
      if (!m) continue;
      if (!ready) { main.hidden = true; page.hidden = false; page.innerHTML = '<div class="wrap"><p class="muted">Chargement…</p></div>'; return; }
      const p = fn(m[1]);
      page.innerHTML = `<div class="wrap">${p.html}</div>`;
      if (p.bind) p.bind(page);
      main.hidden = true;
      page.hidden = false;
      document.title = `${p.title} · Borin'Old Cars`;
      window.scrollTo(0, 0);
      return;
    }
    // Accueil (ou une de ses sections).
    const fromPage = !page.hidden;
    page.hidden = true;
    page.innerHTML = "";
    main.hidden = false;
    document.title = baseTitle;
    if (fromPage) {
      const target = h && document.getElementById(h);
      if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
    }
  }
  window.addEventListener("hashchange", route);

  // ---------- Menu mobile ----------
  const menu = $("#menu"), menuBtn = $(".menu-btn");
  menuBtn.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open);
  });
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) { menu.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
  });
  $("#year").textContent = new Date().getFullYear();

  route();
  // Road books des sorties (roadbooks.json de ce dépôt : "id-de-la-sortie": "id-du-fichier-Drive").
  const roadbooks = fetch("roadbooks.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  // Partenaires (sponsors.json de ce dépôt).
  fetch("presse.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then(renderPress);
  fetch("sponsors.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then(renderSponsors);
  // Portraits du comité (portraits.json de ce dépôt : "slug-du-membre": "portraits/fichier.webp").
  const portraits = fetch("portraits.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const affiches = fetch("affiches/index.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const videos = fetch("videos/index.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const actus = fetch("actus.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const encart = fetch("encart.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  Promise.all(["config", "members", "events", "photos", "boutique"].map(load).concat(roadbooks, portraits, affiches, videos, actus, encart, load("parcours"))).then((all) => {
    D.parcours = all.pop() || {};
    D.encart = all.pop() || {};
    D.actus = all.pop() || {};
    D.videos = all.pop() || {};
    D.affiches = all.pop() || {};
    D.portraits = all.pop() || {};
    D.roadbooks = all.pop() || {};
    prepare(...all);
    // Une partie en erreur n'empêche pas le reste de s'afficher.
    try { renderHome(); } catch (e) { console.error(e); }
    try { renderEncart(); } catch (e) { console.error(e); }
    ready = true;
    route();
  });
})();
