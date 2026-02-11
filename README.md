# Back In Stock - Shopify App

A Shopify app that helps merchants capture demand for out-of-stock products and notify customers when items are back in stock.

## Features

- **Notify Me Button** — Theme widget that appears on product pages for out-of-stock items
- **Email Capture** — Collect customer emails for stock notifications
- **Auto Notifications** — Email customers when items are restocked
- **Waitlist Dashboard** — See demand by product in the admin
- **Analytics** — Track signups, notifications sent, and conversions

## Tech Stack

- **Framework**: Remix (Shopify App Framework)
- **UI**: Shopify Polaris components
- **Database**: SQLite with WAL mode (better-sqlite3)
- **Theme Extension**: Liquid + JavaScript widget
- **API**: Shopify Admin API + Webhooks

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Shopify Partner account
- Development store

### Installation

1. Clone the repository:
   ```bash
   git clone <repo-url>
   cd back-in-stock
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Copy the environment file:
   ```bash
   cp .env.example .env
   ```

4. Configure your environment variables in `.env`

5. Start the development server:
   ```bash
   npm run dev
   ```

### Shopify CLI Setup

1. Install Shopify CLI:
   ```bash
   npm install -g @shopify/cli
   ```

2. Log in to your partner account:
   ```bash
   shopify auth login
   ```

3. Create the app in your partner dashboard and update `shopify.app.toml`

4. Deploy the theme extension:
   ```bash
   shopify app deploy
   ```

## Project Structure

```
back-in-stock/
├── app/
│   ├── lib/
│   │   ├── db.server.ts       # Database setup with better-sqlite3
│   │   ├── waitlist.server.ts # Waitlist CRUD operations
│   │   └── email.server.ts    # Email notification logic
│   ├── routes/
│   │   ├── app._index.tsx     # Dashboard page
│   │   ├── app.products.tsx   # Products with waitlists
│   │   ├── app.analytics.tsx  # Analytics page
│   │   ├── api.waitlist.tsx   # API for widget
│   │   └── webhooks.tsx       # Shopify webhooks
│   └── root.tsx
├── extensions/
│   └── notify-me-widget/
│       ├── blocks/
│       │   ├── notify-button.liquid
│       │   └── embed.liquid
│       ├── assets/
│       │   ├── notify-button.js
│       │   └── notify-button.css
│       └── shopify.extension.toml
├── data/                       # SQLite database (gitignored)
├── package.json
├── shopify.app.toml
└── README.md
```

## Database Schema

The app uses SQLite with WAL mode for better concurrency:

- **shops** — Store shop information and settings
- **waitlist_entries** — Customer signups for product notifications
- **notification_logs** — Track sent notifications
- **analytics** — Event tracking for insights

## API Endpoints

### POST /api/waitlist
Add a customer to the waitlist.

```json
{
  "shop_domain": "example-shop.myshopify.com",
  "product_id": "123456",
  "variant_id": "789012",
  "product_title": "Product Name",
  "variant_title": "Size M",
  "product_image": "https://...",
  "email": "customer@example.com"
}
```

### GET /api/waitlist
Get waitlist count for a variant.

```
GET /api/waitlist?shop=example-shop.myshopify.com&variant_id=789012
```

## Webhooks

The app listens for:
- `products/update` — Check for inventory changes
- `inventory_levels/update` — Detect restocks

## Theme Widget

Add the "Notify Me Button" block to your product page template in the theme editor. Customize:
- Button text and colors
- Success message
- Show/hide waitlist count

## Configuration

### Email Settings

Configure SMTP in `.env`:

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your_sendgrid_api_key
SMTP_FROM=notifications@yourstore.com
```

### Auto-Notifications

Set `AUTO_NOTIFY=true` to automatically email customers when products are restocked.

## Development

```bash
# Start dev server
npm run dev

# Type checking
npm run typecheck

# Linting
npm run lint

# Build for production
npm run build
```

## License

MIT
