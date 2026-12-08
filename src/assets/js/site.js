/* Site d'Audencia Finance : script commun à toutes les pages.
   - menu principal (méga-menu au clic, au survol et au clavier), tiroir mobile ;
   - apparition des blocs au défilement, année du pied de page ;
   - lecture des contenus publiés dans Supabase (actualités, événements, offres, partenaires,
     bureau, cours, assemblées générales) : chaque bloc à remplir porte data-liste="…" ;
   - formulaires (newsletter, contact, dépôt d'offre). */
(function () {
  "use strict";

  const CONFIG = window.AF_CONFIG || {};
  let client = null;
  function base() {
    if (client) return client;
    if (!window.supabase || !CONFIG.supabaseUrl) return null;
    client = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseCle, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return client;
  }

  // ------------------------------------------------------------------ outils
  const echapper = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  // Espace fine insécable avant : ; ! ? (typographie française)
  const fr = (s) => echapper(s).replace(/ ([:;!?»])/g, " $1").replace(/« /g, "« ");
  const ZONE = "Europe/Paris";
  const fmt = (options) => new Intl.DateTimeFormat("fr-FR", { timeZone: ZONE, ...options });
  const dateLongue = (d) => fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(d));
  const dateCourte = (d) => fmt({ day: "numeric", month: "long", year: "numeric" }).format(new Date(d));
  const jourMois = (d) => ({ jour: fmt({ day: "numeric" }).format(new Date(d)), mois: fmt({ month: "short" }).format(new Date(d)).replace(".", "") });
  const heure = (d) => fmt({ hour: "2-digit", minute: "2-digit" }).format(new Date(d)).replace(":", " h ").replace(" h 00", " h");
  const paragraphes = (texte) => String(texte || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .map((p) => `<p>${fr(p).replace(/\n/g, "<br>")}</p>`).join("");
  // Adresse d'image acceptée : http(s) (stockage Supabase) ou fichier du site (assets/…)
  const sur = (url) => /^(https?:\/\/|assets\/[\w\-\/.]+$)/i.test(String(url || "")) ? echapper(url) : "";
  const initiales = (m) => `${(m.prenom || "")[0] || ""}${(m.nom || "")[0] || ""}`.toUpperCase();

  function message(el, texte, classe) {
    el.innerHTML = `<div class="${classe || "vide"}">${texte}</div>`;
  }
  // Liste sans contenu : on la marque, demarrer() masque ensuite la section ou affiche son repli
  function vide(el, texte) {
    message(el, texte);
    el.dataset.vide = "1";
  }
  function siVide(el) {
    if (el.dataset.vide !== "1") return;
    const sec = el.closest("section");
    const repli = sec?.querySelector("[data-si-vide]");
    if (repli) { el.hidden = true; repli.hidden = false; reveler(repli); }
    else if (sec?.hasAttribute("data-masquer-si-vide")) sec.hidden = true;
    else return;
    pointsLateraux();
  }
  function erreurChargement(el) {
    message(el, "Le contenu n'a pas pu être chargé. Réessayez dans un instant.");
  }

  // ------------------------------------------------------------------ menu principal
  function menu() {
    const onglets = [...document.querySelectorAll(".nav-principale .onglet")];
    let minuterie = null;
    const fermer = (sauf) => onglets.forEach((b) => {
      if (b === sauf) return;
      b.setAttribute("aria-expanded", "false");
      document.getElementById(b.getAttribute("aria-controls"))?.classList.remove("ouvert");
    });
    const ouvrir = (b) => {
      fermer(b);
      b.setAttribute("aria-expanded", "true");
      document.getElementById(b.getAttribute("aria-controls"))?.classList.add("ouvert");
    };
    const survol = window.matchMedia("(hover: hover) and (pointer: fine)");
    onglets.forEach((b) => {
      const li = b.parentElement;
      b.addEventListener("click", () => (b.getAttribute("aria-expanded") === "true" ? fermer() : ouvrir(b)));
      li.addEventListener("mouseenter", () => { if (!survol.matches) return; clearTimeout(minuterie); minuterie = setTimeout(() => ouvrir(b), 120); });
      li.addEventListener("mouseleave", () => { if (!survol.matches) return; clearTimeout(minuterie); minuterie = setTimeout(() => fermer(), 180); });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const ouvert = onglets.find((b) => b.getAttribute("aria-expanded") === "true");
      if (ouvert) { fermer(); ouvert.focus(); }
      fermerTiroir();
    });
    document.addEventListener("click", (e) => { if (!e.target.closest(".nav-principale")) fermer(); });
    document.addEventListener("focusin", (e) => { if (!e.target.closest(".nav-principale")) fermer(); });

    const boutonMenu = document.querySelector(".bouton-menu");
    const tiroir = document.getElementById("tiroir");
    function fermerTiroir() {
      if (!boutonMenu) return;
      boutonMenu.setAttribute("aria-expanded", "false");
      boutonMenu.setAttribute("aria-label", "Ouvrir le menu");
      tiroir?.classList.remove("ouvert");
      document.body.classList.remove("menu-ouvert");
    }
    boutonMenu?.addEventListener("click", () => {
      const ouvert = boutonMenu.getAttribute("aria-expanded") === "true";
      if (ouvert) return fermerTiroir();
      boutonMenu.setAttribute("aria-expanded", "true");
      boutonMenu.setAttribute("aria-label", "Fermer le menu");
      tiroir?.classList.add("ouvert");
      document.body.classList.add("menu-ouvert");
    });
    tiroir?.addEventListener("click", (e) => { if (e.target.closest("a")) fermerTiroir(); });
    window.matchMedia("(min-width: 1121px)").addEventListener("change", (m) => { if (m.matches) fermerTiroir(); });
  }

  // ------------------------------------------------------------------ apparition au défilement
  function reveler(racine) {
    const blocs = [...(racine || document).querySelectorAll(".reveler:not(.visible)")];
    if (!("IntersectionObserver" in window)) { blocs.forEach((b) => b.classList.add("visible")); return; }
    const obs = new IntersectionObserver((entrees) => entrees.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visible"); obs.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    blocs.forEach((b) => obs.observe(b));
  }

  // ------------------------------------------------------------------ navigation latérale par points
  // Un point par grande section de la page (titre au survol), le point actif suit le défilement.
  const SOMBRES = ".heros, .fond-nuit, .fond-marine, .bandeau, .sur-sombre, .pied, .video-accueil";
  let obsPoints = null;
  function pointsLateraux() {
    document.querySelector(".points")?.remove();
    obsPoints?.disconnect();
    const main = document.getElementById("contenu");
    if (!main || document.body.dataset.page === "admin") return;
    const marques = [...main.querySelectorAll("[data-point]")];
    const cibles = [];
    for (const sec of main.querySelectorAll(":scope > section")) {
      const dedans = marques.filter((m) => sec.contains(m));
      if (dedans.length) { cibles.push(...dedans); continue; }
      const titre = sec.dataset.point || sec.querySelector("h1, h2")?.textContent.trim();
      if (titre) cibles.push(sec);
    }
    if (cibles.length < 3) return;
    const nav = document.createElement("nav");
    nav.className = "points";
    nav.setAttribute("aria-label", "Sections de la page");
    nav.innerHTML = `<ul>${cibles.map((c, i) => {
      if (!c.id) c.id = `section-${i + 1}`;
      const titre = c.dataset.point || c.querySelector("h1, h2")?.textContent.trim() || "";
      return `<li><a href="#${c.id}"><span class="etiquette">${echapper(titre)}</span></a></li>`;
    }).join("")}</ul>`;
    document.body.appendChild(nav);
    const liens = [...nav.querySelectorAll("a")];
    const activer = (cible) => {
      liens.forEach((a) => a.toggleAttribute("aria-current", a.hash === `#${cible.id}`));
      nav.classList.toggle("sur-fond-sombre", !!cible.closest(SOMBRES) || cible.matches(SOMBRES));
    };
    obsPoints = new IntersectionObserver((entrees) => entrees.forEach((e) => { if (e.isIntersecting) activer(e.target); }),
      { rootMargin: "-45% 0px -50% 0px" });
    cibles.forEach((c) => obsPoints.observe(c));
    activer(cibles[0]);
  }

  // ------------------------------------------------------------------ carte d'implantation : seuls les points bleus réagissent
  function carteReseau() {
    const lieux = [...document.querySelectorAll(".reseau .lieu")];
    if (!lieux.length) return;
    const fermer = (sauf) => lieux.forEach((l) => { if (l === sauf) return;
      l.querySelector(".point").setAttribute("aria-expanded", "false"); l.querySelector(".fiche").hidden = true; });
    const ouvrir = (l) => { fermer(l); l.querySelector(".point").setAttribute("aria-expanded", "true"); l.querySelector(".fiche").hidden = false; };
    const survol = window.matchMedia("(hover: hover)").matches;
    lieux.forEach((l) => {
      const b = l.querySelector(".point");
      b.addEventListener("click", (e) => { e.stopPropagation(); b.getAttribute("aria-expanded") === "true" ? fermer() : ouvrir(l); });
      if (survol) { l.addEventListener("mouseenter", () => ouvrir(l)); l.addEventListener("mouseleave", () => fermer()); }
    });
    document.addEventListener("click", (e) => { if (!e.target.closest(".reseau .lieu")) fermer(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") fermer(); });
  }

  // ------------------------------------------------------------------ défilement en relief (parallaxe)
  // data-parallaxe="0.12" : l'élément glisse plus lentement (ou plus vite si négatif) que la page.
  function parallaxe() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = [...document.querySelectorAll("[data-parallaxe]")];
    if (!els.length) return;
    let attente = false;
    const maj = () => {
      attente = false;
      const h = window.innerHeight;
      for (const el of els) {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -200 || r.top > h + 200) continue;
        const centre = r.top + r.height / 2 - h / 2;
        const borne = r.height * 0.11; // jamais plus que la marge de l'image : aucun bord ne se découvre
        const d = Math.max(-borne, Math.min(borne, -centre * parseFloat(el.dataset.parallaxe)));
        el.style.transform = `translate3d(0, ${d.toFixed(1)}px, 0)`;
      }
    };
    window.addEventListener("scroll", () => { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
    window.addEventListener("resize", maj);
    maj();
  }

  // ------------------------------------------------------------------ vidéo d'accueil (muette, en boucle)
  function videoAccueil() {
    const v = document.querySelector(".video-accueil video");
    if (!v) return;
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
    const bouton = document.querySelector(".video-accueil .pause");
    const maj = () => { if (bouton) { bouton.setAttribute("aria-pressed", String(v.paused)); bouton.setAttribute("aria-label", v.paused ? "Lire la vidéo" : "Mettre la vidéo en pause"); } };
    if (reduit.matches) v.pause(); else v.play().catch(() => {});
    bouton?.addEventListener("click", () => { v.paused ? v.play() : v.pause(); });
    v.addEventListener("play", maj); v.addEventListener("pause", maj); maj();
  }

  // ------------------------------------------------------------------ actualités
  const IMAGES_CATEGORIE = {
    "Vie de l'association": "assets/img/photos/atelier-etudiants.webp",
    "Analyse de marché": "assets/img/photos/graphique-ecran.webp",
    "Corporate finance": "assets/img/photos/dossier-deal.webp",
    Interview: "assets/img/photos/micro-studio.webp",
    Publication: "assets/img/photos/presse-economique.webp",
  };
  function carteActu(a) {
    const image = sur(a.image_url) || IMAGES_CATEGORIE[a.categorie] || "assets/img/photos/presse-economique.webp";
    return `<a class="carte actu reveler" href="article.html?slug=${encodeURIComponent(a.slug)}">
      <div class="vignette"><img src="${image}" alt="" loading="lazy"></div>
      <div class="corps-carte">
        <span class="surtitre">${echapper(a.categorie)}</span>
        <h3>${fr(a.titre)}</h3>
        ${a.chapo ? `<p>${fr(a.chapo)}</p>` : ""}
        <span class="date">${dateCourte(a.publie_le)}</span>
      </div>
    </a>`;
  }
  async function listeActualites(el) {
    const db = base(); if (!db) return erreurChargement(el);
    const limite = Number(el.dataset.limite) || 200;
    const filtres = el.dataset.filtres !== undefined;
    const params = new URLSearchParams(location.search);
    let categorie = params.get("categorie") || "", annee = "", texte = "";
    const { data, error } = await db.from("actualites").select("slug,titre,chapo,categorie,image_url,publie_le")
      .eq("publie", true).order("publie_le", { ascending: false }).limit(limite);
    if (error) return erreurChargement(el);
    const toutes = data || [];
    const cats = ["Vie de l'association", "Analyse de marché", "Corporate finance", "Interview", "Publication"];
    const annees = [...new Set(toutes.map((a) => fmt({ year: "numeric" }).format(new Date(a.publie_le))))];
    // Barre de filtres dessinée une fois (catégories, recherche, année), puis seuls les résultats changent
    el.innerHTML = (filtres ? `<div class="puces" role="group" aria-label="Filtrer par catégorie">
        <button class="puce" type="button" data-cat="">Toutes</button>
        ${cats.map((c) => `<button class="puce" type="button" data-cat="${echapper(c)}">${echapper(c)}</button>`).join("")}
      </div>
      <form class="filtres" role="search" aria-label="Rechercher une publication">
        <label>Rechercher<input type="search" name="texte" placeholder="Titre, sujet…"></label>
        <label>Année<select name="annee"><option value="">Toutes</option>${annees.map((x) => `<option>${x}</option>`).join("")}</select></label>
      </form>
      <p class="note" data-compte aria-live="polite"></p>` : "") + `<div data-resultats></div>`;
    const zone = el.querySelector("[data-resultats]");
    function dessiner() {
      el.querySelectorAll(".puce").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === categorie)));
      const t = texte.toLowerCase();
      const liste = toutes.filter((a) => (!categorie || a.categorie === categorie)
        && (!annee || fmt({ year: "numeric" }).format(new Date(a.publie_le)) === annee)
        && (!t || `${a.titre} ${a.chapo || ""}`.toLowerCase().includes(t)));
      const compte = el.querySelector("[data-compte]");
      if (compte) compte.textContent = toutes.length ? `${liste.length} publication${liste.length > 1 ? "s" : ""}` : "";
      if (!toutes.length) el.dataset.vide = "1";
      zone.innerHTML = liste.length
        ? `<div class="cartes${liste.length === 1 ? " a-la-une" : ""}" style="--n:${Math.min(Number(el.dataset.colonnes) || 3, liste.length)}">${liste.map(carteActu).join("")}</div>`
        : `<div class="vide">${toutes.length ? "Aucune publication ne correspond à ces critères pour le moment." : "Les premières analyses et actualités de l'association arrivent très bientôt."}</div>`;
      reveler(zone);
    }
    el.addEventListener("click", (e) => {
      const b = e.target.closest(".puce"); if (!b) return;
      categorie = b.dataset.cat;
      const url = new URL(location.href);
      if (categorie) url.searchParams.set("categorie", categorie); else url.searchParams.delete("categorie");
      history.replaceState(null, "", url);
      dessiner();
    });
    const form = el.querySelector("form.filtres");
    form?.addEventListener("input", () => { texte = form.texte.value.trim(); annee = form.annee.value; dessiner(); });
    form?.addEventListener("submit", (e) => e.preventDefault());
    dessiner();
  }

  async function article(el) {
    const db = base(); if (!db) return erreurChargement(el);
    const slug = new URLSearchParams(location.search).get("slug");
    if (!slug) return message(el, `Article introuvable. <a href="actualites.html">Voir toutes les actualités</a>.`);
    const { data, error } = await db.from("actualites").select("*").eq("slug", slug).eq("publie", true).maybeSingle();
    if (error) return erreurChargement(el);
    if (!data) return message(el, `Cet article n'existe pas ou n'est plus en ligne. <a href="actualites.html">Voir toutes les actualités</a>.`);
    document.title = `${data.titre} | Audencia Finance`;
    document.querySelector('meta[name="description"]')?.setAttribute("content", data.chapo || data.titre);
    const courant = document.querySelector('.fil [aria-current]');
    if (courant) courant.textContent = data.titre;
    const image = sur(data.image_url);
    const mots = `${data.chapo || ""} ${data.contenu || ""}`.split(/\s+/).filter(Boolean).length;
    const lecture = Math.max(1, Math.round(mots / 220));
    const adresse = encodeURIComponent(location.href), titreUrl = encodeURIComponent(data.titre);
    const partage = `<div class="partage"><span>Partager</span>
      <a href="https://www.linkedin.com/sharing/share-offsite/?url=${adresse}" rel="noopener" target="_blank">LinkedIn</a>
      <a href="https://x.com/intent/post?url=${adresse}&amp;text=${titreUrl}" rel="noopener" target="_blank">X</a>
      <button type="button" class="lien" data-copier>Copier le lien</button></div>`;
    el.innerHTML = `<header class="article-entete"><div class="conteneur etroit">
        <a class="retour-liste" href="actualites.html">← Actualités</a>
        <span class="surtitre">${echapper(data.categorie)}</span>
        <h1>${fr(data.titre)}</h1><span class="trait"></span>
        <p class="meta">${dateLongue(data.publie_le)}${data.auteur ? ` · ${echapper(data.auteur)}` : ""} · ${lecture} min de lecture</p>
      </div></header>
      ${image ? `<div class="conteneur"><div class="article-image"><img src="${image}" alt=""></div></div>` : ""}
      <div class="conteneur etroit article-corps">
        ${data.chapo ? `<p class="chapeau">${fr(data.chapo)}</p>` : ""}
        ${paragraphes(data.contenu)}
        ${data.categorie === "Analyse de marché" ? `<p class="note avertissement">Analyse rédigée par des étudiants à des fins pédagogiques : elle ne constitue ni un conseil en investissement ni une recommandation.</p>` : ""}
        ${partage}
      </div>
      <section class="section fond-ivoire" data-lies hidden><div class="conteneur">
        <div class="entete-section"><div><span class="surtitre">À découvrir</span><h2 class="titre-section">Sur le même sujet</h2><span class="trait"></span></div>
        <a class="lien-fleche" href="actualites.html">Toutes les actualités</a></div>
        <div class="cartes" style="--n:3" data-lies-liste></div></div></section>`;
    el.querySelector("[data-copier]")?.addEventListener("click", async (e) => {
      try { await navigator.clipboard.writeText(location.href); e.target.textContent = "Lien copié"; } catch { e.target.textContent = location.href; }
    });
    // Articles liés : même catégorie d'abord, puis les plus récents
    const { data: autres } = await db.from("actualites").select("slug,titre,chapo,categorie,image_url,publie_le")
      .eq("publie", true).neq("slug", data.slug).order("publie_le", { ascending: false }).limit(12);
    const lies = [...(autres || []).filter((a) => a.categorie === data.categorie), ...(autres || []).filter((a) => a.categorie !== data.categorie)].slice(0, 3);
    if (lies.length) {
      el.querySelector("[data-lies-liste]").innerHTML = lies.map(carteActu).join("");
      el.querySelector("[data-lies]").hidden = false;
      reveler(el);
    }
  }

  // ------------------------------------------------------------------ événements
  function horaire(e) {
    if (e.horaire_a_preciser) return "Horaire à préciser";
    if (!e.fin) return heure(e.debut);
    const memeJour = fmt({ dateStyle: "short" }).format(new Date(e.debut)) === fmt({ dateStyle: "short" }).format(new Date(e.fin));
    return memeJour ? `${heure(e.debut)} à ${heure(e.fin)}` : `${heure(e.debut)}, jusqu'au ${dateCourte(e.fin)}`;
  }
  function ligneEvenement(e, passe) {
    const { jour, mois } = jourMois(e.debut);
    const lien = sur(e.lien_inscription);
    return `<article class="evenement reveler${passe ? " passe" : ""}">
      <div class="jour"><strong>${jour}</strong><span>${mois}</span></div>
      <div>
        <span class="surtitre">${echapper(e.type)} · ${echapper(e.campus)}</span>
        <h3>${fr(e.titre)}</h3>
        <p class="meta">${dateLongue(e.debut)} · ${horaire(e)}${e.lieu ? ` · ${echapper(e.lieu)}` : ""}</p>
        ${e.description ? `<p>${fr(e.description)}</p>` : ""}
      </div>
      <div class="action">${lien && !passe ? `<a class="bouton secondaire" href="${lien}" rel="noopener" target="_blank">S'inscrire</a>` : ""}</div>
    </article>`;
  }
  async function listeEvenements(el) {
    const db = base(); if (!db) return erreurChargement(el);
    const periode = el.dataset.periode || "avenir";
    const limite = Number(el.dataset.limite) || 50;
    const maintenant = new Date(Date.now() - 6 * 3600e3).toISOString();
    let q = db.from("evenements").select("*").eq("publie", true);
    q = periode === "passes" ? q.lt("debut", maintenant).order("debut", { ascending: false }) : q.gte("debut", maintenant).order("debut", { ascending: true });
    const { data, error } = await q.limit(limite);
    if (error) return erreurChargement(el);
    if (!data?.length) {
      return vide(el, periode === "passes" ? "Les événements passés apparaîtront ici." :
        `Le programme des prochains événements sera publié très bientôt. Inscrivez-vous à la newsletter pour être prévenu.`);
    }
    el.innerHTML = data.map((e) => ligneEvenement(e, periode === "passes")).join("");
    reveler(el);
  }

  // ------------------------------------------------------------------ offres
  async function listeOffres(el) {
    const db = base(); if (!db) return erreurChargement(el);
    const { data, error } = await db.from("offres").select("*").eq("publie", true).order("created_at", { ascending: false });
    if (error) return erreurChargement(el);
    const aujourdhui = new Date().toISOString().slice(0, 10);
    const offres = (data || []).filter((o) => !o.expire_le || o.expire_le >= aujourdhui);
    // Version courte (page Talents) : les dernières offres, sans filtres
    if (el.dataset.limite) {
      const n = Number(el.dataset.limite);
      el.innerHTML = offres.length ? `<ul class="lignes">${offres.slice(0, n).map((o) => `<li class="ligne">
          <div><span class="surtitre">${echapper(o.domaine)}</span><h3>${fr(o.titre)}</h3>
          <div class="meta"><span>${echapper(o.entreprise)}</span><span>${echapper(o.contrat)}</span>${o.ville ? `<span>${echapper(o.ville)}</span>` : ""}</div></div>
          ${sur(o.lien) ? `<a class="lien-fleche" href="${sur(o.lien)}" rel="noopener" target="_blank">Voir</a>` : ""}</li>`).join("")}</ul>`
        : `<div class="vide">Les offres transmises par nos partenaires seront affichées ici.</div>`;
      if (!offres.length) el.dataset.vide = "1";
      return;
    }
    const valeurs = (cle) => [...new Set(offres.map((o) => o[cle]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
    const choix = (nom, libelle, cle) => `<label>${libelle}<select data-filtre="${cle}"><option value="">Tous</option>${valeurs(cle).map((v) => `<option>${echapper(v)}</option>`).join("")}</select></label>`;
    el.innerHTML = `<form class="filtres" role="search" aria-label="Filtrer les offres">
        <label>Mot-clé<input type="search" data-filtre="texte" placeholder="Intitulé, entreprise…"></label>
        ${choix("contrat", "Contrat", "contrat")}${choix("domaine", "Métier", "domaine")}${choix("ville", "Ville", "ville")}
      </form>
      <p class="note" data-compte aria-live="polite"></p>
      <ul class="lignes" data-resultats></ul>`;
    const form = el.querySelector("form");
    const resultats = el.querySelector("[data-resultats]");
    const compte = el.querySelector("[data-compte]");
    function dessiner() {
      const f = Object.fromEntries([...form.querySelectorAll("[data-filtre]")].map((c) => [c.dataset.filtre, c.value.trim().toLowerCase()]));
      const liste = offres.filter((o) =>
        (!f.contrat || o.contrat.toLowerCase() === f.contrat) && (!f.domaine || o.domaine.toLowerCase() === f.domaine) &&
        (!f.ville || (o.ville || "").toLowerCase() === f.ville) &&
        (!f.texte || `${o.titre} ${o.entreprise} ${o.description || ""}`.toLowerCase().includes(f.texte)));
      compte.textContent = offres.length ? `${liste.length} offre${liste.length > 1 ? "s" : ""}` : "";
      resultats.innerHTML = liste.length ? liste.map((o) => `<li class="ligne">
          <div>
            <span class="surtitre">${echapper(o.domaine)}</span>
            <h3>${fr(o.titre)}</h3>
            <div class="meta"><span>${echapper(o.entreprise)}</span><span>${echapper(o.contrat)}</span>${o.ville ? `<span>${echapper(o.ville)}</span>` : ""}${o.debut ? `<span>Début : ${echapper(o.debut)}</span>` : ""}</div>
            ${o.description ? `<p class="description">${fr(o.description)}</p>` : ""}
          </div>
          ${sur(o.lien) ? `<a class="lien-fleche" href="${sur(o.lien)}" rel="noopener" target="_blank">Postuler</a>` : ""}
        </li>`).join("")
        : `<li class="vide">${offres.length ? "Aucune offre ne correspond à ces critères." : "Aucune offre n'est en ligne aujourd'hui. Les offres transmises par nos partenaires sont publiées ici après relecture : revenez bientôt, ou suivez l'AF sur LinkedIn pour être prévenu."}</li>`;
    }
    form.addEventListener("input", dessiner);
    form.addEventListener("submit", (e) => e.preventDefault());
    dessiner();
  }

  // ------------------------------------------------------------------ partenaires
  async function listePartenaires(el) {
    const db = base(); if (!db) return erreurChargement(el);
    const { data, error } = await db.from("partenaires").select("*").eq("publie", true).order("ordre").order("nom");
    if (error) return erreurChargement(el);
    if (!data?.length) return vide(el, `Nos partenaires seront présentés ici. Vous souhaitez en faire partie ? <a href="#devenir-partenaire">Devenez partenaire</a>.`);
    // Une case « Devenir partenaire » termine la grille ; 3 ou 4 colonnes selon le total, pour éviter les cases vides
    const total = data.length + 1;
    const colonnes = total % 4 === 0 ? 4 : total % 3 === 0 ? 3 : 4;
    el.innerHTML = `<div class="logos" style="--colonnes:${colonnes}">${data.map((p) => {
      const lien = sur(p.site);
      const balise = lien ? `a href="${lien}" rel="noopener" target="_blank"` : "div";
      return `<${balise} class="reveler">
        <div class="logo">${sur(p.logo_url) ? `<img src="${sur(p.logo_url)}" alt="${echapper(p.nom)}" loading="lazy">` : `<span class="nom-seul">${echapper(p.nom)}</span>`}</div>
        <span class="surtitre" style="margin:0">${echapper(p.categorie)}</span>
        ${p.description ? `<p>${fr(p.description)}</p>` : ""}
      </${lien ? "a" : "div"}>`;
    }).join("")}<a class="reveler rejoindre-partenaires" href="#devenir-partenaire">
        <span class="surtitre" style="margin:0">Votre entreprise</span>
        <span class="titre-case">Devenir partenaire d'Audencia Finance</span>
        <span class="lien-fleche">Nous contacter</span>
      </a></div>`;
    reveler(el);
  }

  // ------------------------------------------------------------------ bureau
  const ORDRE_POLES = ["Bureau", "Événements", "Démarchage", "Communication", "Expertise"];
  const TEXTE_POLES = {
    "Bureau": "Il dirige l'association, représente l'AF auprès de l'école et des partenaires, et veille aux deux filières.",
    "Événements": "Conférences, visites, études de cas et concours : il construit le programme de l'année.",
    "Démarchage": "Il noue les relations avec les entreprises, les intervenants et les partenaires.",
    "Communication": "Réseaux sociaux, affiches, photos : il fait connaître l'association et ses rendez-vous.",
    "Expertise": "Cours, articles, analyses, newsletter : il produit le contenu financier de l'AF.",
  };
  function personne(m) {
    const photo = sur(m.photo_url);
    return `<article class="personne reveler">
      <div class="portrait">${photo ? `<img src="${photo}" alt="Portrait de ${echapper(m.prenom)} ${echapper(m.nom)}" loading="lazy">` : `<span class="initiales" aria-hidden="true">${echapper(initiales(m))}</span>`}</div>
      <h3>${echapper(m.prenom)} ${echapper(m.nom)}</h3>
      <p class="poste">${echapper(m.poste)}</p>
      ${m.filiere || m.campus ? `<p class="meta">${[m.filiere, m.campus].filter(Boolean).map(echapper).join(" · ")}</p>` : ""}
      ${sur(m.linkedin) ? `<a class="linkedin" href="${sur(m.linkedin)}" rel="noopener" target="_blank">LinkedIn</a>` : ""}
    </article>`;
  }
  // Deux équipes distinctes : Nantes (Atlantic Campus) et Paris, chacune avec sa photo de mandat et ses pôles.
  const CAMPUS_EQUIPES = [
    { cle: "Nantes", id: "equipe-nantes", lieu: "Atlantic Campus", titre: "L'équipe de Nantes",
      texte: "Le cœur historique de l'association : le bureau, les quatre pôles et les deux filières, Corporate et Market." },
    { cle: "Paris", id: "equipe-paris", lieu: "Campus de Paris", titre: "L'équipe de Paris",
      texte: "L'antenne parisienne d'Audencia Finance, au plus près des banques, des fonds et des salles de marché." },
  ];
  const ancre = (p) => p.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  function photoMandat(mandat, campus) {
    const photo = sur(mandat?.photo_url);
    const libelle = mandat?.libelle || "en cours";
    return `<figure class="photo-mandat">
      <div class="cadre">${photo ? `<img src="${photo}" alt="L'équipe ${campus === "Paris" ? "de Paris" : "de Nantes"} d'Audencia Finance, mandat ${echapper(libelle)}" loading="lazy">`
        : `<div class="attente"><img src="assets/img/logo-af-marine.png" alt=""><p>La photo de l'équipe ${campus === "Paris" ? "de Paris" : "de Nantes"}, mandat ${echapper(libelle)}, sera publiée très prochainement : le nouveau mandat arrive.</p></div>`}</div>
      ${photo && mandat?.legende ? `<figcaption>${fr(mandat.legende)}</figcaption>` : ""}
    </figure>`;
  }
  // Frise des mandats d'un campus : une année par point, la grande photo change au clic (l'équipe d'année en année).
  function friseMandats(siens, mandat, campus) {
    const tous = [...siens].sort((a, b) => a.libelle.localeCompare(b.libelle));
    if (tous.length < 2) return "";
    return `<div class="frise-mandats" role="group" aria-label="L'équipe ${campus === "Paris" ? "de Paris" : "de Nantes"} d'année en année">
      <span class="surtitre">D'année en année</span>
      <ol>${tous.map((m) => `<li><button type="button" class="annee-mandat" data-mandat="${echapper(m.libelle)}" aria-pressed="${m === mandat}">
        <span class="repere"></span><strong>${echapper(m.libelle)}</strong><span>${m === mandat ? "Mandat en cours" : sur(m.photo_url) ? "Voir l'équipe" : "Photo à venir"}</span>
      </button></li>`).join("")}</ol>
    </div>`;
  }
  function brancherFrises(el, mandats) {
    el.querySelectorAll(".equipe-campus").forEach((sec) => {
      const campus = sec.dataset.campus;
      sec.querySelectorAll(".annee-mandat").forEach((b) => b.addEventListener("click", () => {
        const m = mandats.find((x) => (x.campus || "Nantes") === campus && x.libelle === b.dataset.mandat);
        sec.querySelector(".photo-equipe").innerHTML = photoMandat(m, campus);
        sec.querySelectorAll(".annee-mandat").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      }));
    });
  }
  function poles(liste, prefixe) {
    const noms = [...new Set(liste.map((m) => m.pole || "Autres"))].sort((a, b) =>
      (ORDRE_POLES.indexOf(a) + 1 || 99) - (ORDRE_POLES.indexOf(b) + 1 || 99));
    return noms.map((p) => {
      const gens = liste.filter((m) => (m.pole || "Autres") === p);
      let corps;
      if (p === "Bureau") {
        corps = `<div class="personnes cinq">${gens.map(personne).join("")}</div>`;
      } else {
        const resp = gens.filter((m) => /responsable/i.test(m.poste));
        const autres = gens.filter((m) => !resp.includes(m));
        const groupes = ["Market", "Corporate"].map((f) => [f, autres.filter((m) => m.filiere === f)]).filter(([, g]) => g.length);
        const sansFiliere = autres.filter((m) => !m.filiere);
        corps = `${resp.length ? `<div class="personnes compact">${resp.map(personne).join("")}</div>` : ""}
          ${groupes.map(([f, g]) => `<div class="sous-groupe"><h4 class="etiquette">Filière ${f}</h4><div class="personnes compact">${g.map(personne).join("")}</div></div>`).join("")}
          ${sansFiliere.length ? `<div class="sous-groupe"><div class="personnes compact">${sansFiliere.map(personne).join("")}</div></div>` : ""}`;
      }
      const titre = p === "Bureau" ? "Le bureau" : `Pôle ${p}`;
      return `<section class="groupe-bureau" id="${prefixe}-${p === "Bureau" ? "bureau" : "pole-" + ancre(p)}">
        <header><h3>${echapper(titre)}</h3>${TEXTE_POLES[p] ? `<p>${fr(TEXTE_POLES[p])}</p>` : ""}</header>${corps}</section>`;
    }).join("");
  }
  async function bureau(el) {
    const db = base(); if (!db) return erreurChargement(el);
    const [{ data: mandats }, { data: membres, error }] = await Promise.all([
      db.from("mandats").select("*").eq("publie", true).order("libelle", { ascending: false }),
      db.from("membres").select("*").eq("publie", true).order("ordre").order("nom"),
    ]);
    if (error) return erreurChargement(el);
    let total = 0;
    el.innerHTML = CAMPUS_EQUIPES.map((c) => {
      const siens = (mandats || []).filter((m) => (m.campus || "Nantes") === c.cle);
      const mandat = siens.find((m) => m.actif) || siens[0];
      const libelle = mandat?.libelle || "";
      const liste = (membres || []).filter((m) => (m.campus || "Nantes") === c.cle && (!libelle || !m.mandat || m.mandat === libelle));
      total += liste.length;
      const prefixe = ancre(c.cle);
      const chips = liste.length ? `<nav class="puces" aria-label="Pôles de l'équipe ${c.cle === "Paris" ? "de Paris" : "de Nantes"}">${[...new Set(liste.map((m) => m.pole || "Autres"))]
        .sort((a, b) => (ORDRE_POLES.indexOf(a) + 1 || 99) - (ORDRE_POLES.indexOf(b) + 1 || 99))
        .map((p) => `<a class="puce" href="#${prefixe}-${p === "Bureau" ? "bureau" : "pole-" + ancre(p)}">${echapper(p)}</a>`).join("")}</nav>` : "";
      return `<section class="equipe-campus" id="${c.id}" data-point="${c.titre}" data-campus="${c.cle}">
        <header class="equipe-entete reveler">
          <span class="surtitre">${c.cle}<span class="barre">|</span><span class="precision">${c.lieu}${libelle ? ` · mandat ${echapper(libelle)}` : ""}</span></span>
          <h2 class="titre-section">${c.titre}</h2><span class="trait"></span>
          <p class="chapeau">${fr(c.texte)}</p>
        </header>
        <div class="reveler"><div class="photo-equipe" aria-live="polite">${photoMandat(mandat, c.cle)}</div>${friseMandats(siens, mandat, c.cle)}</div>
        ${chips}
        ${liste.length ? poles(liste, prefixe) : `<p class="vide">La composition de l'équipe ${c.cle === "Paris" ? "de Paris" : "de Nantes"} sera publiée très bientôt.</p>`}
      </section>`;
    }).join("");
    const compte = document.querySelector("[data-compte-membres]");
    if (compte) compte.textContent = String(total);
    brancherFrises(el, mandats || []);
    reveler(el);
    pointsLateraux();
  }

  // ------------------------------------------------------------------ cours (couverture et titre seulement)
  // Chaque filière est une étagère de brochures : couverture photo voilée de marine, titre en capitales fines,
  // collection « Filière · numéro », emblème AF en pied. Flèches sous l'étagère quand elle déborde.
  const FILIERES_COURS = {
    Corporate: { titre: "Corporate", texte: "Finance d'entreprise : comptabilité, analyse financière, valorisation, financement et métiers du deal." },
    Market: { titre: "Market", texte: "Finance de marché : produits, marchés, gestion de portefeuille et métiers de la salle des marchés." },
    Outils: { titre: "Outils et certifications", texte: "" },
  };
  const PHOTO_COUVERTURE = "assets/img/cours/couverture.webp";
  function brochure(c) {
    const num = String(c.numero).padStart(2, "0");
    const nom = `${c.filiere} · ${num}`;
    const image = sur(c.couverture_url);
    if (image) {
      return `<article class="brochure image-seule" aria-label="Cours ${echapper(nom)} : ${echapper(c.titre)}"><img class="brochure-photo" src="${image}" alt="" loading="lazy"></article>`;
    }
    return `<article class="brochure" aria-label="Cours ${echapper(nom)} : ${echapper(c.titre)}">
      <img class="brochure-photo" src="${PHOTO_COUVERTURE}" alt="" loading="lazy">
      <div class="brochure-centre"><h4>${fr(c.titre)}</h4><span class="brochure-coll">${echapper(nom)}</span></div>
      <div class="brochure-marque"><img src="assets/img/logo-af-blanc.png" alt=""><span>Audencia Finance</span></div>
    </article>`;
  }
  function brochureAVenir(filiere) {
    return `<article class="brochure a-venir" aria-label="Premier cours ${echapper(filiere)} à paraître">
      <div class="brochure-centre"><span class="brochure-coll">${echapper(filiere)} · 01</span><h4>Premier cours à paraître</h4></div>
      <div class="brochure-marque"><img src="assets/img/logo-af-marine.png" alt=""><span>Audencia Finance</span></div>
    </article>`;
  }
  function etagere(f, liste) {
    const t = FILIERES_COURS[f];
    return `<section class="filiere-cours reveler" id="cours-${f.toLowerCase()}" aria-labelledby="titre-cours-${f.toLowerCase()}">
      <div class="filiere-entete">
        <span class="surtitre">Filière</span>
        <h3 id="titre-cours-${f.toLowerCase()}">${t.titre}</h3>
        ${t.texte ? `<p>${fr(t.texte)}</p>` : ""}
      </div>
      <div class="etagere">
        <div class="etagere-piste" tabindex="0" aria-label="Cours de la filière ${echapper(t.titre)}">${liste.length ? liste.map(brochure).join("") : brochureAVenir(f)}</div>
        <div class="etagere-fleches" hidden>
          <button type="button" class="precedent" aria-label="Cours précédents"><svg style="transform:scaleX(-1)" viewBox="0 0 20 10" width="26" height="13" aria-hidden="true"><path d="M0 5h18.5M14 .8 18.5 5 14 9.2" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></button>
          <button type="button" class="suivant" aria-label="Cours suivants"><svg viewBox="0 0 20 10" width="26" height="13" aria-hidden="true"><path d="M0 5h18.5M14 .8 18.5 5 14 9.2" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></button>
        </div>
      </div>
    </section>`;
  }
  function brancherEtageres(el) {
    el.querySelectorAll(".etagere").forEach((e) => {
      const piste = e.querySelector(".etagere-piste");
      const fleches = e.querySelector(".etagere-fleches");
      const [prec, suiv] = fleches.querySelectorAll("button");
      const pas = () => (piste.querySelector(".brochure")?.getBoundingClientRect().width || 300) + 48;
      const maj = () => {
        const deborde = piste.scrollWidth - piste.clientWidth > 4;
        fleches.hidden = !deborde;
        prec.disabled = piste.scrollLeft <= 2;
        suiv.disabled = piste.scrollLeft >= piste.scrollWidth - piste.clientWidth - 2;
      };
      prec.addEventListener("click", () => piste.scrollBy({ left: -pas(), behavior: "smooth" }));
      suiv.addEventListener("click", () => piste.scrollBy({ left: pas(), behavior: "smooth" }));
      piste.addEventListener("scroll", maj, { passive: true });
      window.addEventListener("resize", maj);
      maj();
    });
  }
  async function listeCours(el) {
    const db = base(); if (!db) return erreurChargement(el);
    const { data, error } = await db.from("cours").select("filiere,numero,titre,couverture_url").eq("publie", true).order("numero");
    if (error) return erreurChargement(el);
    const tous = data || [];
    const filieres = ["Corporate", "Market", "Outils"].filter((f) => tous.some((c) => c.filiere === f));
    if (!filieres.length) return vide(el, "Les premiers cours de l'association seront publiés ici.");
    el.innerHTML = filieres.map((f) => etagere(f, tous.filter((c) => c.filiere === f))).join("");
    brancherEtageres(el);
    reveler(el);
  }

  // ------------------------------------------------------------------ veilles sur l'actualité économique et financière (couverture seule, clic = PDF du jour)
  const JOURS_FR = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  function couvertureVeille(v) {
    const date = JOURS_FR.format(new Date(`${v.date_edition}T00:00:00Z`));
    const pdf = sur(v.pdf_url), image = sur(v.couverture_url);
    if (!pdf || !image) return "";
    return `<a class="brochure image-seule veille-couv" href="${pdf}" target="_blank" rel="noopener"
      aria-label="Veille du ${echapper(date)} : ${echapper(v.titre)} (PDF, nouvel onglet)">
      <img class="brochure-photo" src="${image}" alt="" loading="lazy"></a>`;
  }
  async function listeVeilles(el) {
    const db = base(); if (!db) return erreurChargement(el);
    const limite = Number(el.dataset.limite) || 30;
    const { data, error } = await db.from("veilles").select("date_edition,titre,couverture_url,pdf_url")
      .eq("publie", true).order("date_edition", { ascending: false }).limit(limite);
    if (error) return erreurChargement(el);
    const cartes = (data || []).map(couvertureVeille).filter(Boolean);
    if (!cartes.length) return vide(el, "La veille quotidienne sera publiée ici.");
    el.innerHTML = `<div class="etagere etagere-veille">
        <div class="etagere-piste" tabindex="0" aria-label="Éditions de la veille, de la plus récente à la plus ancienne">${cartes.join("")}</div>
        <div class="etagere-fleches" hidden>
          <button type="button" class="precedent" aria-label="Éditions plus récentes"><svg style="transform:scaleX(-1)" viewBox="0 0 20 10" width="26" height="13" aria-hidden="true"><path d="M0 5h18.5M14 .8 18.5 5 14 9.2" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></button>
          <button type="button" class="suivant" aria-label="Éditions plus anciennes"><svg viewBox="0 0 20 10" width="26" height="13" aria-hidden="true"><path d="M0 5h18.5M14 .8 18.5 5 14 9.2" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></button>
        </div>
      </div>`;
    brancherEtageres(el);
    reveler(el);
  }

  // ------------------------------------------------------------------ assemblées générales
  async function listeAssemblees(el) {
    const db = base(); if (!db) return erreurChargement(el);
    const { data, error } = await db.from("assemblees").select("*").eq("publie", true).order("date_ag", { ascending: false });
    if (error) return erreurChargement(el);
    if (!data?.length) return vide(el, "Les résumés des assemblées générales seront publiés ici.");
    el.innerHTML = data.map((a) => `<article class="assemblee reveler">
      <time datetime="${echapper(a.date_ag)}">${dateCourte(a.date_ag + "T12:00:00Z")}</time>
      <div><h3>${fr(a.titre)}</h3><div class="resume">${paragraphes(a.resume)}</div>
      ${sur(a.document_url) ? `<a class="lien-fleche" href="${sur(a.document_url)}" rel="noopener" target="_blank">Lire le compte rendu</a>` : ""}</div>
    </article>`).join("");
    reveler(el);
  }

  // ------------------------------------------------------------------ accueil : vignettes du héros
  async function teasers(el) {
    const db = base(); if (!db) return;
    const maintenant = new Date().toISOString();
    const [ev, ac] = await Promise.all([
      db.from("evenements").select("titre,debut").eq("publie", true).gte("debut", maintenant).order("debut").limit(1),
      db.from("actualites").select("titre,slug,categorie").eq("publie", true).order("publie_le", { ascending: false }).limit(1),
    ]);
    const e = ev.data?.[0], a = ac.data?.[0];
    const t1 = el.querySelector('[data-teaser="evenement"]'), t2 = el.querySelector('[data-teaser="actualite"]');
    if (e && t1) { t1.querySelector(".surtitre").textContent = `Prochain rendez-vous · ${dateCourte(e.debut)}`; t1.querySelector("strong").innerHTML = fr(e.titre); }
    if (a && t2) { t2.href = `article.html?slug=${encodeURIComponent(a.slug)}`; t2.querySelector(".surtitre").textContent = a.categorie; t2.querySelector("strong").innerHTML = fr(a.titre); }
  }

  // ------------------------------------------------------------------ formulaires
  function retour(form, texte, ok) {
    const r = form.querySelector(".retour");
    if (!r) return;
    r.textContent = texte;
    r.className = `retour ${ok ? "ok" : "erreur"}`;
  }
  const emailValide = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
  function formulaires() {
    document.querySelectorAll("[data-formulaire]").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const db = base();
        const bouton = form.querySelector('[type="submit"]');
        const d = Object.fromEntries(new FormData(form));
        if (d.site_web) return retour(form, "Merci, votre message a bien été envoyé.", true);   // pot de miel
        if (!db) return retour(form, "Le service est momentanément indisponible. Réessayez plus tard.", false);
        const email = String(d.email || "").trim();
        if (!emailValide(email)) return retour(form, "Indiquez une adresse e-mail valide.", false);
        bouton.disabled = true;
        try {
          if (form.dataset.formulaire === "newsletter") {
            const { error } = await db.rpc("inscrire_newsletter", { p_email: email, p_prenom: d.prenom || null });
            if (error) throw error;
            form.reset();
            retour(form, "C'est noté : vous recevrez notre prochaine newsletter.", true);
          } else if (form.dataset.formulaire === "offre") {
            if (!form.querySelector('[name="accord"]')?.checked) throw new Error("accord");
            const lien = String(d.lien || "").trim();
            if (lien && !/^https?:\/\/\S+$/i.test(lien)) throw new Error("lien");
            const { error } = await db.rpc("deposer_offre", {
              p_titre: String(d.titre || "").trim(), p_entreprise: String(d.entreprise || "").trim(),
              p_contrat: d.contrat, p_domaine: d.domaine, p_ville: d.ville || null, p_debut: d.debut || null,
              p_description: d.description || null, p_lien: lien || null,
              p_contact_nom: String(d.contact_nom || "").trim(), p_contact_email: email,
            });
            if (error) throw error;
            form.reset();
            retour(form, "Merci, votre offre est bien reçue. Nous la relisons, puis elle sera publiée sur le site.", true);
          } else {
            if (String(d.message || "").trim().length < 10) throw new Error("court");
            if (!form.querySelector('[name="accord"]')?.checked) throw new Error("accord");
            const { error } = await db.from("messages").insert({
              objet: d.objet || "Question", nom: String(d.nom || "").trim(), email,
              organisation: String(d.organisation || "").trim() || null, campus: d.campus || null, message: String(d.message).trim(),
            });
            if (error) throw error;
            form.reset();
            retour(form, "Merci, votre message a bien été envoyé. Nous vous répondons au plus vite.", true);
          }
        } catch (err) {
          const m = err?.message === "court" ? "Votre message doit faire au moins 10 caractères."
            : err?.message === "accord" ? "Merci d'accepter l'utilisation de vos données pour traiter votre demande."
            : err?.message === "lien" ? "Le lien pour postuler doit commencer par https://."
            : /trop de depots/.test(err?.message || "") ? "Plusieurs offres viennent d'être déposées. Réessayez plus tard ou écrivez-nous."
            : /trop de messages|trop de demandes/.test(err?.message || "") ? "Nous recevons beaucoup de demandes en ce moment. Réessayez dans une heure."
            : /email invalide/.test(err?.message || "") ? "Indiquez une adresse e-mail valide."
            : /objet invalide|nom invalide|message invalide|campus invalide|organisation trop longue/.test(err?.message || "") ? "Un champ n'est pas rempli correctement. Vérifiez le nom et le message, puis réessayez."
            : "L'envoi n'a pas abouti. Vérifiez les champs, puis réessayez.";
          retour(form, m, false);
        } finally {
          bouton.disabled = false;
        }
      });
    });
    // Objet du message prérempli depuis l'adresse (contact.html?objet=Partenariat)
    const objet = new URLSearchParams(location.search).get("objet");
    const select = document.querySelector('[data-formulaire="contact"] [name="objet"]');
    if (objet && select && [...select.options].some((o) => o.value === objet)) select.value = objet;
  }

  // ------------------------------------------------------------------ accueil : un geste = un écran
  // Sur grand écran seulement. Un geste (molette, pavé tactile, flèches, Page suivante) amène au début de
  // l'écran suivant. L'inertie du pavé tactile est ignorée : un nouveau geste n'est accepté qu'après
  // l'arrivée et un court silence. Un écran plus haut que la fenêtre se lit d'abord jusqu'en bas.
  function ecranParEcran() {
    if (document.body.dataset.page !== "index") return;
    const grand = window.matchMedia("(min-width: 1025px) and (min-height: 640px)");
    const doux = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const racine = document.documentElement;
    const entete = () => document.querySelector(".entete")?.offsetHeight || 0;
    const reperes = () => {
      const max = racine.scrollHeight - innerHeight;
      const vue = innerHeight - entete();
      const pts = [0, max];
      document.querySelectorAll(".ecran, .lettre").forEach((e) => {
        const haut = Math.round(e.getBoundingClientRect().top + scrollY - entete());
        pts.push(haut);
        if (e.offsetHeight > vue + 80) pts.push(haut + e.offsetHeight - vue);
      });
      return [...new Set(pts.map((y) => Math.min(Math.max(0, Math.round(y)), max)))].sort((x, y) => x - y);
    };
    let enCours = false, dernierEvenement = 0, cumul = 0, consomme = false;
    const aller = (sens) => {
      const pts = reperes(), y = scrollY;
      const cible = sens > 0 ? pts.find((p) => p > y + 6) : [...pts].reverse().find((p) => p < y - 6);
      if (cible === undefined) return false;
      enCours = true;
      const depart = y, distance = cible - y, duree = doux ? 750 : 1;
      const t0 = performance.now();
      const comportement = racine.style.scrollBehavior;
      racine.style.scrollBehavior = "auto";
      const pas = (t) => {
        const k = Math.min(1, (t - t0) / duree);
        const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        window.scrollTo(0, depart + distance * e);
        if (k < 1) requestAnimationFrame(pas);
        else { racine.style.scrollBehavior = comportement; enCours = false; }
      };
      requestAnimationFrame(pas);
      return true;
    };
    window.addEventListener("wheel", (e) => {
      if (!grand.matches || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || document.body.classList.contains("menu-ouvert")) return;
      e.preventDefault();
      const maintenant = performance.now();
      const silence = maintenant - dernierEvenement;
      dernierEvenement = maintenant;
      // un geste = une suite d'événements sans pause de plus de 180 ms ; il ne fait avancer que d'un écran
      if (silence > 180) { consomme = false; cumul = 0; }
      if (enCours || consomme) return;
      cumul += e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
      if (Math.abs(cumul) < 30) return;
      const sens = Math.sign(cumul);
      consomme = true;
      aller(sens);
    }, { passive: false });
    window.addEventListener("keydown", (e) => {
      if (!grand.matches || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest("input, textarea, select, [contenteditable], button, .menu, .panneau")) return;
      const sens = { ArrowDown: 1, PageDown: 1, " ": e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
      if (!sens) return;
      e.preventDefault();
      if (!enCours) aller(sens);
    });
  }

  // ------------------------------------------------------------------ démarrage
  const RENDUS = {
    actualites: listeActualites, evenements: listeEvenements, offres: listeOffres, partenaires: listePartenaires,
    bureau, cours: listeCours, assemblees: listeAssemblees, veilles: listeVeilles,
  };
  // ------------------------------------------------------------------ convictions une à une
  // Sans JavaScript, toutes les convictions restent lisibles l'une sous l'autre.
  function valeurs() {
    document.querySelectorAll("[data-valeurs]").forEach((bloc) => {
      const items = [...bloc.querySelectorAll(".valeur")];
      const images = [...bloc.querySelectorAll(".valeurs-visuel img")];
      const nav = bloc.querySelector(".valeurs-nav");
      if (items.length < 2 || !nav) return;
      bloc.classList.add("anime");
      nav.hidden = false;
      const compteur = nav.querySelector("b");
      const prec = nav.querySelector(".valeurs-prec");
      const suiv = nav.querySelector(".valeurs-suiv");
      let i = 0;
      const montrer = (n) => {
        i = (n + items.length) % items.length;
        items.forEach((el, k) => { el.classList.toggle("actif", k === i); el.setAttribute("aria-hidden", k === i ? "false" : "true"); });
        images.forEach((el, k) => el.classList.toggle("actif", k === i));
        compteur.textContent = String(i + 1).padStart(2, "0");
      };
      prec.addEventListener("click", () => montrer(i - 1));
      suiv.addEventListener("click", () => montrer(i + 1));
      bloc.addEventListener("keydown", (e) => {
        if (e.target.closest("input, textarea")) return;
        if (e.key === "ArrowLeft") { montrer(i - 1); } else if (e.key === "ArrowRight") { montrer(i + 1); }
      });
      montrer(0);
    });
  }

  function demarrer() {
    menu();
    formulaires();
    document.querySelectorAll("[data-annee]").forEach((s) => { s.textContent = new Date().getFullYear(); });
    document.querySelectorAll("[data-desk]").forEach((a) => { if (CONFIG.desk) a.href = CONFIG.desk; });
    document.querySelectorAll("[data-liste]").forEach((el) => {
      const rendu = RENDUS[el.dataset.liste];
      if (rendu) rendu(el).then(() => siVide(el), () => erreurChargement(el));
    });
    const art = document.querySelector("[data-article]");
    if (art) article(art).catch(() => erreurChargement(art));
    const t = document.querySelector("[data-teasers]");
    if (t) teasers(t).catch(() => {});
    valeurs();
    reveler();
    pointsLateraux();
    parallaxe();
    videoAccueil();
    carteReseau();
    ecranParEcran();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer); else demarrer();
})();
