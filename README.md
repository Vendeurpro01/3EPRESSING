# 3E Pressing — application de commande

Application web installable (PWA) : le client commande un ramassage de linge sans créer de compte,
suit sa commande et cumule ses points de fidélité. L'espace `/admin` gère les commandes, les prix,
les zones de livraison, la caisse et les clients.

## Pile technique
- Next.js 16 (App Router) hébergé sur Vercel
- Supabase (Postgres) : toutes les requêtes passent par le serveur avec la clé `service_role`
- Messages clients par liens WhatsApp préremplis (`wa.me`), sans API payante

## Mise en route
1. Créer un projet Supabase, ouvrir **SQL Editor** et exécuter `supabase/migrations/0001_init.sql`.
2. Copier `.env.example` en `.env.local` et remplir les valeurs.
3. `npm install` puis `npm run dev`.

## Déploiement (Vercel)
1. Importer le dépôt GitHub dans Vercel.
2. Ajouter les variables de `.env.example` dans Settings > Environment Variables.
3. Ajouter le domaine `app.3epressing.com` dans Settings > Domains, puis créer chez le registraire
   l'enregistrement DNS `CNAME app -> cname.vercel-dns.com`.

## Règles métier
- Le numéro de téléphone (format `226XXXXXXXX`) identifie le client. Un cookie reconnaît le navigateur
  après une commande ou après l'ouverture d'un lien de suivi.
- Fidélité : une commande livrée, non offerte et au-dessus du montant minimum donne un tampon.
  Quand le client a assez de tampons, sa commande suivante a le repassage offert (plafond de pièces réglable)
  et les tampons sont consommés. Une annulation rend les tampons.
- Les prix sont figés dans la commande au moment où elle est passée.
