import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { NotFoundError } from '../utils/errors.js';

export const catalogRouter = Router();

// Categories
catalogRouter.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
      include: { _count: { select: { products: true } } },
    });
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
});

catalogRouter.post(
  '/categories',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  validateBody(
    z.object({
      name: z.string().min(2).max(80),
      slug: z.string().min(2).max(80),
      description: z.string().optional(),
      imageUrl: z.string().url().optional(),
      displayOrder: z.number().int().optional(),
    })
  ),
  async (req, res, next) => {
    try {
      const category = await prisma.category.create({ data: req.body });
      res.status(201).json({ success: true, category });
    } catch (err) {
      next(err);
    }
  }
);

// Search suggestions
catalogRouter.get('/search/suggestions', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json({ success: true, suggestions: [] });

    const products = await prisma.product.findMany({
      where: {
        isAvailable: true,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { flavour: { contains: q, mode: 'insensitive' } },
          { category: { name: { contains: q, mode: 'insensitive' } } },
        ],
      },
      select: {
        id: true,
        name: true,
        slug: true,
        basePrice: true,
        discountPrice: true,
        flavour: true,
        images: { take: 1, orderBy: { sortOrder: 'asc' }, select: { url: true } },
      },
      take: 6,
    });
    res.json({ success: true, suggestions: products });
  } catch (err) {
    next(err);
  }
});

// Products listing with filtering, sorting & pagination
catalogRouter.get('/products', async (req, res, next) => {
  try {
    const {
      category,
      flavour,
      eggless,
      minPrice,
      maxPrice,
      minRating,
      weight,
      available,
      bestSeller,
      featured,
      newArrival,
      q,
      sort = 'popular',
      page = '1',
      limit = '12',
    } = req.query as Record<string, string | undefined>;

    const where: Prisma.ProductWhereInput = {};
    if (available !== 'false') where.isAvailable = true;
    if (category) where.category = { slug: category };
    if (flavour) where.flavour = { contains: flavour, mode: 'insensitive' };
    if (eggless === 'true') where.isEggless = true;
    if (eggless === 'false') where.isEggless = false;
    if (bestSeller === 'true') where.isBestSeller = true;
    if (featured === 'true') where.isFeatured = true;
    if (newArrival === 'true') where.isNewArrival = true;
    if (minRating) where.averageRating = { gte: Number(minRating) };
    if (minPrice || maxPrice) {
      where.basePrice = {
        gte: minPrice ? Number(minPrice) : undefined,
        lte: maxPrice ? Number(maxPrice) : undefined,
      };
    }
    if (weight) {
      where.variants = { some: { weightLabel: { contains: weight, mode: 'insensitive' } } };
    }
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { shortDescription: { contains: q, mode: 'insensitive' } },
        { flavour: { contains: q, mode: 'insensitive' } },
      ];
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput[] = [{ salesCount: 'desc' }];
    if (sort === 'price_asc') orderBy = [{ basePrice: 'asc' }];
    else if (sort === 'price_desc') orderBy = [{ basePrice: 'desc' }];
    else if (sort === 'newest') orderBy = [{ createdAt: 'desc' }];
    else if (sort === 'rating') orderBy = [{ averageRating: 'desc' }];

    const pageNum = Math.max(1, Number(page) || 1);
    const take = Math.min(50, Math.max(1, Number(limit) || 12));
    const skip = (pageNum - 1) * take;

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: 'asc' } },
          variants: { orderBy: { weightGrams: 'asc' } },
        },
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
      success: true,
      products,
      pagination: { page: pageNum, limit: take, total, pages: Math.ceil(total / take) },
    });
  } catch (err) {
    next(err);
  }
});

// Product details by slug
catalogRouter.get('/products/:slug', async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { slug: req.params.slug },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { orderBy: { weightGrams: 'asc' } },
        reviews: {
          where: { isApproved: true },
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { name: true, avatarUrl: true } } },
        },
      },
    });
    if (!product) throw new NotFoundError('Cake not found');

    const [related, frequentlyBought] = await Promise.all([
      prisma.product.findMany({
        where: { categoryId: product.categoryId, id: { not: product.id }, isAvailable: true },
        include: { images: { take: 1, orderBy: { sortOrder: 'asc' } }, variants: { take: 1 } },
        take: 4,
      }),
      prisma.product.findMany({
        where: {
          id: { not: product.id },
          isAvailable: true,
          category: { slug: { in: ['cupcakes', 'pastries', 'bento-cakes'] } },
        },
        include: { images: { take: 1, orderBy: { sortOrder: 'asc' } }, variants: { take: 1 } },
        take: 3,
      }),
    ]);

    res.json({ success: true, product, related, frequentlyBought });
  } catch (err) {
    next(err);
  }
});

// Custom cake dynamic price calculation
catalogRouter.post(
  '/products/custom/calculate-price',
  validateBody(
    z.object({
      weightLabel: z.enum(['500g', '1kg', '1.5kg', '2kg', '3kg']),
      flavour: z.string(),
      shape: z.string(),
      designStyle: z.string(),
      creamType: z.string(),
      filling: z.string(),
      isEggless: z.boolean().default(false),
    })
  ),
  async (req, res) => {
    const weightMap: Record<string, number> = {
      '500g': 999,
      '1kg': 1799,
      '1.5kg': 2599,
      '2kg': 3399,
      '3kg': 4999,
    };
    let price = weightMap[req.body.weightLabel] || 1799;
    if (req.body.designStyle.toLowerCase().includes('fondant')) price += 600;
    if (req.body.designStyle.toLowerCase().includes('tier')) price += 850;
    if (req.body.creamType.toLowerCase().includes('swiss') || req.body.creamType.toLowerCase().includes('ganache')) {
      price += 250;
    }
    if (req.body.filling.toLowerCase().includes('praline') || req.body.filling.toLowerCase().includes('berry')) {
      price += 200;
    }
    if (req.body.isEggless) price += 100;

    res.json({ success: true, calculatedPrice: price });
  }
);

// Admin Create/Update/Delete product
const productSchema = z.object({
  name: z.string().min(2).max(150),
  slug: z.string().min(2).max(150),
  shortDescription: z.string().min(5).max(300),
  description: z.string().min(10),
  categoryId: z.string(),
  basePrice: z.number().positive(),
  discountPrice: z.number().positive().nullable().optional(),
  flavour: z.string().min(2),
  isEggless: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
  ingredientsSummary: z.string().optional(),
  allergens: z.string().optional(),
  storageInstructions: z.string().optional(),
  shelfLife: z.string().optional(),
  imageUrls: z.array(z.string().url()).optional(),
});

catalogRouter.post(
  '/products',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  validateBody(productSchema),
  async (req, res, next) => {
    try {
      const { imageUrls, ...data } = req.body;
      const product = await prisma.product.create({
        data: {
          ...data,
          images: imageUrls?.length
            ? { create: imageUrls.map((url: string, idx: number) => ({ url, sortOrder: idx, altText: data.name })) }
            : undefined,
          variants: {
            create: [
              {
                sku: `${data.slug.toUpperCase().slice(0, 10)}-500G-${Date.now().toString().slice(-4)}`,
                weightLabel: '500g',
                weightGrams: 500,
                flavour: data.flavour,
                price: data.basePrice,
                discountPrice: data.discountPrice ?? undefined,
                stockQuantity: 25,
              },
              {
                sku: `${data.slug.toUpperCase().slice(0, 10)}-1KG-${Date.now().toString().slice(-4)}`,
                weightLabel: '1kg',
                weightGrams: 1000,
                flavour: data.flavour,
                price: Math.round(data.basePrice * 1.85),
                discountPrice: data.discountPrice ? Math.round(data.discountPrice * 1.85) : undefined,
                stockQuantity: 15,
              },
            ],
          },
        },
        include: { images: true, variants: true, category: true },
      });
      res.status(201).json({ success: true, product });
    } catch (err) {
      next(err);
    }
  }
);

catalogRouter.put(
  '/products/:id',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  async (req, res, next) => {
    try {
      const product = await prisma.product.update({
        where: { id: String(req.params.id) },
        data: req.body,
        include: { images: true, variants: true, category: true },
      });
      res.json({ success: true, product });
    } catch (err) {
      next(err);
    }
  }
);

catalogRouter.delete(
  '/products/:id',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  async (req, res, next) => {
    try {
      await prisma.product.delete({ where: { id: String(req.params.id) } });
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);
