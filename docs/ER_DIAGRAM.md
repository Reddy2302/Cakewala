# Maison Crème — Database ER Diagram (29 Normalized Models)

```mermaid
erDiagram
    Role ||--o{ User : "assigned to"
    User ||--o{ Address : "has"
    User ||--o| Cart : "owns"
    User ||--o| Wishlist : "owns"
    User ||--o{ Order : "places"
    User ||--o{ Review : "writes"
    User ||--o{ Notification : "receives"
    User ||--o{ LoyaltyTransaction : "earns/spends"
    User ||--o{ CouponUsage : "redeems"
    User ||--o{ AuditLog : "triggers"

    Category ||--o{ Product : "contains"
    Product ||--o{ ProductImage : "has"
    Product ||--o{ ProductVariant : "has"
    Product ||--o{ Recipe : "uses"
    Product ||--o{ Review : "receives"
    Product ||--o{ CartItem : "in"
    Product ||--o{ WishlistItem : "in"
    Product ||--o{ OrderItem : "ordered in"

    Ingredient ||--o{ Recipe : "component of"
    Ingredient ||--o{ InventoryTransaction : "tracks"

    Cart ||--o{ CartItem : "contains"
    Wishlist ||--o{ WishlistItem : "contains"

    Order ||--o{ OrderItem : "contains"
    Order ||--o{ Payment : "paid via"
    Order ||--o{ Refund : "refunded via"
    Order ||--o| Delivery : "fulfilled by"
    Order ||--o{ CouponUsage : "applies"

    OrderItem ||--o| CustomCakeDetail : "customized with"
    DeliverySlot ||--o{ Delivery : "scheduled in"
    Coupon ||--o{ CouponUsage : "tracked by"
```

## Model Inventory (All 29 Models)

1. `Role` — RBAC roles (`CUSTOMER`, `BAKERY_STAFF`, `DELIVERY_PARTNER`, `ADMIN`, `SUPER_ADMIN`)
2. `User` — Accounts, credentials, verification, birthday, loyalty points, referral code
3. `Address` — Saved customer delivery addresses with pincode & coordinates
4. `Category` — 18+ cake & pastry categories (dynamically manageable by Admin)
5. `Product` — Cakes, cupcakes, pastries with slug, SEO, eggless flag, allergens, shelf life
6. `ProductImage` — Ordered product gallery URLs (Cloudinary/local)
7. `ProductVariant` — Weight/flavour/tier variants with price, discount, SKU, stock
8. `Ingredient` — Flour, sugar, butter, chocolate, cream, eggs, fruits, decor, packaging
9. `Recipe` — Ingredient quantity required per product/variant unit
10. `InventoryTransaction` — Stock-in, stock-out, order deduction (with `orderId` idempotency guard)
11. `Cart` — Persistent user/session shopping cart
12. `CartItem` — Cart line items (standard or custom cake JSON/reference)
13. `Wishlist` — User wishlist container
14. `WishlistItem` — Saved products
15. `Order` — Unique `MC-YYYYMMDD-XXXX` order number, 12-state lifecycle, totals, tax, delivery
16. `OrderItem` — Snapshot of ordered product/variant/quantity/unit price
17. `CustomCakeDetail` — Flavour, weight, shape, design, colour, eggless, cream, filling, message, reference image
18. `Payment` — Razorpay order/payment/signature, method (UPI/Card/NetBanking/COD), status
19. `Refund` — Refund amount, reason, Razorpay refund ID, status
20. `Coupon` — Percentage/fixed, first-order, seasonal, birthday, min purchase, max discount, limits
21. `CouponUsage` — Per-user coupon redemption tracking
22. `Review` — Verified-purchase star rating, text, photo URLs, moderation status
23. `Delivery` — Assigned slot, pincode, delivery partner details, live status, confirmation
24. `DeliverySlot` — Configurable time windows, max capacity, cutoff hours, active days
25. `Notification` — In-app & email notification log
26. `LoyaltyTransaction` — Points earned/redeemed for orders, referrals, birthdays
27. `NewsletterSubscriber` — Email subscribers with active status
28. `AuditLog` — Security & admin action trail
29. `BakerySettings` — Single-bakery config (name, logo, hours, tax %, delivery fees, pincodes, socials)
