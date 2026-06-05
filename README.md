# CartFlow

Operating System fintech premium pour vendeurs Chariow.

## Démarrage rapide (mode local — sans Supabase)

Aucun Docker ni `supabase start` requis.

```bash
cd cartflow
cp .env.local.example .env.local   # déjà en mode local par défaut
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000) :

1. **S'inscrire** avec email + mot de passe
2. **Magic Sync** — coller `https://{slug}.mychariow.shop/`
3. Explorer le dashboard, produits, clients

Les données sont stockées dans `.data/cartflow.json` (gitignored) via `lib/local-db.ts` (fs.promises).

### MVP local

- **Magic Sync** — import produits Chariow
- **Simuler une vente (Dev)** — bouton sur le dashboard (80 % succès / 20 % échec Mobile Money)
- **Clients** — mini-CRM agrégé depuis les ventes (VIP si > 2 achats)
- **Produits** — clic carte → panneau latéral + actions IA factices (toast 2s)

## Passer à Supabase (plus tard)

1. Lancer Docker + `supabase start` + `supabase db reset`
2. Mettre à jour `.env.local` :

```env
NEXT_PUBLIC_DATA_MODE=supabase
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

3. Redémarrer `npm run dev`

## Stack

- Next.js 14, Tailwind, Framer Motion
- Magic Sync : API Chariow + fallback cheerio
- Données : fichier JSON (local) ou Supabase + RLS (prod)

## Webhook (test local)

Définir `chariow_api_key` dans le profil (éditer `.data/cartflow.json` → `profiles[].chariow_api_key`) puis :

```bash
curl -X POST http://localhost:3000/api/webhooks/chariow \
  -H "Content-Type: application/json" \
  -d '{
    "event": "sale.created",
    "api_key": "test-key-123",
    "data": {
      "customer_email": "client@example.com",
      "amount": 5000,
      "payment_method": "mobile_money"
    }
  }'
```
