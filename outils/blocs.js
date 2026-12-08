// Blocs des pages intérieures. Dans une page, un bloc s'écrit :
//   <!--bloc:nom
//   { ...données JSON... }
//   -->
// et le générateur le remplace par son HTML. Les textes peuvent contenir du HTML simple (<em>, <br>, <a>).
// Chaque bloc correspond à un composant de la charte : un seul endroit à modifier pour toutes les pages.

const echapper = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const paras = (t) => (Array.isArray(t) ? t : t ? [t] : []).map((p) => `<p>${p}</p>`).join("");
const ext = (href) => (/^https?:/.test(href) ? ' rel="noopener" target="_blank"' : "");
const lien = (l, classe = "lien-fleche") => (l ? `<a class="${classe}" href="${l[1]}"${ext(l[1])}>${l[0]}</a>` : "");
const liens = (ls, classe) => (ls || []).map((l) => lien(l, classe)).join("");
const image = (src, pos) => `<img src="${src}" alt="" loading="lazy"${pos ? ` style="object-position:${pos}"` : ""}>`;
const tete = (d, classe = "") => (d.titre || d.surtitre
  ? `<div class="tete-bloc reveler ${classe}">${d.surtitre ? `<span class="surtitre">${d.surtitre}</span>` : ""}${d.titre ? `<h2 class="titre-section">${d.titre}</h2><span class="trait"></span>` : ""}${d.chapeau ? `<p class="chapeau">${d.chapeau}</p>` : ""}</div>`
  : "");
const point = (d) => (d.point ? ` data-point="${echapper(d.point)}"` : "");
const ancre = (d) => (d.id ? ` id="${d.id}"` : "");

const FLECHE = '<svg viewBox="0 0 20 10" aria-hidden="true"><path d="M0 5h18.5M14 .8 18.5 5 14 9.2" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';

const BLOCS = {
  // Convictions présentées une à une : image avec un aplat décalé, nom, texte, flèches.
  valeurs(d) {
    const n = d.items.length;
    return `<section class="section valeurs"${ancre(d)}${point(d)} data-valeurs>
  <div class="conteneur">
    ${tete(d)}
    <div class="valeurs-scene">
      <div class="valeurs-visuel">${d.items.map((v, i) => `<img src="${v.image}" alt="" loading="lazy" data-i="${i}"${i ? "" : ' class="actif"'}${v.position ? ` style="object-position:${v.position}"` : ""}>`).join("")}</div>
      <div class="valeurs-texte">
        <ol class="valeurs-liste">${d.items.map((v, i) => `<li class="valeur${i ? "" : " actif"}" data-i="${i}"><h3>${v.nom}</h3>${paras(v.texte)}</li>`).join("")}</ol>
        <div class="valeurs-nav" hidden>
          <button class="valeurs-prec" type="button" aria-label="Conviction précédente">${FLECHE}</button>
          <span class="valeurs-compteur" aria-live="polite"><b>01</b> / ${String(n).padStart(2, "0")}</span>
          <button class="valeurs-suiv" type="button" aria-label="Conviction suivante">${FLECHE}</button>
        </div>
      </div>
    </div>
  </div>
</section>`;
  },

  // Image et texte côte à côte ; « decale » ajoute l'aplat sombre derrière l'image.
  duo(d) {
    return `<section class="section${d.fond ? ` fond-${d.fond}` : ""}${d.fond === "nuit" ? " sur-sombre" : ""}"${ancre(d)}${point(d)}>
  <div class="conteneur duo${d.inverse ? " inverse" : ""}${d.decale === false ? "" : " decale"}">
    <div class="media reveler">${image(d.image, d.position)}</div>
    <div class="reveler">
      ${d.surtitre ? `<span class="surtitre">${d.surtitre}</span>` : ""}
      <h2>${d.titre}</h2>
      <div class="corps">${paras(d.texte)}</div>
      ${d.liste ? `<ul class="liste-traits">${d.liste.map((l) => `<li>${l}</li>`).join("")}</ul>` : ""}
      ${(() => { const ls = d.liens || (d.lien ? [d.lien] : []); return ls.length > 1 ? `<div class="duo-liens">${liens(ls)}</div>` : liens(ls); })()}
    </div>
  </div>
</section>`;
  },

  // Carte blanche posée sur une bande sombre, avec une étiquette qui chevauche l'image.
  encart(d) {
    return `<section class="section encart-section"${ancre(d)}${point(d)}>
  <div class="conteneur">
    <div class="encart-cadre reveler">
      <div class="encart">
        <div class="encart-image">${image(d.image, d.position)}</div>
        ${d.etiquette ? `<p class="encart-etiquette">${d.etiquette}</p>` : ""}
        <div class="encart-texte">
          ${d.surtitre ? `<span class="surtitre">${d.surtitre}</span>` : ""}
          <h2>${d.titre}</h2>
          ${paras(d.texte)}
          ${d.lien ? lien(d.lien, "bouton") : ""}
        </div>
      </div>
    </div>
  </div>
</section>`;
  },

  // Bandeau de citation : guillemet, phrase centrée, signature d'une instance de l'AF.
  citation(d) {
    return `<section class="section citation-bandeau${d.fond === "blanc" ? "" : " fond-ivoire"}"${point(d)}>
  <div class="conteneur reveler">
    <figure>
      <blockquote><p>${d.texte}</p></blockquote>
      <figcaption><strong>${d.signature}</strong>${d.role ? `<span>${d.role}</span>` : ""}</figcaption>
    </figure>
  </div>
</section>`;
  },

  // Ambitions : ce que l'association veut construire. Fond nuit, colonnes numérotées.
  ambitions(d) {
    return `<section class="section ambitions fond-nuit sur-sombre"${ancre(d)}${point(d)}>
  <div class="conteneur">
    <div class="ambitions-tete reveler">
      <div>${d.surtitre ? `<span class="surtitre">${d.surtitre}</span>` : ""}<h2 class="titre-section">${d.titre}</h2><span class="trait"></span></div>
      ${d.chapeau ? `<p>${d.chapeau}</p>` : ""}
    </div>
    <ol class="ambitions-liste" style="--n:${d.items.length}">${d.items.map((a) => `<li class="reveler"><h3>${a.titre}</h3>${paras(a.texte)}</li>`).join("")}</ol>
    ${d.lien ? `<div class="ambitions-pied reveler">${lien(d.lien)}</div>` : ""}
  </div>
</section>`;
  },

  // Photo pleine largeur avec une carte blanche qui porte une phrase et un bouton.
  photoCarte(d) {
    return `<section class="photo-carte"${ancre(d)}${point(d)}>
  <div class="photo-carte-image">${image(d.image, d.position)}</div>
  <div class="conteneur">
    <div class="photo-carte-carte reveler">
      ${d.surtitre ? `<span class="surtitre">${d.surtitre}</span>` : ""}
      <p>${d.texte}</p>
      ${d.lien ? lien(d.lien, "bouton") : ""}
    </div>
  </div>
</section>`;
  },

  // Bloc d'en-tête sombre puis cartes à filet, photo en tête (équipes, pôles, filières).
  equipes(d) {
    return `<section class="section equipes"${ancre(d)}${point(d)}>
  <div class="conteneur">
    <div class="equipes-tete reveler">
      ${d.surtitre ? `<span class="surtitre">${d.surtitre}</span>` : ""}
      <h2>${d.titre}</h2>
      ${paras(d.texte)}
    </div>
    <div class="equipes-cartes" style="--n:${d.items.length}">${d.items.map((e) => {
      const balise = e.lien ? "a" : "div";
      return `<${balise} class="equipe reveler"${e.lien ? ` href="${e.lien}"` : ""}>
        ${e.image ? `<div class="equipe-image">${image(e.image, e.position)}</div>` : ""}
        <div class="equipe-texte">${e.surtitre ? `<span class="surtitre">${e.surtitre}</span>` : ""}<h3>${e.titre}</h3>${paras(e.texte)}${e.lien ? '<span class="equipe-fleche" aria-hidden="true"></span>' : ""}</div>
      </${balise}>`;
    }).join("")}</div>
  </div>
</section>`;
  },

  // Carte claire et cartouche sombre qui la chevauche (gouvernance, engagement).
  gouvernance(d) {
    return `<section class="section gouvernance"${ancre(d)}${point(d)}>
  <div class="conteneur">
    <div class="gouvernance-cadre reveler">
      <div class="gouvernance-carte">
        ${d.surtitre ? `<span class="surtitre">${d.surtitre}</span>` : ""}
        <h2>${d.titre}</h2>
        ${paras(d.texte)}
        ${d.lien ? lien(d.lien, "bouton") : ""}
      </div>
      <figure class="gouvernance-cartouche">
        <blockquote><p>${d.citation}</p></blockquote>
        ${d.signature ? `<figcaption>${d.signature}</figcaption>` : ""}
      </figure>
    </div>
  </div>
  ${d.image ? `<div class="gouvernance-image reveler">${image(d.image, d.position)}</div>` : ""}
</section>`;
  },

  // Chiffres reliés par un filet, en bande (quand ils ne sont pas dans l'introduction).
  chiffres(d) {
    return `<section class="section bande-chiffres${d.fond ? ` fond-${d.fond}` : ""}"${point(d)}>
  <div class="conteneur">
    ${tete(d)}
    <ul class="chiffres-ligne" style="--n:${d.items.length}">${d.items.map(([n, l]) => `<li class="reveler"><span class="nombre">${n}</span><span class="legende">${l}</span></li>`).join("")}</ul>
  </div>
</section>`;
  },

  // Étapes ou engagements numérotés, en colonnes séparées par des filets.
  etapes(d) {
    return `<section class="section${d.fond ? ` fond-${d.fond}` : ""}"${ancre(d)}${point(d)}>
  <div class="conteneur">
    ${tete(d)}
    <ol class="liste-numerotee" style="--n:${d.items.length};margin-top:56px">${d.items.map((e) => `<li class="reveler"><h3>${e.titre}</h3>${paras(e.texte)}${e.lien ? lien(e.lien) : ""}</li>`).join("")}</ol>
  </div>
</section>`;
  },

  // Trois portes d'entrée selon le visiteur (entreprise, recruteur, étudiant).
  portes(d) {
    return `<section class="section portes fond-marine sur-sombre"${point(d)}>
  <div class="conteneur">
    ${d.titre ? `<h2 class="reveler">${d.titre}</h2>` : ""}
    <ul class="portes-liste" style="--n:${d.items.length}">${d.items.map((p) => `<li class="reveler"><span class="surtitre">${p.surtitre}</span><h3>${p.titre}</h3>${lien(p.lien)}</li>`).join("")}</ul>
  </div>
</section>`;
  },

  // Appel final : phrase et bouton sur fond marine.
  appel(d) {
    return `<section class="section appel fond-marine sur-sombre"${point(d)}>
  <div class="conteneur reveler">
    <h2>${d.titre}</h2>
    ${d.texte ? `<p>${d.texte}</p>` : ""}
    <div class="appel-actions">${(d.liens || [d.lien]).map((l, i) => `<a class="bouton${i ? "" : " plein"}" href="${l[1]}"${ext(l[1])}>${l[0]}</a>`).join("")}</div>
  </div>
</section>`;
  },
};

// Introduction des pages intérieures : phrase d'intention, texte, liens, et jusqu'à trois chiffres reliés.
function intro(h) {
  const i = h.intro || (h.chapeau ? { enonce: h.chapeau } : null);
  if (!i) return "";
  const chiffres = i.chiffres && i.chiffres.length;
  return `<section class="intro${chiffres ? " avec-chiffres" : ""}">
  <div class="conteneur">
    <div class="intro-texte reveler">
      <p class="intro-enonce">${i.enonce}</p>
      ${i.texte ? `<div class="intro-corps">${paras(i.texte)}</div>` : ""}
      ${i.liens ? `<div class="intro-liens">${liens(i.liens)}</div>` : ""}
      ${h.actions || ""}
      ${i.suite ? `<a class="intro-suite" href="${i.suite[1]}">${i.suite[0]}</a>` : ""}
    </div>
    ${chiffres ? `<ul class="chiffres-relies intro-chiffres reveler">${i.chiffres.map(([n, l]) => `<li><span class="nombre">${n}</span><span class="legende">${l}</span></li>`).join("")}</ul>` : ""}
  </div>
</section>`;
}

function blocs(html, fichier) {
  return html.replace(/<!--bloc:([a-zA-Z]+)\s*([\s\S]*?)-->/g, (_, nom, json) => {
    if (!BLOCS[nom]) throw new Error(`${fichier} : bloc inconnu « ${nom} »`);
    let d;
    try { d = JSON.parse(json); } catch (e) { throw new Error(`${fichier} : bloc ${nom}, JSON invalide (${e.message})`); }
    return BLOCS[nom](d);
  });
}

module.exports = { blocs, intro, FLECHE };
