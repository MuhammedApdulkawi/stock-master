# Stock-Master

Inventory management + Link-in-Bio storefront for Egyptian social commerce merchants (Instagram, TikTok, Facebook sellers). Arabic & English, mobile-first.

**Live demo flow:** Merchant sets up store → shares `/s/username` link in bio → customers browse, pick variants, tap "Order on WhatsApp" → merchant sees order in dashboard.

---

## Features

| Feature           | Description                                                                     |
| ----------------- | ------------------------------------------------------------------------------- |
| Product catalog   | Physical + digital products, unlimited variants, stock tracking                 |
| Link-in-Bio store | Public mobile storefront at `/s/yourname` with brand colors + WhatsApp ordering |
| Sales logger      | Log manual sales from any channel (Instagram DM, TikTok, etc.)                  |
| Dashboard         | Live stats, low-stock alerts, recent orders                                     |
| Store customizer  | Name, URL slug, brand color, social links                                       |
| Bilingual         | Full Arabic (RTL) + English UI                                                  |
| Image upload      | Product photos stored in Supabase Storage                                       |

---

## Tech Stack

- **Next.js 16** (App Router, Turbopack, `proxy.ts` auth middleware)
- **Supabase** (PostgreSQL + Row Level Security + Auth + Storage)
- **Tailwind CSS v4** with CSS variables design system
- **next-intl v4** for Arabic RTL / English LTR
- **React Hook Form + Zod** for form validation
- **Radix UI** primitives (shadcn-style components)
- **WhatsApp deep links** — zero API, no monthly cost

---

## Quick Start

### 1. Clone & install

```bash
git clone <your-repo-url>
cd stock-master
npm install
```

### 2. Create your Supabase project

1. Go to [supabase.com](https://supabase.com) → **New Project**
2. Name: `stock-master`, Region: **Europe (Frankfurt)** — closest to Egypt
3. Set a strong database password and save it
4. Wait ~2 minutes for provisioning

### 3. Run the database schema

1. Supabase dashboard → **SQL Editor** → **New query**
2. Open `supabase/schema.sql`, paste the entire file, click **Run**
3. All 8 tables + RLS policies + Storage bucket will be created

### 4. Configure environment variables

Copy the example file:

```bash
cp .env.local.example .env.local
```

Fill in your values from **Supabase → Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...your-anon-key...
SUPABASE_SERVICE_ROLE_KEY=eyJ...your-service-role-key...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> ⚠️ Never commit `.env.local` — it's already in `.gitignore`

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to the login page.

---

## Supabase Auth Setup

In your Supabase dashboard → **Authentication → URL Configuration**:

- **Site URL**: `https://your-production-domain.com` (or `http://localhost:3000` for dev)
- **Redirect URLs**: Add `https://your-production-domain.com/**` and `http://localhost:3000/**`

---

## Deploy to Vercel

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial Stock-Master"
git remote add origin https://github.com/yourusername/stock-master.git
git push -u origin main
```

### 2. Import into Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project**
2. Import your GitHub repository
3. Framework: **Next.js** (auto-detected)
4. Add environment variables (same 4 as `.env.local` but with your production URL)
5. Click **Deploy**

### 3. Update Supabase redirect URL

After deploying, copy your Vercel domain (e.g. `https://stock-master-abc.vercel.app`) and add it to Supabase → **Authentication → URL Configuration → Redirect URLs**.

---

## Project Structure

```
src/
├── app/
│   ├── [locale]/
│   │   ├── (auth)/         # Login, Signup pages
│   │   └── (dashboard)/    # Dashboard, Products, Sales, Store, Settings
│   └── s/[username]/       # Public Link-in-Bio store
├── components/
│   ├── ui/                 # Button, Card, Dialog, Select, Toast, etc.
│   └── shared/sidebar.tsx  # Dashboard navigation
├── i18n/messages/
│   ├── en.json             # English translations
│   └── ar.json             # Arabic translations
├── lib/
│   ├── actions/            # Server actions (auth, products, orders, store)
│   ├── supabase/           # Browser + server Supabase clients
│   └── types/index.ts      # TypeScript types
└── proxy.ts                # Auth guard + i18n routing (Next.js 16 middleware)
supabase/
└── schema.sql              # Full DB schema — run once in Supabase SQL Editor
```

---

## Database Tables

| Table              | Purpose                                                           |
| ------------------ | ----------------------------------------------------------------- |
| `profiles`         | Extends Supabase auth users                                       |
| `stores`           | Merchant store config (name, username, brand color, social links) |
| `store_members`    | Team access (owner, manager, viewer)                              |
| `products`         | Product catalog with images array                                 |
| `product_variants` | Sizes, colors, etc. with individual stock counts                  |
| `orders`           | Manual + WhatsApp orders                                          |
| `order_items`      | Line items per order                                              |
| `stock_logs`       | Audit trail for all stock changes                                 |

---

## How Product Images Work

1. In the Products dashboard → Add/Edit product → click the image upload zone
2. Pick a JPG/PNG/WebP file (max 5MB)
3. The image is uploaded to Supabase Storage (`product-images` bucket)
4. The public URL is saved to the product's `images` array
5. The first image appears in the product grid on the public store

> The `product-images` bucket is created automatically when you run `schema.sql`.

---

## Roadmap (V2 ideas)

- [ ] Fawry / Instapay payment collection
- [ ] Real Instagram / TikTok API product sync
- [ ] Advanced analytics (best sellers, revenue trends, channel breakdown)
- [ ] Multi-location inventory
- [ ] Agency mode (manage multiple client stores from one account)
- [ ] Automated WhatsApp order confirmations via WA Business API
- [ ] CSV product import/export
- [ ] Discount codes & flash sale scheduling

---

## Common Issues

**"Invalid API key" on login**
→ Check your `.env.local` values match the Supabase project settings exactly.

**Images not loading on public store**
→ Make sure the `product-images` bucket in Supabase Storage is set to **Public**.

**Arabic text not RTL**
→ Switch language using the flag button in the sidebar.

**Supabase email confirmation loop**
→ Supabase → Authentication → Settings → disable "Confirm email" for development.

---

## License

MIT

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
