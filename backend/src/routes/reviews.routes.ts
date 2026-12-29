import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { AppError } from '../utils/errors.js';

export const reviewsRouter = Router();

reviewsRouter.get('/public', async (_req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { isApproved: true },
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: {
        user: { select: { name: true } },
        product: { select: { name: true, slug: true } },
      },
    });
    res.json({ success: true, reviews });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.post(
  '/',
  authenticate,
  validateBody(
    z.object({
      productId: z.string(),
      rating: z.number().int().min(1).max(5),
      title: z.string().max(120).optional(),
      comment: z.string().min(5).max(1000),
      photos: z.array(z.string().url()).max(4).optional(),
    })
  ),
  async (req, res, next) => {
    try {
      const purchased = await prisma.orderItem.findFirst({
        where: {
          productId: req.body.productId,
          order: { userId: req.user!.userId, status: { not: 'CANCELLED' } },
        },
      });
      if (!purchased) {
        throw new AppError('Only verified purchasers can review this cake', 403, 'PURCHASE_REQUIRED');
      }

      const review = await prisma.review.upsert({
        where: { productId_userId: { productId: req.body.productId, userId: req.user!.userId } },
        update: {
          rating: req.body.rating,
          title: req.body.title,
          comment: req.body.comment,
          photos: req.body.photos || [],
        },
        create: {
          productId: req.body.productId,
          userId: req.user!.userId,
          rating: req.body.rating,
          title: req.body.title,
          comment: req.body.comment,
          photos: req.body.photos || [],
          isVerifiedPurchase: true,
        },
      });

      const stats = await prisma.review.aggregate({
        where: { productId: req.body.productId, isApproved: true },
        _avg: { rating: true },
        _count: { id: true },
      });

      await prisma.product.update({
        where: { id: req.body.productId },
        data: {
          averageRating: stats._avg.rating || 0,
          reviewCount: stats._count.id,
        },
      });

      res.status(201).json({ success: true, review });
    } catch (err) {
      next(err);
    }
  }
);

reviewsRouter.get('/my', authenticate, async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { userId: req.user!.userId },
      include: { product: { select: { name: true, slug: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, reviews });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.get('/admin', authenticate, authorize('ADMIN', 'SUPER_ADMIN'), async (_req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      include: {
        user: { select: { name: true, email: true } },
        product: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, reviews });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.patch('/:id/moderate', authenticate, authorize('ADMIN', 'SUPER_ADMIN'), async (req, res, next) => {
  try {
    const review = await prisma.review.update({
      where: { id: String(req.params.id) },
      data: { isApproved: Boolean(req.body.isApproved), isReported: false },
    });
    res.json({ success: true, review });
  } catch (err) {
    next(err);
  }
});
