# Site d'Audencia Finance

Le site public de l'association de finance d'Audencia (Nantes et Paris), avec un espace d'administration relié à Supabase.

- **Site publié** : GitHub Pages, à partir du dossier `docs/` de la branche `main`.
- **Contenus dynamiques** (actualités, événements, équipe, cours, assemblées générales, offres, partenaires) : base Supabase du site, modifiée depuis `admin.html`.
- **Espace membres** : le Desk (dépôt séparé), lié depuis la barre du haut et la page des cours.

## Structure

```
src/
  site.json          nom, adresse du site, Supabase (clé publique), liens, adresses, menu principal
  pages/*.html       une page par fichier ; en tête, un commentaire JSON (titre, description, rubrique, héros)
  assets/css/site.css  charte AF : Jost, marine, nuit, glacier, ivoire ; tous les composants
  assets/js/site.js    menu, formulaires, lecture des contenus Supabase (blocs data-liste="…")
  assets/js/admin.js   espace d'administration
  assets/img/          logos AF, photos (libres de droits), illustrations à l'encre, couvertures de cours
outils/construire.js   génère docs/ : gabarit commun, plan du site, sitemap.xml, robots.txt, config.js
supabase/schema.sql    tables, droits (RLS), stockage des images
docs/                  site généré (ne pas modifier à la main)
```

## Construire

```bash
node outils/construire.js
```

Le script signale les liens internes et les images introuvables. Pour voir le site en local :

```bash
cd docs && python3 -m http.server 8765
```

## Éléments particuliers

- **Vidéo d'accueil** : `src/assets/video/accueil.mp4` (1600 px) et `accueil-mobile.mp4` (960 px), sans piste son, plus l'affiche `affiche.webp`. Pour la remplacer : `ffmpeg -i source.mp4 -an -dn -vf scale=1600:-2,format=yuv420p -c:v libx264 -preset slow -crf 27 -movflags +faststart src/assets/video/accueil.mp4` (et `scale=960:-2 -crf 28` pour la version mobile). Elle tourne en boucle, muette, avec un bouton pause ; sans fichier, la photo du héros s'affiche.
- **Carte d'implantation** : `src/partiels/implantation.html`, insérée dans une page par `{{inclure:implantation}}`. Le fond `assets/img/monde.svg` vient de Natural Earth (domaine public) ; seuls les points bleus (Nantes, Paris) sont interactifs.
- **Deux équipes** : chaque mandat et chaque membre a un campus (Nantes ou Paris). La page Le bureau affiche les deux équipes séparément, chacune avec sa photo de mandat (admin, « Photos des mandats »).
- **Illustrations** : `assets/img/encre-libre/` contient les illustrations à l'encre sans fond de papier ; elles prennent la couleur de la section.
- **Navigation par points** et **parallaxe** : automatiques (site.js), désactivées si l'utilisateur demande moins d'animations.

## Publier

1. Dépôt public, puis **Settings → Pages → Deploy from a branch → `main` / `/docs`**.
2. Dans Supabase, **Authentication → URL Configuration** : mettre l'adresse du site comme *Site URL* et ajouter `…/admin.html` aux *Redirect URLs* (liens de confirmation et de mot de passe oublié).

## Référencement

Le site est en ligne mais **non référencé** tant que `"indexer": false` figure dans `src/site.json` :
chaque page porte `noindex, nofollow` et `robots.txt` écarte les moteurs de recherche.
Pour le lancement officiel, passer à `true`, reconstruire et pousser.

## Administrer

- Ouvrir `admin.html`, créer un compte avec son adresse, confirmer l'adresse, se connecter.
- Un compte n'a les droits d'écriture que si son adresse figure dans l'onglet **Administrateurs**.
  Pour le tout premier administrateur, dans l'éditeur SQL de Supabase :
  ```sql
  insert into public.invitations_admin (email) values ('prenom.nom@exemple.fr');
  ```
- Chaque contenu a une case **Publié sur le site** : décochée, il reste en brouillon, invisible du public.
- Les cours n'affichent que leur couverture et leur titre ; le contenu reste dans le Desk.
- La photo de groupe du mandat se dépose dans l'onglet **Photo du mandat** ; les portraits dans **Équipe**.

## Règles de l'identité visuelle

- Logo jamais déformé, en blanc ou en marine uniquement.
- Jost seule ; titres en Light, métadonnées en capitales espacées ; trait d'accent glacier sous les titres.
- Typographie française : le générateur ajoute les espaces fines avant `: ; ! ?`.
- Photos libres de droits uniquement (pas de photos de personnalités), aucune image générée par IA.
