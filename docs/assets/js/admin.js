/* Espace d'administration du site d'Audencia Finance (admin.html).
   Connexion par adresse e-mail et mot de passe (Supabase Auth). Seuls les comptes dont l'adresse
   figure dans « Administrateurs » peuvent écrire : la base le vérifie (règles RLS), pas seulement cette page. */
(function () {
  "use strict";
  const CONFIG = window.AF_CONFIG || {};
  const db = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseCle);
  const $ = (s, r = document) => r.querySelector(s);
  const echapper = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const app = $("#admin");

  // ------------------------------------------------------------------ description des contenus
  const CATEGORIES = ["Vie de l'association", "Analyse de marché", "Corporate finance", "Interview", "Publication"];
  const TABLES = {
    actualites: {
      titre: "Actualités", tri: ["publie_le", false], colonnes: ["titre", "categorie", "publie_le"],
      aide: "Les paragraphes du texte sont séparés par une ligne vide. L'adresse de l'article est construite à partir du titre.",
      champs: [
        ["titre", "Titre", "texte", { requis: true }], ["slug", "Adresse de l'article (sans accents ni espaces)", "slug", { requis: true, source: "titre" }],
        ["categorie", "Catégorie", "choix", { options: CATEGORIES }], ["publie_le", "Date de publication", "dateheure", { defaut: () => new Date().toISOString() }],
        ["chapo", "Chapeau (résumé en une ou deux phrases)", "zone", { lignes: 3 }], ["contenu", "Texte", "zone", { lignes: 16 }],
        ["image_url", "Image", "image"], ["auteur", "Auteur", "texte"], ["publie", "Publié sur le site", "case"],
      ],
    },
    evenements: {
      titre: "Événements", tri: ["debut", true], colonnes: ["titre", "debut", "campus"],
      champs: [
        ["titre", "Titre", "texte", { requis: true }], ["type", "Type", "choix", { options: ["Conférence", "Afterwork", "Atelier", "Compétition", "Visite", "Table ronde", "Autre"] }],
        ["debut", "Début", "dateheure", { requis: true }], ["fin", "Fin (facultatif)", "dateheure"], ["horaire_a_preciser", "Horaire à préciser", "case"],
        ["campus", "Campus", "choix", { options: ["Nantes", "Paris", "Nantes et Paris", "En ligne"] }], ["lieu", "Lieu", "texte"],
        ["description", "Description", "zone", { lignes: 5 }], ["lien_inscription", "Lien d'inscription", "url"], ["image_url", "Image", "image"],
        ["publie", "Publié sur le site", "case"],
      ],
    },
    membres: {
      titre: "Équipe", tri: ["ordre", true], colonnes: ["prenom", "nom", "poste", "pole", "campus"],
      aide: "Pôles reconnus : Bureau, Événements, Démarchage, Communication, Expertise. L'ordre fixe la position (1 en premier). Un poste contenant « Responsable » est affiché en tête de son pôle.",
      champs: [
        ["prenom", "Prénom", "texte", { requis: true }], ["nom", "Nom", "texte", { requis: true }], ["poste", "Poste", "texte", { requis: true }],
        ["pole", "Pôle", "choix", { options: ["Bureau", "Événements", "Démarchage", "Communication", "Expertise"] }],
        ["filiere", "Filière", "choix", { options: ["", "Corporate", "Market"] }], ["campus", "Campus", "choix", { options: ["Nantes", "Paris"], defaut: () => "Nantes" }],
        ["mandat", "Mandat", "texte", { defaut: () => "2026-2027" }], ["ordre", "Ordre", "nombre", { defaut: () => 100 }],
        ["photo_url", "Photo (portrait)", "image"], ["linkedin", "Profil LinkedIn", "url"], ["publie", "Publié sur le site", "case", { defaut: () => true }],
      ],
    },
    mandats: {
      titre: "Photos des mandats", tri: ["libelle", false], colonnes: ["libelle", "campus", "actif"],
      aide: "Une photo de groupe par campus : l'équipe de Nantes et l'équipe de Paris ont chacune leur mandat « en cours », affiché en tête de leur partie sur la page Le bureau. Les mandats précédents (non « en cours ») apparaissent dans la frise « D'année en année » sous la photo : gardez-les publiés pour montrer l'évolution de l'équipe.",
      champs: [
        ["libelle", "Mandat (ex. 2026-2027)", "texte", { requis: true }], ["campus", "Campus", "choix", { options: ["Nantes", "Paris"], requis: true }], ["photo_url", "Photo de groupe", "image"], ["legende", "Légende", "texte"],
        ["actif", "Mandat en cours", "case"], ["publie", "Publié sur le site", "case", { defaut: () => true }],
      ],
    },
    cours: {
      titre: "Cours", tri: ["numero", true], colonnes: ["numero", "titre", "filiere"],
      aide: "Le site public n'affiche que la couverture et le titre. Le contenu des cours reste sur l'espace membres. Sans image, une couverture aux couleurs de l'AF est générée.",
      champs: [
        ["filiere", "Filière", "choix", { options: ["Corporate", "Market", "Outils"] }], ["numero", "Numéro", "nombre", { defaut: () => 1 }],
        ["titre", "Titre du cours", "texte", { requis: true }], ["couverture_url", "Couverture (facultatif)", "image"], ["publie", "Publié sur le site", "case"],
      ],
    },
    assemblees: {
      titre: "Assemblées générales", tri: ["date_ag", false], colonnes: ["titre", "date_ag"],
      champs: [
        ["titre", "Titre", "texte", { requis: true }], ["date_ag", "Date", "date", { requis: true }],
        ["resume", "Résumé (paragraphes séparés par une ligne vide)", "zone", { lignes: 14 }], ["document_url", "Lien vers le compte rendu complet (facultatif)", "url"],
        ["publie", "Publié sur le site", "case"],
      ],
    },
    offres: {
      titre: "Offres", tri: ["created_at", false], colonnes: ["titre", "entreprise", "contrat"], contacts: true,
      aide: "Les offres déposées par les entreprises (page « Déposer une offre ») arrivent en brouillon, avec le contact de l'entreprise. Relisez-les, puis publiez-les.",
      champs: [
        ["titre", "Intitulé", "texte", { requis: true }], ["entreprise", "Entreprise", "texte", { requis: true }],
        ["contrat", "Contrat", "choix", { options: ["Stage", "Alternance", "CDI", "CDD", "VIE", "Job étudiant"] }],
        ["domaine", "Métier", "choix", { options: ["Corporate finance", "Marchés financiers", "Private equity", "Audit et Transaction Services", "Gestion d'actifs", "Autre"] }],
        ["ville", "Ville", "texte"], ["debut", "Début (ex. janvier 2027)", "texte"], ["description", "Description", "zone", { lignes: 5 }],
        ["lien", "Lien pour postuler", "url"], ["expire_le", "Retirer automatiquement après le", "date"], ["publie", "Publié sur le site", "case"],
      ],
    },
    partenaires: {
      titre: "Partenaires", tri: ["ordre", true], colonnes: ["nom", "categorie"],
      champs: [
        ["nom", "Nom", "texte", { requis: true }],
        ["categorie", "Catégorie", "choix", { options: ["Fonds d'investissement", "Banque", "Conseil M&A et restructuration", "Audit et Transaction Services", "Entreprise", "Association", "Institution"] }],
        ["logo_url", "Logo", "image"], ["site", "Site internet", "url"], ["description", "Description courte", "zone", { lignes: 3 }],
        ["ordre", "Ordre", "nombre", { defaut: () => 100 }], ["publie", "Publié sur le site", "case"],
      ],
    },
  };
  const ONGLETS = [...Object.entries(TABLES).map(([k, t]) => [k, t.titre]), ["messages", "Messages"], ["newsletter", "Newsletter"], ["admins", "Administrateurs"]];
  let onglet = location.hash.slice(1) || "actualites";

  // ------------------------------------------------------------------ outils
  const versLocal = (iso) => { if (!iso) return ""; const d = new Date(iso); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
  const lisible = (v, type) => {
    if (v === null || v === undefined || v === "") return "—";
    if (type === "dateheure") return new Date(v).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
    if (type === "date") return new Date(v + "T12:00:00").toLocaleDateString("fr-FR", { dateStyle: "medium" });
    if (type === "case") return v ? "Oui" : "Non";
    return echapper(v);
  };
  const vers = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  function avis(texte, erreur) {
    const a = $("#avis");
    a.textContent = texte; a.className = erreur ? "avis erreur" : "avis";
    clearTimeout(avis.t); avis.t = setTimeout(() => { a.className = "avis cache"; }, 4200);
  }
  const traduire = (e) => {
    const m = e?.message || String(e);
    if (/row-level security|permission denied/i.test(m)) return "Action refusée : ce compte n'est pas administrateur.";
    if (/duplicate key/i.test(m)) return "Cette valeur existe déjà (adresse d'article ou libellé en double).";
    if (/violates check constraint/i.test(m)) return "Une valeur n'est pas acceptée (vérifiez les champs).";
    if (/Invalid login credentials/i.test(m)) return "Adresse ou mot de passe incorrect.";
    if (/Email not confirmed/i.test(m)) return "Confirmez d'abord votre adresse avec le lien reçu par e-mail.";
    return m;
  };

  // ------------------------------------------------------------------ connexion
  function vueConnexion(mode) {
    mode = mode || "connexion";
    const titres = { connexion: "Connexion", inscription: "Créer un compte", oubli: "Mot de passe oublié", nouveau: "Nouveau mot de passe" };
    app.innerHTML = `<div class="admin-connexion">
      <img src="assets/img/logo-af-marine.png" alt="" width="70" height="51">
      <span class="surtitre">Audencia Finance | Administration du site</span>
      <h1>${titres[mode]}</h1><span class="trait"></span>
      <form class="formulaire" id="form-connexion" style="grid-template-columns:1fr;margin-top:32px">
        ${mode !== "nouveau" ? `<label>Adresse e-mail<input name="email" type="email" autocomplete="email" required></label>` : ""}
        ${mode !== "oubli" ? `<label>Mot de passe<input name="mdp" type="password" autocomplete="${mode === "connexion" ? "current-password" : "new-password"}" minlength="8" required></label>` : ""}
        <button class="bouton" type="submit">${mode === "connexion" ? "Se connecter" : mode === "inscription" ? "Créer le compte" : mode === "oubli" ? "Recevoir le lien" : "Enregistrer"}</button>
      </form>
      <p class="admin-liens">
        ${mode !== "connexion" ? `<button type="button" class="lien" data-mode="connexion">Se connecter</button>` : ""}
        ${mode !== "inscription" && mode !== "nouveau" ? `<button type="button" class="lien" data-mode="inscription">Créer un compte</button>` : ""}
        ${mode === "connexion" ? `<button type="button" class="lien" data-mode="oubli">Mot de passe oublié</button>` : ""}
      </p>
      <p class="note">Seules les adresses ajoutées par un administrateur obtiennent les droits d'écriture. <a href="index.html">Retour au site</a></p>
    </div>`;
    app.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => vueConnexion(b.dataset.mode)));
    $("#form-connexion").addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      const bouton = e.target.querySelector("button"); bouton.disabled = true;
      try {
        const retour = location.href.split("#")[0];
        if (mode === "connexion") { const { error } = await db.auth.signInWithPassword({ email: d.email, password: d.mdp }); if (error) throw error; }
        else if (mode === "inscription") {
          const { data, error } = await db.auth.signUp({ email: d.email, password: d.mdp, options: { emailRedirectTo: retour } });
          if (error) throw error;
          if (!data.session) { avis("Compte créé : confirmez votre adresse avec le lien reçu par e-mail, puis connectez-vous."); vueConnexion("connexion"); }
        } else if (mode === "oubli") {
          const { error } = await db.auth.resetPasswordForEmail(d.email, { redirectTo: retour }); if (error) throw error;
          avis("Si un compte existe pour cette adresse, un lien vient d'être envoyé.");
        } else {
          const { error } = await db.auth.updateUser({ password: d.mdp }); if (error) throw error;
          avis("Mot de passe enregistré."); demarrer();
        }
      } catch (err) { avis(traduire(err), true); } finally { bouton.disabled = false; }
    });
  }

  // ------------------------------------------------------------------ interface principale
  async function demarrer() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return vueConnexion();
    const { data: estAdmin } = await db.rpc("est_admin");
    if (!estAdmin) {
      app.innerHTML = `<div class="admin-connexion"><img src="assets/img/logo-af-marine.png" alt="" width="70" height="51">
        <h1>Accès en attente</h1><span class="trait"></span>
        <p style="margin-top:24px">Le compte <strong>${echapper(session.user.email)}</strong> n'a pas encore les droits d'administration. Demandez à un administrateur d'ajouter cette adresse dans l'onglet « Administrateurs », puis rechargez la page.</p>
        <p><button class="bouton secondaire" type="button" id="deconnexion">Se déconnecter</button></p></div>`;
      $("#deconnexion").addEventListener("click", async () => { await db.auth.signOut(); vueConnexion(); });
      return;
    }
    app.innerHTML = `<header class="admin-entete">
        <a class="marque" href="index.html"><img src="assets/img/logo-af-blanc.png" alt="" width="55" height="40"><span class="mot"><span>Audencia</span><span>Finance</span></span></a>
        <span class="admin-titre">Administration du site</span>
        <span class="admin-qui">${echapper(session.user.email)}</span>
        <a class="lien" href="index.html" target="_blank" rel="noopener">Voir le site</a>
        <button class="lien" type="button" id="deconnexion">Se déconnecter</button>
      </header>
      <div class="admin-corps">
        <nav class="admin-menu" aria-label="Contenus">${ONGLETS.map(([k, t]) => `<a href="#${k}" data-onglet="${k}">${t}</a>`).join("")}</nav>
        <section class="admin-zone" id="zone"></section>
      </div>`;
    $("#deconnexion").addEventListener("click", async () => { await db.auth.signOut(); vueConnexion(); });
    window.addEventListener("hashchange", () => { onglet = location.hash.slice(1) || "actualites"; afficher(); });
    afficher();
  }

  function afficher() {
    document.querySelectorAll("[data-onglet]").forEach((a) => a.setAttribute("aria-current", a.dataset.onglet === onglet ? "page" : "false"));
    if (TABLES[onglet]) return vueTable(onglet);
    if (onglet === "messages") return vueMessages();
    if (onglet === "newsletter") return vueNewsletter();
    if (onglet === "admins") return vueAdmins();
    onglet = "actualites"; afficher();
  }

  // ------------------------------------------------------------------ tables de contenu
  async function vueTable(nom) {
    const t = TABLES[nom], zone = $("#zone");
    zone.innerHTML = `<div class="admin-haut"><h1>${t.titre}</h1><button class="bouton" type="button" id="ajouter">Ajouter</button></div>
      ${t.aide ? `<p class="note">${echapper(t.aide)}</p>` : ""}<div id="liste"><p class="chargement">Chargement…</p></div>`;
    $("#ajouter").addEventListener("click", () => formulaire(nom, null));
    const { data, error } = await db.from(nom).select("*").order(t.tri[0], { ascending: t.tri[1] });
    if (error) return ($("#liste").innerHTML = `<p class="vide">${echapper(traduire(error))}</p>`);
    if (!data.length) return ($("#liste").innerHTML = `<p class="vide">Aucun élément pour le moment.</p>`);
    const types = Object.fromEntries(t.champs.map(([c, , ty]) => [c, ty]));
    // Offres déposées par une entreprise : contact visible des seuls administrateurs
    let contacts = {};
    if (t.contacts) {
      const { data: cs } = await db.from("offres_contacts").select("offre_id,nom,email");
      contacts = Object.fromEntries((cs || []).map((c) => [c.offre_id, c]));
    }
    const contact = (r) => contacts[r.id] ? `<td>${echapper(contacts[r.id].nom)}<br><a href="mailto:${echapper(contacts[r.id].email)}">${echapper(contacts[r.id].email)}</a></td>` : "<td>—</td>";
    $("#liste").innerHTML = `<table class="admin-table"><thead><tr>${t.colonnes.map((c) => `<th>${echapper((t.champs.find((x) => x[0] === c) || [c, c])[1])}</th>`).join("")}${t.contacts ? "<th>Déposée par</th>" : ""}<th>Statut</th><th></th></tr></thead>
      <tbody>${data.map((r) => `<tr>${t.colonnes.map((c) => `<td>${lisible(r[c], types[c])}</td>`).join("")}${t.contacts ? contact(r) : ""}
        <td>${"publie" in r ? (r.publie ? '<span class="etat en-ligne">En ligne</span>' : '<span class="etat brouillon">Brouillon</span>') : ""}</td>
        <td class="actions"><button class="lien" data-modifier="${r.id}">Modifier</button>
          ${"publie" in r ? `<button class="lien" data-basculer="${r.id}">${r.publie ? "Dépublier" : "Publier"}</button>` : ""}
          <button class="lien danger" data-supprimer="${r.id}">Supprimer</button></td></tr>`).join("")}</tbody></table>`;
    const parId = (id) => data.find((r) => r.id === id);
    $("#liste").addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.modifier) formulaire(nom, parId(b.dataset.modifier));
      if (b.dataset.basculer) {
        const r = parId(b.dataset.basculer);
        const { error } = await db.from(nom).update({ publie: !r.publie }).eq("id", r.id);
        if (error) return avis(traduire(error), true);
        avis(r.publie ? "Retiré du site." : "Publié sur le site."); vueTable(nom);
      }
      if (b.dataset.supprimer) {
        if (!confirm("Supprimer définitivement cet élément ?")) return;
        const { error } = await db.from(nom).delete().eq("id", b.dataset.supprimer);
        if (error) return avis(traduire(error), true);
        avis("Élément supprimé."); vueTable(nom);
      }
    });
  }

  function champ([cle, libelle, type, o = {}], valeur) {
    const req = o.requis ? " required" : "";
    const v = valeur ?? "";
    const id = `champ-${cle}`;
    switch (type) {
      case "zone": return `<label class="plein">${libelle}<textarea id="${id}" name="${cle}" rows="${o.lignes || 4}"${req}>${echapper(v)}</textarea></label>`;
      case "choix": return `<label>${libelle}<select id="${id}" name="${cle}"${req}>${o.options.map((x) => `<option value="${echapper(x)}"${x === (v ?? "") ? " selected" : ""}>${x ? echapper(x) : "—"}</option>`).join("")}</select></label>`;
      case "case": return `<label class="plein consentement"><input type="checkbox" name="${cle}"${v ? " checked" : ""}> ${libelle}</label>`;
      case "dateheure": return `<label>${libelle}<input id="${id}" type="datetime-local" name="${cle}" value="${versLocal(v)}"${req}></label>`;
      case "date": return `<label>${libelle}<input id="${id}" type="date" name="${cle}" value="${echapper(v)}"${req}></label>`;
      case "nombre": return `<label>${libelle}<input id="${id}" type="number" name="${cle}" value="${echapper(v)}"${req}></label>`;
      case "url": return `<label class="plein">${libelle}<input id="${id}" type="url" name="${cle}" value="${echapper(v)}" placeholder="https://…"${req}></label>`;
      case "image": return `<div class="plein champ-image"><span class="libelle">${libelle}</span>
          <div class="apercu">${v ? `<img src="${echapper(v)}" alt="">` : "<span>Aucune image</span>"}</div>
          <input type="hidden" name="${cle}" value="${echapper(v)}">
          <label class="bouton secondaire petit">Choisir un fichier<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" data-image="${cle}" hidden></label>
          ${v ? `<button type="button" class="lien danger" data-retirer-image="${cle}">Retirer l'image</button>` : ""}
          <span class="note">JPEG, PNG ou WebP, 5 Mo au plus. Les photos sont réduites à 2000 pixels de large.</span></div>`;
      case "slug": return `<label class="plein">${libelle}<input id="${id}" name="${cle}" value="${echapper(v)}" pattern="[a-z0-9]+(-[a-z0-9]+)*"${req}></label>`;
      default: return `<label${cle === "titre" ? ' class="plein"' : ""}>${libelle}<input id="${id}" name="${cle}" value="${echapper(v)}"${req}></label>`;
    }
  }

  // Réduit une image avant l'envoi (2000 px de large au plus, WebP)
  async function reduire(fichier) {
    if (!/^image\/(jpeg|png|webp)$/.test(fichier.type)) return fichier;
    const img = await createImageBitmap(fichier);
    const echelle = Math.min(1, 2000 / img.width);
    if (echelle === 1 && fichier.size < 900000) return fichier;
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * echelle), height: Math.round(img.height * echelle) });
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.82));
    return blob ? new File([blob], fichier.name.replace(/\.\w+$/, ".webp"), { type: "image/webp" }) : fichier;
  }

  function formulaire(nom, ligne) {
    const t = TABLES[nom];
    const valeurs = ligne || Object.fromEntries(t.champs.map(([c, , , o = {}]) => [c, o.defaut ? o.defaut() : null]));
    const zone = $("#zone");
    zone.innerHTML = `<div class="admin-haut"><h1>${ligne ? "Modifier" : "Ajouter"} : ${t.titre.toLowerCase()}</h1><button class="lien" type="button" id="annuler">← Retour à la liste</button></div>
      <form class="formulaire admin-form" id="edition" novalidate>${t.champs.map((c) => champ(c, valeurs[c[0]])).join("")}
        <div class="plein admin-boutons"><button class="bouton" type="submit">Enregistrer</button><button class="bouton secondaire" type="button" id="annuler2">Annuler</button></div>
      </form>`;
    const form = $("#edition");
    const retour = () => vueTable(nom);
    $("#annuler").addEventListener("click", retour); $("#annuler2").addEventListener("click", retour);
    // Adresse d'article proposée à partir du titre tant qu'elle n'a pas été modifiée à la main
    const slug = t.champs.find((c) => c[2] === "slug");
    if (slug && !ligne) {
      const src = form.elements[slug[3].source], dst = form.elements[slug[0]];
      let manuel = false;
      dst.addEventListener("input", () => { manuel = true; });
      src.addEventListener("input", () => { if (!manuel) dst.value = vers(src.value); });
    }
    form.addEventListener("change", async (e) => {
      const fichierInput = e.target.closest("[data-image]"); if (!fichierInput || !fichierInput.files[0]) return;
      const cle = fichierInput.dataset.image, bloc = fichierInput.closest(".champ-image");
      bloc.querySelector(".apercu").innerHTML = "<span>Envoi en cours…</span>";
      try {
        const f = await reduire(fichierInput.files[0]);
        if (f.size > 5 * 1024 * 1024) throw new Error("Fichier trop lourd (5 Mo au plus).");
        const chemin = `${nom}/${Date.now()}-${vers(f.name.replace(/\.\w+$/, "")) || "image"}.${(f.name.split(".").pop() || "webp").toLowerCase()}`;
        const { error } = await db.storage.from("images").upload(chemin, f, { contentType: f.type, upsert: false });
        if (error) throw error;
        const url = db.storage.from("images").getPublicUrl(chemin).data.publicUrl;
        form.elements[cle].value = url;
        bloc.querySelector(".apercu").innerHTML = `<img src="${echapper(url)}" alt="">`;
        avis("Image envoyée. Pensez à enregistrer.");
      } catch (err) { bloc.querySelector(".apercu").innerHTML = "<span>Échec de l'envoi</span>"; avis(traduire(err), true); }
    });
    form.addEventListener("click", (e) => {
      const b = e.target.closest("[data-retirer-image]"); if (!b) return;
      form.elements[b.dataset.retirerImage].value = "";
      b.closest(".champ-image").querySelector(".apercu").innerHTML = "<span>Aucune image</span>";
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const donnees = {};
      for (const [cle, , type] of t.champs) {
        const el = form.elements[cle];
        if (type === "case") donnees[cle] = el.checked;
        else if (type === "dateheure") donnees[cle] = el.value ? new Date(el.value).toISOString() : null;
        else if (type === "nombre") donnees[cle] = el.value === "" ? null : Number(el.value);
        else donnees[cle] = el.value.trim() === "" ? null : el.value.trim();
      }
      if (nom === "actualites") donnees.updated_at = new Date().toISOString();
      const bouton = form.querySelector('[type="submit"]'); bouton.disabled = true;
      const req = ligne ? db.from(nom).update(donnees).eq("id", ligne.id) : db.from(nom).insert(donnees);
      const { error } = await req;
      bouton.disabled = false;
      if (error) return avis(traduire(error), true);
      // Un seul mandat « en cours » à la fois
      if (nom === "mandats" && donnees.actif) {
        await db.from("mandats").update({ actif: false }).eq("campus", donnees.campus).neq("libelle", donnees.libelle);
      }
      avis("Enregistré."); retour();
    });
  }

  // ------------------------------------------------------------------ messages
  async function vueMessages() {
    const zone = $("#zone");
    zone.innerHTML = `<div class="admin-haut"><h1>Messages reçus</h1></div><div id="liste"><p class="chargement">Chargement…</p></div>`;
    const { data, error } = await db.from("messages").select("*").order("created_at", { ascending: false });
    if (error) return ($("#liste").innerHTML = `<p class="vide">${echapper(traduire(error))}</p>`);
    if (!data.length) return ($("#liste").innerHTML = `<p class="vide">Aucun message pour le moment.</p>`);
    $("#liste").innerHTML = data.map((m) => `<article class="admin-message${m.traite ? " traite" : ""}">
      <header><span class="etat ${m.traite ? "en-ligne" : "brouillon"}">${m.traite ? "Traité" : "À traiter"}</span>
        <strong>${echapper(m.objet)}</strong> · ${echapper(m.nom)} · <a href="mailto:${echapper(m.email)}">${echapper(m.email)}</a>
        ${m.organisation ? ` · ${echapper(m.organisation)}` : ""}${m.campus ? ` · ${echapper(m.campus)}` : ""}
        <span class="date">${lisible(m.created_at, "dateheure")}</span></header>
      <p>${echapper(m.message).replace(/\n/g, "<br>")}</p>
      <div class="actions"><button class="lien" data-traiter="${m.id}" data-valeur="${!m.traite}">${m.traite ? "Marquer à traiter" : "Marquer traité"}</button>
        <button class="lien danger" data-supprimer="${m.id}">Supprimer</button></div></article>`).join("");
    $("#liste").addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      let r;
      if (b.dataset.traiter) r = await db.from("messages").update({ traite: b.dataset.valeur === "true" }).eq("id", b.dataset.traiter);
      if (b.dataset.supprimer) { if (!confirm("Supprimer ce message ?")) return; r = await db.from("messages").delete().eq("id", b.dataset.supprimer); }
      if (r?.error) return avis(traduire(r.error), true);
      vueMessages();
    });
  }

  // ------------------------------------------------------------------ newsletter
  async function vueNewsletter() {
    const zone = $("#zone");
    zone.innerHTML = `<div class="admin-haut"><h1>Newsletter</h1><button class="bouton" type="button" id="exporter">Exporter (CSV)</button></div><div id="liste"><p class="chargement">Chargement…</p></div>`;
    const { data, error } = await db.from("newsletter").select("*").order("created_at", { ascending: false });
    if (error) return ($("#liste").innerHTML = `<p class="vide">${echapper(traduire(error))}</p>`);
    $("#exporter").addEventListener("click", () => {
      const csv = ["email;prenom;inscription", ...data.map((r) => [r.email, r.prenom || "", r.created_at.slice(0, 10)].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(";"))].join("\n");
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })), download: `newsletter-af-${new Date().toISOString().slice(0, 10)}.csv` });
      a.click(); URL.revokeObjectURL(a.href);
    });
    if (!data.length) return ($("#liste").innerHTML = `<p class="vide">Aucune inscription pour le moment.</p>`);
    $("#liste").innerHTML = `<p class="note">${data.length} inscription${data.length > 1 ? "s" : ""}.</p>
      <table class="admin-table"><thead><tr><th>Adresse</th><th>Prénom</th><th>Inscription</th><th></th></tr></thead><tbody>
      ${data.map((r) => `<tr><td>${echapper(r.email)}</td><td>${echapper(r.prenom || "—")}</td><td>${lisible(r.created_at, "dateheure")}</td>
        <td class="actions"><button class="lien danger" data-supprimer="${echapper(r.email)}">Désinscrire</button></td></tr>`).join("")}</tbody></table>`;
    $("#liste").addEventListener("click", async (e) => {
      const b = e.target.closest("[data-supprimer]"); if (!b) return;
      if (!confirm(`Désinscrire ${b.dataset.supprimer} ?`)) return;
      const { error: err } = await db.from("newsletter").delete().eq("email", b.dataset.supprimer);
      if (err) return avis(traduire(err), true);
      vueNewsletter();
    });
  }

  // ------------------------------------------------------------------ administrateurs
  async function vueAdmins() {
    const zone = $("#zone");
    zone.innerHTML = `<div class="admin-haut"><h1>Administrateurs</h1></div>
      <p class="note">Ajoutez l'adresse d'une personne : si elle a déjà un compte, elle devient administratrice tout de suite ; sinon, dès qu'elle crée son compte depuis cette page.</p>
      <form class="formulaire" id="inviter" style="grid-template-columns:1fr auto;align-items:end;margin:24px 0 40px">
        <label>Adresse e-mail<input name="email" type="email" required></label><button class="bouton" type="submit">Ajouter</button></form>
      <div id="liste"><p class="chargement">Chargement…</p></div>`;
    $("#inviter").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = e.target.email.value.trim().toLowerCase(); if (!email) return;
      const { error } = await db.from("invitations_admin").insert({ email });
      if (error) return avis(traduire(error), true);
      avis("Adresse ajoutée."); vueAdmins();
    });
    const [{ data: inv }, { data: adm }] = await Promise.all([
      db.from("invitations_admin").select("*").order("created_at"), db.from("admins").select("*"),
    ]);
    const actifs = new Set((adm || []).map((a) => a.email));
    $("#liste").innerHTML = `<table class="admin-table"><thead><tr><th>Adresse</th><th>Statut</th><th></th></tr></thead><tbody>
      ${(inv || []).map((i) => `<tr><td>${echapper(i.email)}</td><td>${actifs.has(i.email) ? '<span class="etat en-ligne">Compte actif</span>' : '<span class="etat brouillon">Compte à créer</span>'}</td>
        <td class="actions"><button class="lien danger" data-retirer="${echapper(i.email)}">Retirer</button></td></tr>`).join("")}</tbody></table>
      <p class="note">Retirer une adresse retire aussi les droits du compte correspondant. Ne retirez pas votre propre adresse si vous êtes le seul administrateur.</p>`;
    $("#liste").addEventListener("click", async (e) => {
      const b = e.target.closest("[data-retirer]"); if (!b) return;
      if (!confirm(`Retirer ${b.dataset.retirer} ?`)) return;
      const { error } = await db.from("invitations_admin").delete().eq("email", b.dataset.retirer);
      if (error) return avis(traduire(error), true);
      vueAdmins();
    });
  }

  db.auth.onAuthStateChange((evenement) => { if (evenement === "PASSWORD_RECOVERY") vueConnexion("nouveau"); });
  demarrer();
})();
