# Maison Crème — System Architecture & Design

## 1. System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Client Layer (Browser / Mobile)"]
        SPA["React 19 + TypeScript SPA<br/>Tailwind CSS + Framer Motion<br/>TanStack Query + React Router"]
    end

    subgraph CDN_Edge["Edge / Static Hosting (Vercel)"]
        SPA
    end

    subgraph API_Server["Backend API (Render / Node.js + Express + TypeScript)"]
        GW["Security Middleware<br/>Helmet, CORS, Rate Limiter, Zod"]
        AUTH["Auth & RBAC<br/>JWT Access + HttpOnly Refresh"]
        CAT["Catalog, Search & Customization"]
        CART["Cart, Wishlist & Coupons"]
        ORD["Order & Delivery Engine"]
        PAY["Razorpay & COD Payment Engine"]
        INV["Recipe & Ingredient Inventory"]
        AI["AI Cake Assistant & Recommendations"]
        NOTIF["Email (Nodemailer) & In-App Notifications"]
        ADMIN["Admin Analytics & Settings"]
    end

    subgraph Data_Services["Data & External Services"]
        PG[("PostgreSQL 17+<br/>Prisma ORM (29 Models)")]
        CLD["Cloudinary<br/>(Cake & Review Images)"]
        RZP["Razorpay Gateway<br/>(UPI, Cards, NetBanking, Webhooks)"]
        SMTP["SMTP / Email Provider"]
        LLM["LLM Provider (Optional OpenAI/Gemini)<br/>+ Semantic Fallback"]
    end

    SPA -->|HTTPS REST JSON| GW
    GW --> AUTH & CAT & CART & ORD & PAY & INV & AI & NOTIF & ADMIN
    AUTH & CAT & CART & ORD & PAY & INV & AI & NOTIF & ADMIN --> PG
    CAT & ORD --> CLD
    PAY <-->|Orders, Verify, Webhooks, Refunds| RZP
    NOTIF --> SMTP
    AI --> LLM
```

## 2. Frontend Component Architecture

```mermaid
flowchart TD
    APP["App.tsx (QueryClientProvider, AuthProvider, CartProvider, ToastProvider)"]
    APP --> PUB["PublicLayout (AnnouncementBar, Navbar, Footer, AIChatWidget)"]
    APP --> CUST["DashboardLayout (Customer Sidebar)"]
    APP --> ADM["AdminLayout (Admin Sidebar & Analytics Shell)"]

    PUB --> HOME["HomePage (Hero, Categories, BestSellers, Offers, Testimonials, IG, Newsletter)"]
    PUB --> SHOP["ShopPage (Filters, Sort, SearchSuggestions, ProductCard, QuickView, CompareDrawer)"]
    PUB --> PDP["ProductDetailsPage (ImageZoom, Variants, Ingredients/Allergens, Reviews, Related)"]
    PUB --> CUSTOM["CustomizeCakePage (Flavour, Weight, Shape, Design, Colour, Cream, Filling, ImageUpload, LivePrice)"]
    PUB --> CART["CartPage (Items, Variants, CouponBox, Tax/Delivery Summary)"]
    PUB --> CHK["CheckoutPage (7-Step Wizard: Info -> Address -> Slot -> Summary -> Coupon -> Payment -> Confirmation)"]
    PUB --> ABOUT["AboutPage"]
    PUB --> AUTH_P["Login / Register / ForgotPassword / ResetPassword / VerifyEmail"]

    CUST --> C_PROF["Profile & Preferences"]
    CUST --> C_ADDR["Saved Addresses"]
    CUST --> C_ORD["Orders & Live Tracking Timeline"]
    CUST --> C_WISH["Wishlist"]
    CUST --> C_REV["My Reviews & Loyalty Points"]

    ADM --> A_DASH["Analytics Dashboard (KPIs, Sales Charts, Low Stock, Recent Orders)"]
    ADM --> A_PROD["Products, Variants & Categories"]
    ADM --> A_ORD["Order Management & Printable Invoice"]
    ADM --> A_INV["Ingredients, Recipes, Stock-In/Out & Suppliers"]
    ADM --> A_MKT["Coupons, Banners, Newsletter & Loyalty"]
    ADM --> A_DEL["Delivery Pincodes, Slots & Assignments"]
    ADM --> A_CUST["Customers & Review Moderation"]
    ADM --> A_SET["Bakery Settings"]
```

## 3. Backend API Architecture

```mermaid
flowchart LR
    REQ["HTTP Request"] --> SEC["Helmet + CORS + Compression + Morgan"]
    SEC --> RL["Rate Limiter (Global & Auth-Strict)"]
    RL --> AUTH_MW["JWT Verify + Role/Permission Guard"]
    AUTH_MW --> VAL["Zod Request Validator"]
    VAL --> CTRL["Modular Controller"]
    CTRL --> SVC["Business Service (Prisma Transactions)"]
    SVC --> DB[("PostgreSQL")]
    CTRL --> ERR["Centralized Error Handler + Audit Logger"]
```

## 4. Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as React SPA
    participant API as Express API
    participant DB as PostgreSQL

    U->>FE: Submit Login / Register
    FE->>API: POST /api/auth/login
    API->>DB: Verify User & bcryptjs hash
    DB-->>API: User + Role
    API-->>FE: Access Token (15m JSON) + Refresh Token (7d HttpOnly Cookie)
    FE->>API: Protected Request (Authorization: Bearer token)
    alt Access Token Expired (401)
        FE->>API: POST /api/auth/refresh (Cookie)
        API->>DB: Validate & Rotate Refresh Token
        API-->>FE: New Access Token + New Refresh Cookie
    end
```

## 5. Order & Payment Processing Flow

```mermaid
sequenceDiagram
    participant C as Customer
    participant FE as Checkout Wizard
    participant API as Backend API
    participant DB as PostgreSQL
    participant RZP as Razorpay

    C->>FE: Complete Steps 1-5 (Info, Address, Slot, Coupon)
    FE->>API: POST /api/checkout/validate-slot & /api/coupons/validate
    C->>FE: Select Payment (Razorpay / COD)
    FE->>API: POST /api/orders (Atomic Transaction)
    API->>DB: Create Order, OrderItems, CustomCakeDetails, Delivery, CouponUsage
    alt Razorpay Online Payment
        API->>RZP: Create Razorpay Order
        RZP-->>API: razorpay_order_id
        API-->>FE: Order + razorpay_order_id
        FE->>RZP: Open Razorpay Checkout Modal (UPI/Card/NetBanking)
        RZP-->>FE: payment_id + signature
        FE->>API: POST /api/payments/verify
        API->>API: Verify HMAC-SHA256 Signature
        API->>DB: Mark Payment PAID, Order PAYMENT_COMPLETED, Deduct Ingredients (Idempotent)
    else Cash on Delivery
        API->>DB: Mark Order CONFIRMED, Payment COD_PENDING, Deduct Ingredients
    end
    RZP-->>API: Webhook (payment.captured / payment.failed / refund.processed)
    API->>DB: Idempotent Webhook State Sync
```

## 6. Deployment Architecture

```mermaid
flowchart LR
    DEV["Developer / Git Push"] --> CI["GitHub Actions (Lint, Typecheck, Vitest, Playwright)"]
    CI --> VERCEL["Vercel (React Vite SPA)"]
    CI --> RENDER["Render Web Service (Express + Prisma API)"]
    RENDER --> PG[("Managed PostgreSQL")]
    RENDER --> CLD["Cloudinary CDN"]
    RENDER --> RZP["Razorpay Live/Test"]
    RENDER --> SMTP["SMTP / Resend"]
```
