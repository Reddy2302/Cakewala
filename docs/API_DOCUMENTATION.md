# Maison Crème Patisserie — REST API Documentation

Base URL: `http://localhost:4001/api`

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Register customer, assign `CUSTOMER` role, award welcome/referral loyalty points.
- `POST /api/auth/login` — Returns JWT `accessToken` and sets `HttpOnly` `refreshToken` cookie.
- `POST /api/auth/refresh` — Rotates refresh token and issues new access token.
- `POST /api/auth/logout` — Clears refresh session.
- `POST /api/auth/forgot-password` & `POST /api/auth/reset-password` — Email token reset flow.
- `POST /api/auth/verify-email` — Verifies email token.
- `GET /api/auth/me` — Authenticated user profile & role.

## Catalog, Search & Customization (`/api`)
- `GET /api/categories` — Lists all active categories (18 seeded).
- `POST /api/categories` — Admin: create category dynamically.
- `GET /api/products` — Filter (`category`, `flavour`, `eggless`, `minPrice`, `maxPrice`, `minRating`, `weight`, `q`) & sort (`popular`, `price_asc`, `price_desc`, `newest`, `rating`).
- `GET /api/products/:slug` — Product details, variants, images, reviews, related & frequently bought together.
- `POST /api/products/custom/calculate-price` — Dynamic custom cake pricing.
- `GET /api/search/suggestions?q=` — Instant autocomplete suggestions.

## Cart, Wishlist & Coupons
- `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/:id`, `DELETE /api/cart/items/:id`
- `GET /api/wishlist`, `POST /api/wishlist/toggle`
- `GET /api/coupons/active`, `POST /api/coupons/validate`, `POST /api/coupons` (Admin)

## Orders, Payments & Deliveries
- `POST /api/orders` — Atomic order creation, pincode & closed-date validation, coupon & loyalty calculation, Razorpay order or COD.
- `POST /api/payments/verify` — Backend HMAC-SHA256 signature verification & idempotent ingredient deduction.
- `POST /api/payments/webhook` — Razorpay webhook handler.
- `GET /api/orders/my`, `GET /api/orders/track/:orderNumber`, `POST /api/orders/:id/cancel`
- `PATCH /api/orders/:id/status` — Admin/Staff 12-stage order lifecycle update.
- `GET /api/deliveries/slots?date=`, `GET /api/deliveries/check-pincode/:pincode`

## Inventory, Reviews, AI & Admin
- `GET /api/inventory/ingredients`, `POST /api/inventory/ingredients`, `POST /api/inventory/ingredients/:id/adjust`
- `POST /api/reviews` — Verified purchaser reviews.
- `POST /api/ai/recommend`, `POST /api/ai/chat` — AI Cake Concierge.
- `GET /api/admin/analytics`, `GET /api/admin/customers`, `PUT /api/settings`, `POST /api/uploads/image`
