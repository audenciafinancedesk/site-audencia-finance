-- Base de données du site d'Audencia Finance (projet Supabase du site, distinct du Desk).
--
-- Contenu publié par l'espace d'administration (admin.html) :
--   actualites, evenements, membres (le bureau), offres, partenaires.
-- Formulaires publics : messages (contact, partenariat, adhésion), newsletter.
-- Droits :
--   - tout le monde lit ce qui est publié ;
--   - seuls les administrateurs écrivent, lisent les messages et la newsletter ;
--   - un administrateur est un compte dont l'adresse figure dans invitations_admin
--     (ajout : insert into invitations_admin(email) values ('prenom.nom@exemple.fr');
--     la personne crée ensuite son compte depuis admin.html, ou est promue si elle en a déjà un).

-- ------------------------------------------------------------------ Administrateurs
create table if not exists public.invitations_admin (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

create or replace function public.est_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- Un compte créé avec une adresse invitée devient administrateur
create or replace function public.promouvoir_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from invitations_admin where email = lower(new.email)) then
    insert into admins (user_id, email) values (new.id, lower(new.email))
    on conflict (user_id) do nothing;
  end if;
  return new;
end $$;

drop trigger if exists compte_cree_promotion on auth.users;
create trigger compte_cree_promotion after insert on auth.users
  for each row execute function public.promouvoir_admin();

-- Une invitation ajoutée après coup promeut un compte qui existe déjà
create or replace function public.invitation_ajoutee() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  insert into public.admins (user_id, email)
  select u.id, lower(u.email) from auth.users u where lower(u.email) = new.email
  on conflict (user_id) do nothing;
  return new;
end $$;

drop trigger if exists invitation_promotion on public.invitations_admin;
create trigger invitation_promotion after insert on public.invitations_admin
  for each row execute function public.invitation_ajoutee();

-- ------------------------------------------------------------------ Contenu
create table if not exists public.actualites (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titre       text not null check (length(titre) between 3 and 200),
  chapo       text,
  contenu     text,                         -- paragraphes séparés par une ligne vide
  categorie   text not null default 'Vie de l''association'
              check (categorie in ('Vie de l''association','Analyse de marché','Corporate finance','Interview','Publication')),
  image_url   text,
  auteur      text,
  publie      boolean not null default false,
  publie_le   timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.evenements (
  id               uuid primary key default gen_random_uuid(),
  titre            text not null check (length(titre) between 3 and 200),
  description      text,
  debut            timestamptz not null,
  lieu             text,
  campus           text not null default 'Nantes' check (campus in ('Nantes','Paris','Nantes et Paris','En ligne')),
  type             text not null default 'Conférence'
                   check (type in ('Conférence','Afterwork','Atelier','Compétition','Visite','Table ronde','Autre')),
  lien_inscription text,
  image_url        text,
  publie           boolean not null default false,
  created_at       timestamptz not null default now()
);

create table if not exists public.membres (
  id         uuid primary key default gen_random_uuid(),
  prenom     text not null,
  nom        text not null,
  poste      text not null,
  pole       text,                          -- Bureau, Corporate finance, Marchés financiers…
  campus     text check (campus in ('Nantes','Paris')),
  mandat     text,                          -- ex. 2026-2027
  photo_url  text,
  linkedin   text,
  ordre      int not null default 100,
  publie     boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.offres (
  id           uuid primary key default gen_random_uuid(),
  titre        text not null,
  entreprise   text not null,
  contrat      text not null default 'Stage'
               check (contrat in ('Stage','Alternance','CDI','CDD','VIE','Job étudiant')),
  domaine      text not null default 'Corporate finance'
               check (domaine in ('Corporate finance','Marchés financiers','Private equity','Audit et Transaction Services','Gestion d''actifs','Autre')),
  ville        text,
  debut        text,                        -- ex. « Janvier 2027 »
  description  text,
  lien         text,
  expire_le    date,
  publie       boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists public.partenaires (
  id          uuid primary key default gen_random_uuid(),
  nom         text not null,
  categorie   text not null default 'Entreprise'
              check (categorie in ('Fonds d''investissement','Banque','Conseil M&A et restructuration','Audit et Transaction Services','Entreprise','Association','Institution')),
  logo_url    text,
  site        text,
  description text,
  ordre       int not null default 100,
  publie      boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------------ Formulaires
create table if not exists public.messages (
  id           uuid primary key default gen_random_uuid(),
  objet        text not null check (objet in ('Partenariat','Adhésion','Presse','Question','Autre')),
  nom          text not null check (length(nom) between 2 and 120),
  email        text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  organisation text check (length(organisation) <= 160),
  campus       text check (campus in ('Nantes','Paris')),
  message      text not null check (length(message) between 10 and 5000),
  traite       boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists public.newsletter (
  email      text primary key check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  prenom     text check (length(prenom) <= 80),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ Sécurité
alter table public.invitations_admin enable row level security;
alter table public.admins            enable row level security;
alter table public.actualites        enable row level security;
alter table public.evenements        enable row level security;
alter table public.membres           enable row level security;
alter table public.offres            enable row level security;
alter table public.partenaires       enable row level security;
alter table public.messages          enable row level security;
alter table public.newsletter        enable row level security;

drop policy if exists admin_tout on public.invitations_admin;
create policy admin_tout on public.invitations_admin for all to authenticated
  using (est_admin()) with check (est_admin());

drop policy if exists admin_lit on public.admins;
create policy admin_lit on public.admins for select to authenticated using (est_admin() or user_id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['actualites','evenements','membres','offres','partenaires'] loop
    execute format('drop policy if exists public_lit on public.%I', t);
    execute format('create policy public_lit on public.%I for select to anon, authenticated using (publie or est_admin())', t);
    execute format('drop policy if exists admin_ecrit on public.%I', t);
    execute format('create policy admin_ecrit on public.%I for all to authenticated using (est_admin()) with check (est_admin())', t);
  end loop;
end $$;

drop policy if exists public_envoie on public.messages;
create policy public_envoie on public.messages for insert to anon, authenticated with check (traite = false);
drop policy if exists admin_gere on public.messages;
create policy admin_gere on public.messages for all to authenticated using (est_admin()) with check (est_admin());

drop policy if exists public_inscrit on public.newsletter;
create policy public_inscrit on public.newsletter for insert to anon, authenticated with check (true);
drop policy if exists admin_gere on public.newsletter;
create policy admin_gere on public.newsletter for all to authenticated using (est_admin()) with check (est_admin());

-- Les formulaires publics écrivent sans pouvoir relire
revoke select on public.messages, public.newsletter from anon;

create index if not exists actualites_publie on public.actualites (publie, publie_le desc);
create index if not exists evenements_debut  on public.evenements (publie, debut);
create index if not exists offres_publie     on public.offres (publie, created_at desc);
create index if not exists membres_ordre     on public.membres (publie, ordre);

-- Une inscription déjà faite à la newsletter ne renvoie pas d'erreur au visiteur
create or replace function public.inscrire_newsletter(p_email text, p_prenom text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into newsletter (email, prenom) values (lower(trim(p_email)), nullif(trim(p_prenom), ''))
  on conflict (email) do nothing;
end $$;
grant execute on function public.inscrire_newsletter(text, text) to anon, authenticated;

-- ------------------------------------------------------------------ Images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif','image/svg+xml'])
on conflict (id) do nothing;

drop policy if exists images_admin_ajoute on storage.objects;
create policy images_admin_ajoute on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and public.est_admin());
drop policy if exists images_admin_modifie on storage.objects;
create policy images_admin_modifie on storage.objects for update to authenticated
  using (bucket_id = 'images' and public.est_admin());
drop policy if exists images_admin_retire on storage.objects;
create policy images_admin_retire on storage.objects for delete to authenticated
  using (bucket_id = 'images' and public.est_admin());

-- ------------------------------------------------------------------ Ajouts : mandats, cours, assemblées
-- Révocation des fonctions de déclencheur (elles ne s'appellent pas directement)
revoke execute on function public.promouvoir_admin() from public, anon, authenticated;
revoke execute on function public.invitation_ajoutee() from public, anon, authenticated;

alter table public.membres add column if not exists filiere text check (filiere in ('Corporate','Market'));

create table if not exists public.mandats (
  id          uuid primary key default gen_random_uuid(),
  libelle     text not null unique,            -- ex. 2026-2027
  photo_url   text,                            -- photo de groupe du mandat
  legende     text,
  actif       boolean not null default false,
  publie      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Cours : le site public montre seulement la couverture et le titre ; le contenu reste dans le Desk.
create table if not exists public.cours (
  id             uuid primary key default gen_random_uuid(),
  filiere        text not null check (filiere in ('Corporate','Market','Outils')),
  numero         int  not null default 1 check (numero between 0 and 99),
  titre          text not null check (length(trim(titre)) > 0),
  couverture_url text,
  publie         boolean not null default false,
  created_at     timestamptz not null default now()
);

-- Résumés des assemblées générales (publics une fois publiés)
create table if not exists public.assemblees (
  id           uuid primary key default gen_random_uuid(),
  titre        text not null,
  date_ag      date not null,
  resume       text,
  document_url text,
  publie       boolean not null default false,
  created_at   timestamptz not null default now()
);

alter table public.mandats    enable row level security;
alter table public.cours      enable row level security;
alter table public.assemblees enable row level security;

do $$
declare t text;
begin
  foreach t in array array['mandats','cours','assemblees'] loop
    execute format('drop policy if exists public_lit on public.%I', t);
    execute format('create policy public_lit on public.%I for select to anon, authenticated using (publie or est_admin())', t);
    execute format('drop policy if exists admin_ecrit on public.%I', t);
    execute format('create policy admin_ecrit on public.%I for all to authenticated using (est_admin()) with check (est_admin())', t);
  end loop;
end $$;

create index if not exists cours_ordre on public.cours (publie, filiere, numero);
create index if not exists assemblees_date on public.assemblees (publie, date_ag desc);

-- ------------------------------------------------------------------ Ajouts : fin d'événement, horaire à préciser
alter table public.evenements add column if not exists fin timestamptz;
alter table public.evenements add column if not exists horaire_a_preciser boolean not null default false;
alter table public.evenements drop constraint if exists evenements_fin_apres;
alter table public.evenements add constraint evenements_fin_apres check (fin is null or fin >= debut);

-- ------------------------------------------------------------------ Ajout : retrait d'un administrateur
-- Retirer une adresse des invitations retire aussi les droits du compte correspondant
create or replace function public.invitation_retiree() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.admins where email = old.email;
  return old;
end $$;
revoke execute on function public.invitation_retiree() from public, anon, authenticated;
drop trigger if exists invitation_retrait on public.invitations_admin;
create trigger invitation_retrait after delete on public.invitations_admin
  for each row execute function public.invitation_retiree();

-- ------------------------------------------------------------------ Deux équipes : Nantes et Paris
-- Une photo de groupe et un mandat « en cours » par campus ; chaque membre appartient à un campus.
alter table public.mandats add column if not exists campus text not null default 'Nantes' check (campus in ('Nantes','Paris'));
alter table public.mandats drop constraint if exists mandats_libelle_key;
alter table public.mandats add constraint mandats_libelle_campus_key unique (libelle, campus);
update public.membres set campus = 'Nantes' where campus is null;
insert into public.mandats (libelle, campus, actif, publie) values ('2026-2027', 'Paris', true, true) on conflict (libelle, campus) do nothing;

-- Mandat précédent de Nantes (photo de groupe 2025-2026, fichier du site) : affiché dans la frise « D'année en année ».
insert into public.mandats (libelle, campus, photo_url, legende, actif, publie)
values ('2025-2026', 'Nantes', 'assets/img/mandats/2025-2026-nantes.webp', 'L''équipe du mandat 2025-2026', false, true)
on conflict (libelle, campus) do nothing;
update public.mandats set photo_url = 'assets/img/mandats/2026-2027-paris.webp', legende = 'L''équipe de Paris, mandat 2026-2027'
where libelle = '2026-2027' and campus = 'Paris' and photo_url is null;

-- Premier cours Corporate (titre repris de l'espace membres)
insert into public.cours (filiere, numero, titre, publie)
select 'Corporate', 1, 'Le monde du Corporate Finance', true
where not exists (select 1 from public.cours where filiere = 'Corporate' and numero = 1);

-- Partenaires (logos fournis sur le Drive, copiés dans assets/img/partenaires)
insert into public.partenaires (nom, categorie, logo_url, site, ordre, publie)
select v.* from (values
  ('Deloitte', 'Audit et Transaction Services', 'assets/img/partenaires/deloitte.png', 'https://www.deloitte.com/fr/fr.html', 10, true),
  ('Eight Advisory', 'Audit et Transaction Services', 'assets/img/partenaires/eight-advisory.png', 'https://www.8advisory.com/fr', 15, true),
  ('Forvis Mazars', 'Audit et Transaction Services', 'assets/img/partenaires/forvis-mazars.png', 'https://www.forvismazars.com/fr/fr', 20, true),
  ('Société Générale', 'Banque', 'assets/img/partenaires/societe-generale.png', 'https://www.societegenerale.com/fr', 30, true),
  ('Training You', 'Entreprise', 'assets/img/partenaires/training-you.png', null, 40, true)
) as v(nom, categorie, logo_url, site, ordre, publie)
where not exists (select 1 from public.partenaires p where p.nom = v.nom);

-- ------------------------------------------------------------------ Dépôt d'offres par les entreprises
-- L'offre arrive non publiée (deposee = true) ; le contact de l'entreprise est lisible par les seuls administrateurs.
alter table public.offres add column if not exists deposee boolean not null default false;

create table if not exists public.offres_contacts (
  offre_id   uuid primary key references public.offres (id) on delete cascade,
  nom        text not null check (length(nom) between 2 and 120),
  email      text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  created_at timestamptz not null default now()
);
alter table public.offres_contacts enable row level security;
drop policy if exists admin_gere on public.offres_contacts;
create policy admin_gere on public.offres_contacts for all to authenticated
  using (public.est_admin()) with check (public.est_admin());

create or replace function public.deposer_offre(
  p_titre text, p_entreprise text, p_contrat text, p_domaine text,
  p_ville text, p_debut text, p_description text, p_lien text,
  p_contact_nom text, p_contact_email text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_email text := lower(trim(coalesce(p_contact_email, '')));
  v_lien text := nullif(trim(coalesce(p_lien, '')), '');
begin
  if length(trim(coalesce(p_titre, ''))) not between 3 and 160 then raise exception 'titre invalide'; end if;
  if length(trim(coalesce(p_entreprise, ''))) not between 2 and 120 then raise exception 'entreprise invalide'; end if;
  if length(coalesce(p_ville, '')) > 120 or length(coalesce(p_debut, '')) > 120 then raise exception 'champ trop long'; end if;
  if length(coalesce(p_description, '')) > 4000 then raise exception 'description trop longue'; end if;
  if v_lien is not null and (v_lien !~* '^https?://[^\s]+$' or length(v_lien) > 500) then raise exception 'lien invalide'; end if;
  if (select count(*) from offres_contacts where email = v_email and created_at > now() - interval '1 day') >= 5 then
    raise exception 'trop de depots';
  end if;
  if (select count(*) from offres where deposee and not publie and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'trop de depots';
  end if;
  insert into offres (titre, entreprise, contrat, domaine, ville, debut, description, lien, publie, deposee)
  values (trim(p_titre), trim(p_entreprise), p_contrat, p_domaine,
          nullif(trim(coalesce(p_ville, '')), ''), nullif(trim(coalesce(p_debut, '')), ''),
          nullif(trim(coalesce(p_description, '')), ''), v_lien, false, true)
  returning id into v_id;
  insert into offres_contacts (offre_id, nom, email) values (v_id, trim(coalesce(p_contact_nom, '')), v_email);
end $$;
revoke execute on function public.deposer_offre(text, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.deposer_offre(text, text, text, text, text, text, text, text, text, text) to anon, authenticated;
