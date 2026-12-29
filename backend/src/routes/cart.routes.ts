import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';

export const cartRouter = Router();

// Get user cart
cartRouter.get('/cart', authenticate, async (req, res, next) => {
  try {
    let cart = await prisma.cart.findUnique({
      where: { userId: req.user!.userId },
      include: {
        items: {
          include: {
            product: { include: { images: { take: 1, orderBy: { sortOrder: 'asc' } } } },
            variant: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: req.user!.userId },
        include: { items: { include: { product: { include: { images: true } }, variant: true } } },
      });
    }
    res.json({ success: true, cart });
  } catch (err) {
    next(err);
  }
});

// Add item to cart
cartRouter.post(
  '/cart/items',
  authenticate,
  validateBody(
    z.object({
      productId: z.string(),
      variantId: z.string().optional().nullable(),
      quantity: z.number().int().min(1).max(20).default(1),
      unitPrice: z.number().positive(),
      customCakePayload: z.record(z.unknown()).optional(),
    })
  ),
  async (req, res, next) => {
    try {
      let cart = await prisma.cart.findUnique({ where: { userId: req.user!.userId } });
      if (!cart) {
        cart = await prisma.cart.create({ data: { userId: req.user!.userId } });
      }

      if (!req.body.customCakePayload) {
        const existing = await prisma.cartItem.findFirst({
          where: {
            cartId: cart.id,
            productId: req.body.productId,
            variantId: req.body.variantId || null,
            customCakePayload: { equals: null as unknown as undefined },
          },
        });
        if (existing) {
          const updated = await prisma.cartItem.update({
            where: { id: existing.id },
            data: { quantity: existing.quantity + req.body.quantity },
          });
          return res.json({ success: true, item: updated });
        }
      }

      const item = await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: req.body.productId,
          variantId: req.body.variantId || null,
          quantity: req.body.quantity,
          unitPrice: req.body.unitPrice,
          customCakePayload: req.body.customCakePayload,
        },
      });
      res.status(201).json({ success: true, item });
    } catch (err) {
      next(err);
    }
  }
);

cartRouter.patch(
  '/cart/items/:id',
  authenticate,
  validateBody(z.object({ quantity: z.number().int().min(1).max(20) })),
  async (req, res, next) => {
    try {
      const item = await prisma.cartItem.update({
        where: { id: String(req.params.id) },
        data: { quantity: req.body.quantity },
      });
      res.json({ success: true, item });
    } catch (err) {
      next(err);
    }
  }
);

cartRouter.delete('/cart/items/:id', authenticate, async (req, res, next) => {
  try {
    await prisma.cartItem.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Wishlist
cartRouter.get('/wishlist', authenticate, async (req, res, next) => {
  try {
    let wishlist = await prisma.wishlist.findUnique({
      where: { userId: req.user!.userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { take: 1, orderBy: { sortOrder: 'asc' } },
                variants: { take: 1 },
              },
            },
          },
        },
      },
    });
    if (!wishlist) {
      wishlist = await prisma.wishlist.create({
        data: { userId: req.user!.userId },
        include: { items: { include: { product: { include: { images: true, variants: true } } } } },
      });
    }
    res.json({ success: true, wishlist });
  } catch (err) {
    next(err);
  }
});

cartRouter.post('/wishlist/toggle', authenticate, validateBody(z.object({ productId: z.string() })), async (req, res, next) => {
  try {
    let wishlist = await prisma.wishlist.findUnique({ where: { userId: req.user!.userId } });
    if (!wishlist) wishlist = await prisma.wishlist.create({ data: { userId: req.user!.userId } });

    const existing = await prisma.wishlistItem.findUnique({
      where: { wishlistId_productId: { wishlistId: wishlist.id, productId: req.body.productId } },
    });

    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      return res.json({ success: true, saved: false });
    }

    await prisma.wishlistItem.create({
      data: { wishlistId: wishlist.id, productId: req.body.productId },
    });
    res.json({ success: true, saved: true });
  } catch (err) {
    next(err);
  }
});
