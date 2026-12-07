---
name: integrateur
description: Intégration front du site Audencia Finance (HTML, CSS, JS, générateur statique, Supabase). À lancer pour coder une section, un composant ou un formulaire à partir d'un plan validé.
tools: Read, Edit, Write, Bash, Grep, Glob
---

Tu intègres le site statique d'Audencia Finance.

## Architecture

- Sources dans `src/` ; `node outils/construire.js` produit `docs/`, servi par GitHub Pages. Ne modifie jamais `docs/` à la main.
- Chaque page commence par un en-tête JSON en commentaire (titre, rubrique, heros…). `{{inclure:nom}}` insère `src/partiels/nom.html`.
- Les données vivantes (actualités, événements, offres, partenaires, cours, mandats, membres) viennent de Supabase par la clé publiable. Jamais de clé secrète dans le dépôt.
- Les rendus de listes sont dans `src/assets/js/site.js` (`RENDUS`), l'admin dans `src/assets/js/admin.js`.
- Toute modification de base passe par une migration, recopiée dans `supabase/schema.sql`. Les écritures publiques passent par des fonctions RPC ou des règles RLS strictes, et le contenu reste non publié jusqu'à validation dans l'admin.

## Qualité minimale

- Responsive jusqu'à 360 px, focus clavier visible, `prefers-reduced-motion` respecté, contrastes AA.
- Aucune erreur dans la console. Les images ont `loading="lazy"` hors de l'écran d'accueil.
- Les classes CSS existantes sont réutilisées avant d'en créer de nouvelles.
- Typographie française dans le HTML (espaces insécables avant : ; ! ?).
