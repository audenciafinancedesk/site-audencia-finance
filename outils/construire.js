#!/usr/bin/env node
/* Construit le site dans docs/ (dossier publié par GitHub Pages) à partir de src/.

   Utilisation : node outils/construire.js

   Chaque page de src/pages/ commence par un commentaire JSON :
     <!-- { "titre": "…", "description": "…", "rubrique": "association",
            "heros": { "image": "assets/img/photos/x.webp", "surtitre": "A | B", "titre": "…", "chapeau": "…" } } -->
   Le script ajoute l'en-tête (barre utilitaire, menu), le fil d'Ariane, la newsletter et le pied de page,
   copie src/assets/ et produit le plan du site (sitemap.xml) et config.js (adresse Supabase). */
"use strict";
const fs = require("fs");
const path = require("path");

const RACINE = path.resolve(__dirname, "..");
const SRC = path.join(RACINE, "src");
const SORTIE = path.join(RACINE, "docs");
const SITE = JSON.parse(fs.readFileSync(path.join(SRC, "site.json"), "utf8"));

const { blocs, intro } = require("./blocs");
const echapper = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const ICONES = {
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75V21h-4z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.21 8.8 2.2 12 2.2zm0 1.8c-3.15 0-3.5.01-4.74.07-.98.04-1.5.21-1.86.34-.47.18-.8.4-1.15.75-.35.35-.57.68-.75 1.15-.13.36-.3.88-.34 1.86C3.1 9.4 3.1 9.85 3.1 12s0 2.6.06 3.83c.04.98.21 1.5.34 1.86.18.47.4.8.75 1.15.35.35.68.57 1.15.75.36.13.88.3 1.86.34 1.24.06 1.59.07 4.74.07s3.5-.01 4.74-.07c.98-.04 1.5-.21 1.86-.34.47-.18.8-.4 1.15-.75.35-.35.57-.68.75-1.15.13-.36.3-.88.34-1.86.06-1.24.07-1.59.07-4.74s-.01-3.5-.07-4.74c-.04-.98-.21-1.5-.34-1.86a3.1 3.1 0 0 0-.75-1.15 3.1 3.1 0 0 0-1.15-.75c-.36-.13-.88-.3-1.86-.34C15.5 4.01 15.15 4 12 4zm0 3.05a4.95 4.95 0 1 1 0 9.9 4.95 4.95 0 0 1 0-9.9zm0 1.8a3.15 3.15 0 1 0 0 6.3 3.15 3.15 0 0 0 0-6.3zm5.15-3.2a1.16 1.16 0 1 1 0 2.32 1.16 1.16 0 0 1 0-2.32z"/></svg>',
};

const NAV = SITE.navigation;
const rubrique = (id) => NAV.find((n) => n.id === id);

function barreUtile() {
  return `<div class="barre-utile"><div class="conteneur">
  <span class="gauche">L'association de finance d'Audencia · Nantes et Paris</span>
  <a href="${SITE.liens.desk}" class="masque-mobile">Espace membres (Le Desk)</a>
  <a href="contact.html">Nous contacter</a>
  <a href="${SITE.liens.linkedin}" rel="noopener" target="_blank" aria-label="LinkedIn d'Audencia Finance">${ICONES.linkedin}</a>
  <a href="${SITE.liens.instagram}" rel="noopener" target="_blank" aria-label="Instagram d'Audencia Finance">${ICONES.instagram}</a>
</div></div>`;
}

function marque(blanc) {
  return `<a class="marque" href="index.html" aria-label="Audencia Finance, accueil">
    <img src="assets/img/logo-af-${blanc ? "blanc" : "marine"}.png" alt="" width="63" height="46">
    <span class="mot"><span>Audencia</span><span>Finance</span></span></a>`;
}

function entete(actif) {
  const onglets = NAV.map((n, i) => `
      <li class="${n.id === actif ? "actif" : ""}">
        <button class="onglet" type="button" aria-expanded="false" aria-controls="panneau-${n.id}">${echapper(n.titre)}</button>
        <div class="panneau" id="panneau-${n.id}">
          <div class="conteneur">
            <div><p class="panneau-titre">${echapper(n.titre)}</p><p>${echapper(n.texte)}</p><a class="lien-fleche" href="${n.lien}">Découvrir</a></div>
            <ul>${n.sous.map(([t, l]) => `<li><a href="${l}">${echapper(t)}</a></li>`).join("")}</ul>
          </div>
        </div>
      </li>`).join("");
  const tiroir = NAV.map((n) => `
    <details${n.id === actif ? " open" : ""}><summary>${echapper(n.titre)}</summary>
      <ul><li><a href="${n.lien}">Découvrir : ${echapper(n.titre)}</a></li>${n.sous.map(([t, l]) => `<li><a href="${l}">${echapper(t)}</a></li>`).join("")}</ul>
    </details>`).join("");
  return `${barreUtile()}
<header class="entete">
  <div class="conteneur">
    ${marque(false)}
    <nav class="nav-principale" aria-label="Menu principal"><ul>${onglets}
    </ul></nav>
    <button class="bouton-menu" type="button" aria-expanded="false" aria-controls="tiroir" aria-label="Ouvrir le menu"><span></span></button>
  </div>
</header>
<nav class="tiroir" id="tiroir" aria-label="Menu principal">${tiroir}
  <div class="utile"><a href="contact.html">Nous contacter</a><a href="${SITE.liens.desk}">Espace membres (Le Desk)</a><a href="${SITE.liens.linkedin}">LinkedIn</a><a href="${SITE.liens.instagram}">Instagram</a></div>
</nav>`;
}

function heros(h, accueil) {
  if (!h) return "";
  const [cat, prec] = String(h.surtitre || "").split("|").map((s) => s.trim());
  if (!accueil) return herosInterieur(h, cat, prec);
  // Vidéo d'accueil : muette, en boucle, sans commandes (comme un fond animé). Utilisée seulement si le fichier existe ;
  // sinon la photo prend le relais. L'image sert d'affiche pendant le chargement.
  const video = h.video && fs.existsSync(path.join(SRC, h.video));
  const media = video
    ? `<video autoplay muted loop playsinline preload="auto" poster="${h.affiche || h.image}" aria-hidden="true">${
        h.videoMobile && fs.existsSync(path.join(SRC, h.videoMobile)) ? `<source src="${h.videoMobile}" type="video/mp4" media="(max-width: 760px)">` : ""
      }<source src="${h.video}" type="video/mp4"></video>`
    : `<img src="${h.image}" alt="" fetchpriority="high" data-parallaxe="0.12">`;
  return `<section class="heros${accueil ? " accueil" : ""}${video ? " video-accueil" : ""}">
  <div class="image">${media}</div>
  ${video ? '<button class="pause" type="button" aria-pressed="false" aria-label="Mettre la vidéo en pause"></button>' : ""}
  <div class="conteneur">
    ${h.surtitre ? `<span class="surtitre">${echapper(cat)}${prec ? `<span class="barre">|</span><span class="precision">${echapper(prec)}</span>` : ""}</span>` : ""}
    <h1>${h.titre}</h1>
    <span class="trait"></span>
    ${h.chapeau ? `<p class="chapeau">${h.chapeau}</p>` : ""}
    ${h.actions || ""}
    ${h.apres || ""}
  </div>
</section>`;
}

// Pages intérieures : image encadrée, titre en capitales dans un cartouche sombre qui déborde sous l'image.
// Le chapeau et les chiffres passent dans l'introduction qui suit (voir outils/blocs.js).
function herosInterieur(h, cat, prec) {
  return `<section class="heros-int">
  <div class="heros-int-image"><img src="${h.image}" alt="" fetchpriority="high"${h.position ? ` style="object-position:${h.position}"` : ""}></div>
  <div class="conteneur">
    <div class="cartouche">
      ${h.surtitre ? `<span class="surtitre">${echapper(cat)}${prec ? `<span class="barre">|</span><span class="precision">${echapper(prec)}</span>` : ""}</span>` : ""}
      <h1>${h.titre}</h1>
    </div>
  </div>
</section>`;
}

function fil(meta) {
  if (meta.nom === "index") return "";
  const r = rubrique(meta.rubrique);
  const etapes = [["Accueil", "index.html"]];
  if (r && r.lien !== `${meta.nom}.html`) etapes.push([r.titre, r.lien]);
  etapes.push([meta.court || meta.titre, null]);
  return `<nav class="fil" aria-label="Fil d'Ariane"><div class="conteneur"><ol>${etapes.map(([t, l]) =>
    l ? `<li><a href="${l}">${echapper(t)}</a></li>` : `<li aria-current="page">${echapper(t)}</li>`).join("")}</ol></div></nav>`;
}

// Données structurées de l'association (page d'accueil) : nom, adresses des deux campus, réseaux
function organisation() {
  const lieu = ([rue, ville]) => ({ "@type": "PostalAddress", streetAddress: rue, postalCode: ville.split(" ")[0],
    addressLocality: ville.split(" ").slice(1).join(" "), addressCountry: "FR" });
  const donnees = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.nom,
    alternateName: "AF",
    url: SITE.url,
    logo: `${SITE.url}assets/img/logo-af-marine.png`,
    description: SITE.description,
    foundingDate: "2014",
    parentOrganization: { "@type": "CollegeOrUniversity", name: "Audencia", url: SITE.liens.audencia },
    address: [lieu(SITE.adresse.nantes.slice(1)), lieu(SITE.adresse.paris.slice(1))],
    sameAs: [SITE.liens.instagram, SITE.liens.linkedin],
  };
  return `<script type="application/ld+json">${JSON.stringify(donnees)}</script>`;
}

function lettre() {
  return `<section class="lettre" aria-labelledby="titre-lettre">
  <div class="conteneur">
    <div class="lettre-texte">
      <span class="surtitre">Newsletter | Chaque semaine</span>
      <h2 id="titre-lettre">La finance de la semaine, en cinq minutes</h2>
      <ul class="lettre-sommaire">
        <li><strong>3</strong><span>actualités clés des marchés et des entreprises</span></li>
        <li><strong>1</strong><span>chiffre de la semaine, expliqué</span></li>
        <li><strong>1</strong><span>notion de finance rendue simple</span></li>
      </ul>
    </div>
    <form data-formulaire="newsletter" novalidate>
      <label class="visuellement-cache" for="lettre-prenom">Prénom</label>
      <input id="lettre-prenom" name="prenom" type="text" placeholder="Prénom" autocomplete="given-name">
      <label class="visuellement-cache" for="lettre-email">Adresse e-mail</label>
      <input id="lettre-email" name="email" type="email" placeholder="Adresse e-mail" autocomplete="email" required>
      <div class="pot-de-miel" aria-hidden="true"><label>Site web<input name="site_web" type="text" tabindex="-1" autocomplete="off"></label></div>
      <button class="bouton plein" type="submit">S'inscrire</button>
      <p class="consentement">Gratuite, un envoi par semaine, désinscription en un clic. <a href="confidentialite.html">Données personnelles</a>.</p>
      <p class="retour" role="status"></p>
    </form>
  </div>
</section>`;
}

function pied() {
  return `<footer class="pied sur-sombre">
  <div class="conteneur">
    <div class="haut">
      <div class="identite">
        <a class="marque" href="index.html" aria-label="Audencia Finance, accueil"><img src="assets/img/logo-af-blanc.png" alt="" width="52" height="38"><span class="mot"><span>Audencia</span><span>Finance</span></span></a>
        <address>${SITE.adresse.nantes.join(", ")}<br>${SITE.adresse.paris.join(", ")}</address>
        <div class="reseaux">
          <a href="${SITE.liens.linkedin}" rel="noopener" target="_blank" aria-label="LinkedIn">${ICONES.linkedin}</a>
          <a href="${SITE.liens.instagram}" rel="noopener" target="_blank" aria-label="Instagram">${ICONES.instagram}</a>
        </div>
      </div>
      <div class="liens-forts"><a href="campus.html">Campus et contact</a><a href="${SITE.liens.desk}">Espace membres</a></div>
    </div>
    <div class="bas">
      <span>© <span data-annee></span> Audencia Finance</span>
      <a href="mentions-legales.html">Mentions légales</a>
      <a href="confidentialite.html">Données personnelles</a>
      <a href="plan-du-site.html">Plan du site</a>
      <a href="#haut" class="haut-de-page" aria-label="Haut de page">↑</a>
    </div>
  </div>
</footer>`;
}

// Typographie française dans le texte (jamais dans les balises) : espace fine insécable avant : ; ! ? »
// et après «, espace insécable avant % et €.
function typographie(html) {
  return html.split(/(<[^>]*>)/).map((bout) => bout.startsWith("<") ? bout :
    bout.replace(/ ([:;!?»])/g, "\u202F$1").replace(/« /g, "«\u202F").replace(/ ([%€])/g, "\u00A0$1")).join("");
}

// {{inclure:nom}} dans une page insère src/partiels/nom.svg ou nom.html (ex. la carte d'implantation)
function inclure(html) {
  return html.replace(/\{\{inclure:([a-z0-9-]+)\}\}/g, (_, nom) => {
    for (const ext of [".svg", ".html"]) {
      const f = path.join(SRC, "partiels", nom + ext);
      if (fs.existsSync(f)) return fs.readFileSync(f, "utf8");
    }
    throw new Error(`partiel ${nom} introuvable`);
  });
}

// Empreinte de version : change dès que le fichier change, pour que les navigateurs ne gardent pas un ancien CSS ou JS.
const EMPREINTES = {};
function versionne(f) {
  if (!(f in EMPREINTES)) {
    const chemin = path.join(SRC, f);
    EMPREINTES[f] = fs.existsSync(chemin) ? require("crypto").createHash("md5").update(fs.readFileSync(chemin)).digest("hex").slice(0, 8) : "";
  }
  return EMPREINTES[f] ? `${f}?v=${EMPREINTES[f]}` : f;
}

function page(meta, corps) {
  corps = typographie(blocs(inclure(corps), meta.nom));
  const titre = meta.nom === "index" ? `${SITE.nom} | L'association de finance d'Audencia, Nantes et Paris` : `${meta.titre} | ${SITE.nom}`;
  const description = meta.description || SITE.description;
  const image = meta.heros?.image || "assets/img/photos/tours.webp";
  const scripts = ["assets/js/supabase.js", "config.js", "assets/js/site.js", ...(meta.scripts || [])];
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
${meta.nom === "404" ? `<base href="${SITE.url}">` : ""}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${echapper(titre)}</title>
<meta name="description" content="${echapper(description)}">
<link rel="canonical" href="${SITE.url}${meta.nom === "index" ? "" : meta.nom + ".html"}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.nom}">
<meta property="og:title" content="${echapper(titre)}">
<meta property="og:description" content="${echapper(description)}">
<meta property="og:image" content="${SITE.url}${image}">
<meta property="og:locale" content="fr_FR">
<meta name="theme-color" content="#0b1830">
<link rel="icon" href="assets/img/favicon-32.png?v=2" sizes="32x32">
<link rel="icon" href="assets/img/favicon.png?v=2" sizes="256x256">
<link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png?v=2">
<link rel="preload" href="assets/polices/Jost-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${versionne("assets/css/site.css")}">
<script>document.documentElement.classList.add("js")</script>
${meta.noindex || SITE.indexer === false ? '<meta name="robots" content="noindex, nofollow">' : ""}
${meta.nom === "index" ? organisation() : ""}
</head>
<body id="haut" data-page="${meta.nom}">
<a class="evitement" href="#contenu">Aller au contenu</a>
<a class="evitement" href="#pied">Aller au pied de page</a>
${meta.sansGabarit ? "" : typographie(entete(meta.rubrique))}
<main id="contenu">
${typographie(heros(meta.heros, meta.nom === "index"))}
${meta.sansGabarit ? "" : fil(meta)}
${meta.heros && meta.nom !== "index" ? typographie(intro(meta.heros)) : ""}
${corps}
</main>
${meta.sansGabarit || meta.sansLettre ? "" : typographie(lettre())}
<div id="pied">${meta.sansGabarit ? "" : typographie(pied())}</div>
${scripts.map((s) => `<script src="${versionne(s)}" defer></script>`).join("\n")}
</body>
</html>
`;
}

function planDuSite() {
  const blocs = NAV.map((n) => `<div><h2><a href="${n.lien}">${echapper(n.titre)}</a></h2><ul>${n.sous.map(([t, l]) => `<li><a href="${l}">${echapper(t)}</a></li>`).join("")}</ul></div>`).join("");
  return `<!-- {"titre": "Plan du site", "description": "Toutes les pages du site d'Audencia Finance."} -->
<section class="section"><div class="conteneur">
  <span class="surtitre">Plan du site</span><h1 class="titre-section">Toutes les pages du site</h1><span class="trait"></span>
  <div class="plan" style="margin-top:56px">${blocs}
    <div><h2>Informations</h2><ul><li><a href="index.html">Accueil</a></li><li><a href="mentions-legales.html">Mentions légales</a></li><li><a href="confidentialite.html">Données personnelles</a></li><li><a href="${SITE.liens.desk}">Espace membres (Le Desk)</a></li></ul></div>
  </div>
</div></section>`;
}

function copier(src, dest) {
  if (fs.statSync(src).isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const f of fs.readdirSync(src)) copier(path.join(src, f), path.join(dest, f));
  } else fs.copyFileSync(src, dest);
}

function lirePage(fichier) {
  const brut = fs.readFileSync(fichier, "utf8");
  const m = brut.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\s*/);
  if (!m) throw new Error(`${fichier} : commentaire JSON manquant en tête de page`);
  let meta;
  try { meta = JSON.parse(m[1]); } catch (e) { throw new Error(`${fichier} : JSON invalide (${e.message})`); }
  return { meta, corps: brut.slice(m[0].length) };
}

function main() {
  fs.rmSync(SORTIE, { recursive: true, force: true });
  fs.mkdirSync(SORTIE, { recursive: true });
  copier(path.join(SRC, "assets"), path.join(SORTIE, "assets"));
  fs.writeFileSync(path.join(SORTIE, "config.js"),
    `// Généré par outils/construire.js depuis src/site.json. Clé publique (publishable) : jamais la clé secrète.\nwindow.AF_CONFIG = ${JSON.stringify({ supabaseUrl: SITE.supabaseUrl, supabaseCle: SITE.supabaseCle, desk: SITE.liens.desk })};\n`);

  const pages = fs.readdirSync(path.join(SRC, "pages")).filter((f) => f.endsWith(".html"))
    .map((f) => ({ nom: f.replace(/\.html$/, ""), ...lirePage(path.join(SRC, "pages", f)) }));
  pages.push({ nom: "plan-du-site", ...(() => { const brut = planDuSite(); const m = brut.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\s*/); return { meta: JSON.parse(m[1]), corps: brut.slice(m[0].length) }; })() });

  const avertissements = [];
  for (const p of pages) {
    const meta = { ...p.meta, nom: p.nom };
    const html = page(meta, p.corps);
    for (const [, lien] of html.matchAll(/href="([^"#?:]+\.html)/g)) {
      if (!pages.some((q) => `${q.nom}.html` === lien)) avertissements.push(`${p.nom}.html → lien vers ${lien} introuvable`);
    }
    for (const [, img] of html.matchAll(/src="(assets\/[^"]+)"/g)) {
      if (!fs.existsSync(path.join(SORTIE, img.split("?")[0]))) avertissements.push(`${p.nom}.html → image ${img} introuvable`);
    }
    fs.writeFileSync(path.join(SORTIE, `${p.nom}.html`), html);
  }

  const publiques = pages.filter((p) => !p.meta.noindex);
  fs.writeFileSync(path.join(SORTIE, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${publiques.map((p) => `  <url><loc>${SITE.url}${p.nom === "index" ? "" : p.nom + ".html"}</loc></url>`).join("\n")}
</urlset>
`);
  // "indexer": false dans site.json : site en ligne mais non référencé (moteurs de recherche écartés)
  fs.writeFileSync(path.join(SORTIE, "robots.txt"), SITE.indexer === false ? "User-agent: *\nDisallow: /\n"
    : `User-agent: *\nDisallow: /admin.html\nSitemap: ${SITE.url}sitemap.xml\n`);
  fs.writeFileSync(path.join(SORTIE, ".nojekyll"), "");

  console.log(`✓ ${pages.length} pages construites dans docs/`);
  for (const a of [...new Set(avertissements)]) console.log(`⚠ ${a}`);
  if (avertissements.length) process.exitCode = 1;
}

main();
