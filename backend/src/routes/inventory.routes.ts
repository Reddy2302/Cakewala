import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';

export const inventoryRouter = Router();

inventoryRouter.use(authenticate, authorize('ADMIN', 'SUPER_ADMIN', 'BAKERY_STAFF'));

inventoryRouter.get('/ingredients', async (_req, res, next) => {
  try {
    const ingredients = await prisma.ingredient.findMany({
      orderBy: { name: 'asc' },
      include: {
        transactions: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });
    const lowStock = ingredients.filter((i) => Number(i.currentStock) <= Number(i.lowStockThreshold));
    res.json({ success: true, ingredients, lowStockCount: lowStock.length });
  } catch (err) {
    next(err);
  }
});

inventoryRouter.post(
  '/ingredients',
  validateBody(
    z.object({
      name: z.string().min(2),
      category: z.string().min(2),
      unit: z.string().min(1),
      currentStock: z.number().min(0),
      lowStockThreshold: z.number().min(0),
      costPerUnit: z.number().min(0),
      supplierName: z.string().optional(),
      supplierContact: z.string().optional(),
      expiryDate: z.string().datetime().optional().nullable(),
    })
  ),
  async (req, res, next) => {
    try {
      const ingredient = await prisma.ingredient.create({
        data: {
          ...req.body,
          expiryDate: req.body.expiryDate ? new Date(req.body.expiryDate) : null,
        },
      });
      res.status(201).json({ success: true, ingredient });
    } catch (err) {
      next(err);
    }
  }
);

inventoryRouter.post(
  '/ingredients/:id/adjust',
  validateBody(
    z.object({
      type: z.enum(['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT', 'EXPIRED']),
      quantity: z.number().positive(),
      reason: z.string().min(2),
    })
  ),
  async (req, res, next) => {
    try {
      const delta = req.body.type === 'STOCK_IN' ? req.body.quantity : -req.body.quantity;
      const ingredientId = String(req.params.id);
      const [ingredient] = await prisma.$transaction([
        prisma.ingredient.update({
          where: { id: ingredientId },
          data: { currentStock: { increment: delta } },
        }),
        prisma.inventoryTransaction.create({
          data: {
            ingredientId,
            type: req.body.type,
            quantity: delta,
            reason: req.body.reason,
            performedBy: req.user!.userId,
          },
        }),
      ]);
      res.json({ success: true, ingredient });
    } catch (err) {
      next(err);
    }
  }
);
