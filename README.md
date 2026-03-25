# QuantPrep - Quant Interview Study Guide

A comprehensive, bilingual (English/Chinese) study guide for quantitative trading interviews with user authentication and subscription payments. Includes 300+ brainteasers, mental math drills, and interview prep materials.

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy the example environment file and update with your settings:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
PORT=3000
JWT_SECRET=your-secure-secret-key-here
STRIPE_SECRET_KEY=sk_test_...  # Optional: for payments
STRIPE_WEBHOOK_SECRET=whsec_... # Optional: for payments
```

### 3. Start the Server
```bash
npm start
```

Visit [http://localhost:3000](http://localhost:3000) to view the app.

## 📁 Project Structure

```
├── server/           # Backend server
│   ├── server.js     # Express API server
│   └── database.sqlite # SQLite user database (auto-created)
├── public/           # Frontend files
│   ├── index.html    # Main app (English)
│   ├── index_zh.html # Main app (Chinese)
│   ├── login.html    # Login page
│   ├── signup.html   # Registration page
│   ├── pricing.html  # Subscription pricing
│   ├── account.html  # User account management
│   ├── landing.html  # Marketing landing page
│   ├── styles.css    # Global styles
│   ├── app.js        # Frontend logic (EN)
│   ├── app_zh.js     # Frontend logic (ZH)
│   └── data.js       # Question data
├── sources/          # Raw content sources
├── scripts/          # Build scripts
└── .env.example      # Environment template
```

## 💳 Setting Up Stripe Payments

To enable paid subscriptions:

### 1. Create a Stripe Account
Go to [stripe.com](https://stripe.com) and create an account.

### 2. Get API Keys
1. Go to [Stripe Dashboard → Developers → API Keys](https://dashboard.stripe.com/apikeys)
2. Copy your **Secret key** (starts with `sk_test_` for test mode)
3. Add it to your `.env`:
   ```env
   STRIPE_SECRET_KEY=sk_test_your_key_here
   ```

### 3. Set Up Webhook (for production)
1. Go to [Stripe Dashboard → Developers → Webhooks](https://dashboard.stripe.com/webhooks)
2. Add endpoint: `https://yourdomain.com/api/webhook`
3. Select events: `checkout.session.completed`, `customer.subscription.deleted`
4. Copy the signing secret and add to `.env`:
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_your_secret_here
   ```

### Pricing Tiers
- **Free**: 50 questions, basic features
- **Premium Monthly**: $9.99/mo - Full access
- **Premium Yearly**: $79.99/yr - Full access (save 33%)

## ✨ Features

### User Features
- **User Authentication**: Secure login/signup with JWT
- **Progress Tracking**: Mark questions as completed
- **Dark Mode**: Easy on the eyes for late-night studying
- **Bilingual**: Full English and Chinese support

### Content
- **300+ Brainteasers**: Probability, logic, math puzzles
- **Company Tags**: Questions tagged by firm (Jane Street, Citadel, etc.)
- **Mental Math Drills**: Speed practice
- **Sequences**: Number pattern recognition

### Technical
- **Pagination**: 10 questions per page
- **Category Filtering**: Filter by topic
- **Search**: Real-time question search
- **Responsive**: Mobile-friendly design

## 🛠️ Development

### Rebuild Question Data
```bash
npm run build
```

### Run with Auto-reload
```bash
npm run dev
```

### Static Server Only (no auth)
```bash
npm run static
```

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Progress
- `GET /api/progress` - Get completed questions
- `POST /api/progress/:id` - Mark complete
- `DELETE /api/progress/:id` - Unmark complete

### Payments
- `GET /api/pricing` - Get pricing plans
- `POST /api/create-checkout-session` - Start Stripe checkout
- `POST /api/cancel-subscription` - Cancel subscription

## 📝 License

MIT License
