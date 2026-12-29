import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: 'Birthday Cakes', slug: 'birthday-cakes', description: 'Celebration centrepieces crafted for unforgettable birthdays.', imageUrl: 'https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?auto=format&fit=crop&w=800&q=80' },
  { name: 'Wedding Cakes', slug: 'wedding-cakes', description: 'Bespoke multi-tier couture cakes for timeless weddings.', imageUrl: 'https://images.unsplash.com/photo-1535254973040-607b474cb50d?auto=format&fit=crop&w=800&q=80' },
  { name: 'Anniversary Cakes', slug: 'anniversary-cakes', description: 'Romantic floral and gold-leaf creations for milestones.', imageUrl: 'https://images.unsplash.com/photo-1562440499-64c9a111f713?auto=format&fit=crop&w=800&q=80' },
  { name: 'Chocolate Cakes', slug: 'chocolate-cakes', description: 'Single-origin Belgian dark & milk chocolate indulgence.', imageUrl: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80' },
  { name: 'Black Forest Cakes', slug: 'black-forest-cakes', description: 'Classic Kirsch-kissed cherries, dark chocolate & chantilly.', imageUrl: 'https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=800&q=80' },
  { name: 'White Forest Cakes', slug: 'white-forest-cakes', description: 'Velvety vanilla sponge with ivory chocolate curls & berries.', imageUrl: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=800&q=80' },
  { name: 'Red Velvet Cakes', slug: 'red-velvet-cakes', description: 'Cocoa-kissed crimson sponge with whipped mascarpone frosting.', imageUrl: 'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?auto=format&fit=crop&w=800&q=80' },
  { name: 'Designer Cakes', slug: 'designer-cakes', description: 'Sculptural patisserie art tailored to your theme.', imageUrl: 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=800&q=80' },
  { name: 'Photo Cakes', slug: 'photo-cakes', description: 'Edible sugar-sheet prints on silky buttercream.', imageUrl: 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&w=800&q=80' },
  { name: 'Eggless Cakes', slug: 'eggless-cakes', description: '100% eggless, ultra-moist artisanal sponges.', imageUrl: 'https://images.unsplash.com/photo-1542826438-bd32f43d626f?auto=format&fit=crop&w=800&q=80' },
  { name: 'Premium Cakes', slug: 'premium-cakes', description: 'Signature gourmet creations with Valrhona & Madagascar vanilla.', imageUrl: 'https://images.unsplash.com/photo-1571115177098-24ec42ed204d?auto=format&fit=crop&w=800&q=80' },
  { name: 'Kids Cakes', slug: 'kids-cakes', description: 'Whimsical, joyful themes crafted with natural colours.', imageUrl: 'https://images.unsplash.com/photo-1557925923-cd4648e211a0?auto=format&fit=crop&w=800&q=80' },
  { name: 'Fondant Cakes', slug: 'fondant-cakes', description: 'Hand-sculpted satin fondant for showstopping occasions.', imageUrl: 'https://images.unsplash.com/photo-1621303837174-89787a7d4729?auto=format&fit=crop&w=800&q=80' },
  { name: 'Cupcakes', slug: 'cupcakes', description: 'Swirled buttercream jewels baked fresh every morning.', imageUrl: 'https://images.unsplash.com/photo-1587668178277-295251f900ce?auto=format&fit=crop&w=800&q=80' },
  { name: 'Pastries', slug: 'pastries', description: 'Individual French entremets, éclairs & mille-feuille slices.', imageUrl: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=800&q=80' },
  { name: 'Cheesecakes', slug: 'cheesecakes', description: 'Baked Basque & chilled Philadelphia cream cheesecakes.', imageUrl: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80' },
  { name: 'Bento Cakes', slug: 'bento-cakes', description: 'Adorable Korean-style mini lunchbox cakes for two.', imageUrl: 'https://images.unsplash.com/photo-1616541823729-00fe0aacd32c?auto=format&fit=crop&w=800&q=80' },
  { name: 'Seasonal Special Cakes', slug: 'seasonal-special-cakes', description: 'Limited-edition harvests: Alphonso mango, strawberry & winter spice.', imageUrl: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=800&q=80' },
];

const PRODUCTS = [
  {
    name: 'Belgian Dark Chocolate Truffle',
    slug: 'belgian-dark-chocolate-truffle',
    categorySlug: 'chocolate-cakes',
    shortDescription: '70% Callebaut dark chocolate ganache layered over moist cocoa sponge.',
    description: 'Our signature truffle cake pairs three tiers of Belgian cocoa sponge with silky 70% dark chocolate ganache, finished with edible rose-gold dust.',
    basePrice: 1299,
    discountPrice: 1149,
    flavour: 'Belgian Chocolate',
    isEggless: true,
    isBestSeller: true,
    isFeatured: true,
    isNewArrival: false,
    ingredientsSummary: 'Belgian 70% Dark Chocolate, Organic Flour, Cultured Butter, Raw Cane Sugar, Cocoa Powder, Fresh Cream',
    allergens: 'Gluten, Dairy, Soy',
    storageInstructions: 'Refrigerate at 4°C. Bring to room temperature 20 minutes before serving.',
    shelfLife: '48 hours refrigerated',
    averageRating: 4.9,
    reviewCount: 42,
    salesCount: 185,
    images: [
      'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    name: 'Rose & Raspberry Red Velvet',
    slug: 'rose-raspberry-red-velvet',
    categorySlug: 'red-velvet-cakes',
    shortDescription: 'Crimson velvet sponge with whipped mascarpone & raspberry compote.',
    description: 'Delicately balanced cocoa-buttermilk sponge filled with house-made raspberry compote and airy mascarpone cream cheese frosting.',
    basePrice: 1399,
    discountPrice: 1249,
    flavour: 'Red Velvet',
    isEggless: false,
    isBestSeller: true,
    isFeatured: true,
    isNewArrival: false,
    ingredientsSummary: 'Buttermilk, Mascarpone, Cream Cheese, Raspberries, Cocoa, Madagascar Vanilla',
    allergens: 'Gluten, Dairy, Eggs',
    storageInstructions: 'Keep refrigerated. Best enjoyed within 2 days.',
    shelfLife: '48 hours',
    averageRating: 4.85,
    reviewCount: 31,
    salesCount: 140,
    images: [
      'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1616541823729-00fe0aacd32c?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    name: 'Blush Peony Birthday Couture',
    slug: 'blush-peony-birthday-couture',
    categorySlug: 'birthday-cakes',
    shortDescription: 'Pastel pink Swiss meringue buttercream adorned with hand-piped florals.',
    description: 'A celebration showstopper featuring Madagascar vanilla bean sponge, strawberry preserve, and silky pastel pink Swiss meringue buttercream.',
    basePrice: 1699,
    discountPrice: 1499,
    flavour: 'Vanilla Strawberry',
    isEggless: true,
    isBestSeller: true,
    isFeatured: true,
    isNewArrival: true,
    ingredientsSummary: 'Madagascar Vanilla Bean, Strawberries, Swiss Meringue Buttercream, Flour',
    allergens: 'Gluten, Dairy',
    storageInstructions: 'Refrigerate upright. Keep away from direct sunlight.',
    shelfLife: '72 hours',
    averageRating: 4.95,
    reviewCount: 28,
    salesCount: 120,
    images: [
      'https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    name: 'Ivory Tiered Wedding Royale',
    slug: 'ivory-tiered-wedding-royale',
    categorySlug: 'wedding-cakes',
    shortDescription: 'Two-tier ivory ganache cake with organic dried roses and gold leaf.',
    description: 'Designed for intimate weddings and grand receptions alike, pairing almond-hazelnut praline crunch with white chocolate champagne mousse.',
    basePrice: 4499,
    discountPrice: null,
    flavour: 'Almond Praline & White Chocolate',
    isEggless: false,
    isBestSeller: false,
    isFeatured: true,
    isNewArrival: false,
    ingredientsSummary: 'Roasted Almonds, Hazelnut Praline, White Chocolate, Edible 24K Gold Leaf',
    allergens: 'Gluten, Dairy, Eggs, Tree Nuts',
    storageInstructions: 'Keep chilled at 4-6°C until 30 minutes prior to cutting.',
    shelfLife: '72 hours',
    averageRating: 5.0,
    reviewCount: 14,
    salesCount: 38,
    images: [
      'https://images.unsplash.com/photo-1535254973040-607b474cb50d?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    name: 'Biscoff Salted Caramel Cheesecake',
    slug: 'biscoff-salted-caramel-cheesecake',
    categorySlug: 'cheesecakes',
    shortDescription: 'Velvety baked cheesecake on spiced speculoos crust with sea-salt caramel.',
    description: 'Rich Philadelphia cream cheese baked to perfection over a Lotus Biscoff biscuit base, crowned with warm salted caramel drip.',
    basePrice: 1549,
    discountPrice: 1399,
    flavour: 'Biscoff Caramel',
    isEggless: true,
    isBestSeller: true,
    isFeatured: true,
    isNewArrival: true,
    ingredientsSummary: 'Philadelphia Cream Cheese, Lotus Biscoff, Fleur de Sel Caramel, Whipping Cream',
    allergens: 'Gluten, Dairy',
    storageInstructions: 'Refrigerate at 2-4°C.',
    shelfLife: '72 hours',
    averageRating: 4.9,
    reviewCount: 36,
    salesCount: 162,
    images: [
      'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    name: 'Black Forest Heritage Gateau',
    slug: 'black-forest-heritage-gateau',
    categorySlug: 'black-forest-cakes',
    shortDescription: 'Dark chocolate shavings, sour Morello cherries & vanilla chantilly.',
    description: 'An elevated tribute to the Schwarzwald classic with house-poached sour cherries and feather-light chantilly cream.',
    basePrice: 1199,
    discountPrice: 1099,
    flavour: 'Chocolate Cherry',
    isEggless: true,
    isBestSeller: false,
    isFeatured: false,
    isNewArrival: false,
    ingredientsSummary: 'Morello Cherries, Dark Chocolate, Chantilly Cream, Cocoa Sponge',
    allergens: 'Gluten, Dairy',
    storageInstructions: 'Refrigerate immediately upon delivery.',
    shelfLife: '48 hours',
    averageRating: 4.75,
    reviewCount: 19,
    salesCount: 95,
    images: [
      'https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    name: 'White Forest Berry Cloud',
    slug: 'white-forest-berry-cloud',
    categorySlug: 'white-forest-cakes',
    shortDescription: 'Airy vanilla sponge layered with white chocolate shavings & fresh berries.',
    description: 'Delicate ivory chocolate curls and macerated strawberries & blueberries nestled in whipped vanilla bean cream.',
    basePrice: 1249,
    discountPrice: null,
    flavour: 'White Chocolate Berry',
    isEggless: true,
    isBestSeller: false,
    isFeatured: true,
    isNewArrival: true,
    ingredientsSummary: 'Callebaut White Chocolate, Blueberries, Strawberries, Vanilla Cream',
    allergens: 'Gluten, Dairy',
    storageInstructions: 'Keep refrigerated.',
    shelfLife: '48 hours',
    averageRating: 4.8,
    reviewCount: 15,
    salesCount: 64,
    images: [
      'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    name: 'Pastel Bento Love Cake',
    slug: 'pastel-bento-love-cake',
    categorySlug: 'bento-cakes',
    shortDescription: '300g minimalist Korean-style bento cake in a biodegradable eco-box.',
    description: 'Cute, gift-ready 300g cake for intimate celebrations—choose your pastel frosting message and enjoy fresh Belgian chocolate or vanilla.',
    basePrice: 599,
    discountPrice: 549,
    flavour: 'Vanilla & Berry',
    isEggless: true,
    isBestSeller: true,
    isFeatured: false,
    isNewArrival: true,
    ingredientsSummary: 'Vanilla Sponge, Buttercream, Strawberry Jam',
    allergens: 'Gluten, Dairy',
    storageInstructions: 'Refrigerate and consume within 36 hours.',
    shelfLife: '36 hours',
    averageRating: 4.88,
    reviewCount: 54,
    salesCount: 230,
    images: [
      'https://images.unsplash.com/photo-1616541823729-00fe0aacd32c?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    name: 'Rose Gold Anniversary Heart',
    slug: 'rose-gold-anniversary-heart',
    categorySlug: 'anniversary-cakes',
    shortDescription: 'Heart-shaped hazelnut praline & dark chocolate mousse entremet.',
    description: 'Crafted for romantic evenings with roasted Piedmont hazelnuts, crisp feuilletine base, and mirror-glazed rose gold finish.',
    basePrice: 1799,
    discountPrice: 1599,
    flavour: 'Hazelnut Praline',
    isEggless: false,
    isBestSeller: false,
    isFeatured: true,
    isNewArrival: false,
    ingredientsSummary: 'Piedmont Hazelnuts, Feuilletine, Dark Chocolate Mousse',
    allergens: 'Gluten, Dairy, Eggs, Tree Nuts',
    storageInstructions: 'Refrigerate at 4°C.',
    shelfLife: '48 hours',
    averageRating: 4.92,
    reviewCount: 22,
    salesCount: 78,
    images: [
      'https://images.unsplash.com/photo-1562440499-64c9a111f713?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    name: 'Assorted Luxury Cupcake Box (6 Pcs)',
    slug: 'assorted-luxury-cupcake-box',
    categorySlug: 'cupcakes',
    shortDescription: 'Six hand-piped cupcakes: Belgian Chocolate, Red Velvet & Salted Caramel.',
    description: 'Presented in our signature pastel pink ribbon box, freshly baked each morning with real butter and Belgian couverture.',
    basePrice: 749,
    discountPrice: 679,
    flavour: 'Assorted',
    isEggless: true,
    isBestSeller: true,
    isFeatured: false,
    isNewArrival: false,
    ingredientsSummary: 'Butter, Flour, Cocoa, Cream Cheese, Caramel',
    allergens: 'Gluten, Dairy',
    storageInstructions: 'Store in cool dry place or refrigerate.',
    shelfLife: '48 hours',
    averageRating: 4.82,
    reviewCount: 29,
    salesCount: 150,
    images: [
      'https://images.unsplash.com/photo-1587668178277-295251f900ce?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    name: 'Parisian Mille-Feuille & Éclair Duo',
    slug: 'parisian-mille-feuille-eclair-duo',
    categorySlug: 'pastries',
    shortDescription: 'Crisp caramelized puff pastry with Madagascar vanilla diplomat cream.',
    description: 'Classic French patisserie craftsmanship featuring caramelized inverted puff pastry and dark chocolate Valrhona éclairs.',
    basePrice: 499,
    discountPrice: null,
    flavour: 'Vanilla & Dark Chocolate',
    isEggless: false,
    isBestSeller: false,
    isFeatured: false,
    isNewArrival: true,
    ingredientsSummary: 'French Butter, Puff Pastry, Diplomat Cream, Valrhona Chocolate',
    allergens: 'Gluten, Dairy, Eggs',
    storageInstructions: 'Best consumed same day for maximum crispness.',
    shelfLife: '24 hours',
    averageRating: 4.85,
    reviewCount: 17,
    salesCount: 88,
    images: [
      'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    name: 'Alphonso Mango Mascarpone Seasonal',
    slug: 'alphonso-mango-mascarpone-seasonal',
    categorySlug: 'seasonal-special-cakes',
    shortDescription: 'Fresh Ratnagiri Alphonso mango cubes folded into light mascarpone cream.',
    description: 'A seasonal celebration of ripe Alphonso mangoes, passionfruit glaze, and cloud-like eggless vanilla sponge.',
    basePrice: 1449,
    discountPrice: 1299,
    flavour: 'Alphonso Mango',
    isEggless: true,
    isBestSeller: false,
    isFeatured: true,
    isNewArrival: true,
    ingredientsSummary: 'Alphonso Mango, Mascarpone, Passionfruit, Vanilla Sponge',
    allergens: 'Gluten, Dairy',
    storageInstructions: 'Refrigerate immediately.',
    shelfLife: '36 hours',
    averageRating: 4.94,
    reviewCount: 25,
    salesCount: 112,
    images: [
      'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=80',
    ],
  },
];

async function main() {
  console.log('Seeding Maison Crème Patisserie database...');

  // 1. Roles
  const rolesData = [
    { name: 'CUSTOMER', description: 'Standard bakery customer', permissions: ['orders:read:own', 'reviews:write'] },
    { name: 'BAKERY_STAFF', description: 'Kitchen & baking staff', permissions: ['orders:read', 'orders:update_status', 'inventory:read'] },
    { name: 'DELIVERY_PARTNER', description: 'Delivery personnel', permissions: ['deliveries:read', 'deliveries:update'] },
    { name: 'ADMIN', description: 'Bakery manager & admin', permissions: ['*'] },
    { name: 'SUPER_ADMIN', description: 'Bakery owner', permissions: ['*'] },
  ];

  for (const r of rolesData) {
    await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description, permissions: r.permissions },
      create: r,
    });
  }

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'SUPER_ADMIN' } });
  const customerRole = await prisma.role.findUniqueOrThrow({ where: { name: 'CUSTOMER' } });

  // 2. Demo Admin & Customer
  const adminHash = await bcrypt.hash('Admin@123456', 10);
  await prisma.user.upsert({
    where: { email: 'admin@maisoncreme.in' },
    update: {},
    create: {
      email: 'admin@maisoncreme.in',
      passwordHash: adminHash,
      name: 'Sneha Reddy (Owner)',
      phone: '+91 9008738206',
      roleId: adminRole.id,
      isEmailVerified: true,
      referralCode: 'MAISONADMIN',
      loyaltyPoints: 500,
    },
  });

  const customerHash = await bcrypt.hash('Customer@123456', 10);
  const demoCustomer = await prisma.user.upsert({
    where: { email: 'aria@maisoncreme.in' },
    update: {},
    create: {
      email: 'aria@maisoncreme.in',
      passwordHash: customerHash,
      name: 'Aria Sharma',
      phone: '+91 98201 55501',
      roleId: customerRole.id,
      isEmailVerified: true,
      referralCode: 'ARIA2026',
      loyaltyPoints: 250,
    },
  });

  await prisma.address.upsert({
    where: { id: 'seed-addr-aria-1' },
    update: {},
    create: {
      id: 'seed-addr-aria-1',
      userId: demoCustomer.id,
      label: 'Home',
      recipientName: 'Aria Sharma',
      phone: '+91 98201 55501',
      line1: '18 Main Road, Doddathoguru',
      line2: 'Electronic City Phase 1',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560100',
      isDefault: true,
    },
  });

  // 3. Categories (all 18)
  const categoryMap = new Map<string, string>();
  for (let i = 0; i < CATEGORIES.length; i++) {
    const cat = CATEGORIES[i];
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, imageUrl: cat.imageUrl, displayOrder: i + 1 },
      create: { ...cat, displayOrder: i + 1 },
    });
    categoryMap.set(cat.slug, saved.id);
  }

  // 4. Ingredients
  const ingredientsData = [
    { name: 'Organic Pastry Flour', category: 'Flour', unit: 'kg', currentStock: 85, lowStockThreshold: 15, costPerUnit: 65, supplierName: 'Golden Mill Co.' },
    { name: 'Caster & Raw Cane Sugar', category: 'Sugar', unit: 'kg', currentStock: 70, lowStockThreshold: 12, costPerUnit: 58, supplierName: 'PureSweet Farms' },
    { name: 'Cultured French Butter', category: 'Butter', unit: 'kg', currentStock: 42, lowStockThreshold: 10, costPerUnit: 620, supplierName: 'Normandy Dairy' },
    { name: 'Callebaut 70% Dark Chocolate', category: 'Chocolate', unit: 'kg', currentStock: 35, lowStockThreshold: 8, costPerUnit: 1150, supplierName: 'Belgian Imports Ltd.' },
    { name: 'Fresh Whipping Cream', category: 'Cream', unit: 'l', currentStock: 50, lowStockThreshold: 10, costPerUnit: 240, supplierName: 'Alpine Creamery' },
    { name: 'Free-Range Farm Eggs', category: 'Eggs', unit: 'pcs', currentStock: 360, lowStockThreshold: 60, costPerUnit: 9, supplierName: 'Meadow Farms' },
    { name: 'Seasonal Berries & Mangoes', category: 'Fruits', unit: 'kg', currentStock: 24, lowStockThreshold: 6, costPerUnit: 380, supplierName: 'Mahabaleshwar Orchards' },
    { name: 'Edible Gold Leaf & Sugar Florals', category: 'Decorative', unit: 'pcs', currentStock: 140, lowStockThreshold: 25, costPerUnit: 45, supplierName: 'Patisserie Decor Studio' },
    { name: 'Signature Pastel Ribbon Cake Boxes', category: 'Packaging', unit: 'pcs', currentStock: 220, lowStockThreshold: 40, costPerUnit: 55, supplierName: 'EcoLuxe Packaging' },
  ];

  const ingredientMap = new Map<string, string>();
  for (const ing of ingredientsData) {
    const saved = await prisma.ingredient.upsert({
      where: { name: ing.name },
      update: {},
      create: ing,
    });
    ingredientMap.set(ing.name, saved.id);
  }

  // 5. Products, Images, Variants & Recipes
  for (const p of PRODUCTS) {
    const categoryId = categoryMap.get(p.categorySlug);
    if (!categoryId) continue;

    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        shortDescription: p.shortDescription,
        description: p.description,
        basePrice: p.basePrice,
        discountPrice: p.discountPrice,
        isBestSeller: p.isBestSeller,
        isFeatured: p.isFeatured,
        isNewArrival: p.isNewArrival,
      },
      create: {
        name: p.name,
        slug: p.slug,
        categoryId,
        shortDescription: p.shortDescription,
        description: p.description,
        basePrice: p.basePrice,
        discountPrice: p.discountPrice,
        flavour: p.flavour,
        isEggless: p.isEggless,
        isBestSeller: p.isBestSeller,
        isFeatured: p.isFeatured,
        isNewArrival: p.isNewArrival,
        ingredientsSummary: p.ingredientsSummary,
        allergens: p.allergens,
        storageInstructions: p.storageInstructions,
        shelfLife: p.shelfLife,
        averageRating: p.averageRating,
        reviewCount: p.reviewCount,
        salesCount: p.salesCount,
      },
    });

    const existingImages = await prisma.productImage.count({ where: { productId: product.id } });
    if (existingImages === 0) {
      await prisma.productImage.createMany({
        data: p.images.map((url, idx) => ({
          productId: product.id,
          url,
          altText: p.name,
          sortOrder: idx,
        })),
      });
    }

    const existingVariants = await prisma.productVariant.count({ where: { productId: product.id } });
    if (existingVariants === 0) {
      await prisma.productVariant.createMany({
        data: [
          {
            productId: product.id,
            sku: `${p.slug.toUpperCase().slice(0, 12)}-500G`,
            weightLabel: '500g',
            weightGrams: 500,
            flavour: p.flavour,
            price: p.basePrice,
            discountPrice: p.discountPrice,
            stockQuantity: 25,
          },
          {
            productId: product.id,
            sku: `${p.slug.toUpperCase().slice(0, 12)}-1KG`,
            weightLabel: '1kg',
            weightGrams: 1000,
            flavour: p.flavour,
            price: Math.round(p.basePrice * 1.85),
            discountPrice: p.discountPrice ? Math.round(p.discountPrice * 1.85) : null,
            stockQuantity: 18,
          },
          {
            productId: product.id,
            sku: `${p.slug.toUpperCase().slice(0, 12)}-2KG`,
            weightLabel: '2kg',
            weightGrams: 2000,
            flavour: p.flavour,
            price: Math.round(p.basePrice * 3.5),
            discountPrice: p.discountPrice ? Math.round(p.discountPrice * 3.5) : null,
            stockQuantity: 10,
          },
        ],
      });
    }

    // Link base recipe for automatic inventory deduction
    const flourId = ingredientMap.get('Organic Pastry Flour');
    const sugarId = ingredientMap.get('Caster & Raw Cane Sugar');
    const boxId = ingredientMap.get('Signature Pastel Ribbon Cake Boxes');
    if (flourId && sugarId && boxId) {
      for (const [ingId, qty] of [
        [flourId, 0.25],
        [sugarId, 0.2],
        [boxId, 1],
      ] as const) {
        await prisma.recipe.upsert({
          where: { productId_ingredientId: { productId: product.id, ingredientId: ingId } },
          update: {},
          create: { productId: product.id, ingredientId: ingId, quantityPerUnit: qty },
        });
      }
    }
  }

  // 6. Delivery Slots
  const slotsCount = await prisma.deliverySlot.count();
  if (slotsCount === 0) {
    await prisma.deliverySlot.createMany({
      data: [
        { label: 'Morning (9:00 AM - 12:00 PM)', startHour: 9, endHour: 12, cutoffHoursBefore: 3, maxOrdersPerSlot: 20, extraCharge: 0 },
        { label: 'Afternoon (12:00 PM - 3:00 PM)', startHour: 12, endHour: 15, cutoffHoursBefore: 3, maxOrdersPerSlot: 25, extraCharge: 0 },
        { label: 'Evening (4:00 PM - 7:00 PM)', startHour: 16, endHour: 19, cutoffHoursBefore: 3, maxOrdersPerSlot: 30, extraCharge: 0 },
        { label: 'Midnight Celebration (11:00 PM - 11:59 PM)', startHour: 23, endHour: 24, cutoffHoursBefore: 5, maxOrdersPerSlot: 10, extraCharge: 199 },
      ],
    });
  }

  // 7. Coupons
  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  const coupons = [
    {
      code: 'WELCOME15',
      description: '15% off on your first artisanal cake order (up to ₹400)',
      discountType: 'PERCENTAGE',
      discountValue: 15,
      minOrderAmount: 500,
      maxDiscountAmount: 400,
      isFirstOrderOnly: true,
      expiresAt: nextYear,
    },
    {
      code: 'SWEET10',
      description: '10% off on orders above ₹1,000',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderAmount: 1000,
      maxDiscountAmount: 500,
      isFirstOrderOnly: false,
      expiresAt: nextYear,
    },
    {
      code: 'FESTIVE250',
      description: 'Flat ₹250 off on celebration cakes above ₹1,800',
      discountType: 'FIXED',
      discountValue: 250,
      minOrderAmount: 1800,
      maxDiscountAmount: 250,
      isFirstOrderOnly: false,
      expiresAt: nextYear,
    },
  ];

  for (const c of coupons) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: {},
      create: c,
    });
  }

  // 8. Bakery Settings
  await prisma.bakerySettings.upsert({
    where: { id: 'default' },
    update: {
      bakeryName: 'Taste My Cake',
      supportEmail: 'cakeberry963@gmail.com',
      supportPhone: '+91 9008738206',
      address: 'G-01, Sai Avenue, Near Narsimha Swami Temple, 1st-A Cross, Green House Layout, Doddathoguru, Electronic City Phase 1, Bangalore 560100',
      serviceablePincodes: ['560100', '560068', '560099', '560076', '560034', '560001'],
    },
    create: {
      id: 'default',
      bakeryName: 'Taste My Cake',
      tagline: 'Artisanal Luxury Cakes & Patisserie',
      announcementText: 'Free Delivery on orders above ₹1,499 • Use WELCOME15 for 15% off your first cake',
      supportEmail: 'cakeberry963@gmail.com',
      supportPhone: '+91 9008738206',
      address: 'G-01, Sai Avenue, Near Narsimha Swami Temple, 1st-A Cross, Green House Layout, Doddathoguru, Electronic City Phase 1, Bangalore 560100',
      serviceablePincodes: ['560100', '560068', '560099', '560076', '560034', '560001'],
    },
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
