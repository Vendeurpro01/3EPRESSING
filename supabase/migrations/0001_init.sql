-- 3E Pressing : schéma de la phase 1
-- Toutes les lectures et écritures passent par le serveur (clé service_role).
-- La sécurité au niveau des lignes (RLS) est activée sans aucune règle :
-- la clé publique "anon" ne peut donc rien lire ni écrire.

create extension if not exists pgcrypto;

-- Services proposés (lavage, repassage, lavage + repassage)
create table services (
  code text primary key,
  name text not null,
  sort int not null default 0,
  active boolean not null default true
);

-- Types de pièces (chemise, pantalon, ...)
create table garments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sort int not null default 0,
  active boolean not null default true
);

-- Prix d'une pièce pour un service (FCFA)
create table prices (
  garment_id uuid not null references garments(id) on delete cascade,
  service_code text not null references services(code) on delete cascade,
  price int not null check (price >= 0),
  primary key (garment_id, service_code)
);

-- Zones de livraison
create table zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  delivery_fee int not null default 0 check (delivery_fee >= 0),
  sort int not null default 0,
  active boolean not null default true
);

-- Réglages généraux (une seule ligne)
create table settings (
  id int primary key default 1 check (id = 1),
  loyalty_threshold int not null default 3,          -- nombre de commandes livrées avant la gratuité
  reward_max_pieces int not null default 10,         -- pièces de repassage offertes au maximum
  loyalty_min_amount int not null default 1000,      -- montant minimum pour qu'une commande compte
  free_delivery_from int,                            -- livraison offerte à partir de ce montant (null = jamais)
  whatsapp_number text not null default '22679046856',
  pickup_slots text[] not null default array['07h - 10h','10h - 13h','15h - 18h']
);
insert into settings (id) values (1);

-- Clients : le numéro de téléphone est l'identifiant
create table customers (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique,
  name text not null,
  loyalty_stamps int not null default 0,
  created_at timestamptz not null default now()
);

-- Navigateurs reconnus (cookie posé après une commande)
create table customer_devices (
  token text primary key,
  customer_id uuid not null references customers(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create sequence order_number_seq start 1001;

create table orders (
  id uuid primary key default gen_random_uuid(),
  number int not null unique default nextval('order_number_seq'),
  tracking_token text not null unique default encode(gen_random_bytes(16), 'hex'),
  customer_id uuid not null references customers(id),
  zone_id uuid references zones(id),
  address text not null,
  landmark text,
  latitude double precision,
  longitude double precision,
  pickup_date date not null,
  pickup_slot text not null,
  notes text,
  lines jsonb not null default '[]',   -- [{garment_id, garment, service_code, service, qty, unit_price}]
  piece_count int not null default 0,
  subtotal int not null default 0,
  delivery_fee int not null default 0,
  discount int not null default 0,
  total int not null default 0,
  final_total int,                       -- montant corrigé par l'atelier après comptage (optionnel)
  reward_applied boolean not null default false,
  loyalty_counted boolean not null default false,
  status text not null default 'recue'
    check (status in ('recue','ramassee','en_lavage','prete','en_livraison','livree','annulee')),
  courier text check (courier in ('3e','uspress')),
  payment_status text not null default 'non_paye' check (payment_status in ('non_paye','paye')),
  payment_method text check (payment_method in ('especes','orange_money','moov_money')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_customer_idx on orders(customer_id);
create index orders_created_idx on orders(created_at desc);
create index orders_status_idx on orders(status);

create table order_events (
  id bigserial primary key,
  order_id uuid not null references orders(id) on delete cascade,
  status text not null,
  note text,
  created_at timestamptz not null default now()
);

alter table services enable row level security;
alter table garments enable row level security;
alter table prices enable row level security;
alter table zones enable row level security;
alter table settings enable row level security;
alter table customers enable row level security;
alter table customer_devices enable row level security;
alter table orders enable row level security;
alter table order_events enable row level security;

-- Données de départ (prix d'exemple, à modifier dans l'admin)
insert into services (code, name, sort) values
  ('lavage', 'Lavage', 1),
  ('repassage', 'Repassage', 2),
  ('lavage_repassage', 'Lavage + repassage', 3);

with g as (
  insert into garments (name, sort) values
    ('Chemise', 1), ('Pantalon', 2), ('T-shirt / polo', 3), ('Robe', 4),
    ('Complet pagne', 5), ('Boubou / grand boubou', 6), ('Costume (veste + pantalon)', 7),
    ('Drap', 8), ('Couverture', 9)
  returning id, name
)
insert into prices (garment_id, service_code, price)
select g.id, p.service_code, p.price
from g
join (values
  ('Chemise','lavage',300),('Chemise','repassage',200),('Chemise','lavage_repassage',500),
  ('Pantalon','lavage',300),('Pantalon','repassage',200),('Pantalon','lavage_repassage',500),
  ('T-shirt / polo','lavage',200),('T-shirt / polo','repassage',150),('T-shirt / polo','lavage_repassage',300),
  ('Robe','lavage',500),('Robe','repassage',300),('Robe','lavage_repassage',700),
  ('Complet pagne','lavage',700),('Complet pagne','repassage',500),('Complet pagne','lavage_repassage',1000),
  ('Boubou / grand boubou','lavage',1000),('Boubou / grand boubou','repassage',700),('Boubou / grand boubou','lavage_repassage',1500),
  ('Costume (veste + pantalon)','lavage',1500),('Costume (veste + pantalon)','repassage',1000),('Costume (veste + pantalon)','lavage_repassage',2500),
  ('Drap','lavage',500),('Drap','repassage',300),('Drap','lavage_repassage',700),
  ('Couverture','lavage',1500),('Couverture','repassage',0),('Couverture','lavage_repassage',1500)
) as p(name, service_code, price) on p.name = g.name;

insert into zones (name, delivery_fee, sort) values
  ('Patte d''Oie', 500, 1),
  ('Quartiers voisins', 750, 2),
  ('Reste de Ouagadougou', 1000, 3);
