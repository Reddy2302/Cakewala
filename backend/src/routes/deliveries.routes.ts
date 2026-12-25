import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';

export const deliveriesRouter = Router();

deliveriesRouter.get('/slots', async (req, res, next) => {
  try {
    const dateParam = String(req.query.date || new Date().toISOString().slice(0, 10));
    const settings = await prisma.bakerySettings.findUnique({ where: { id: 'default' } });
    const closedDates = (settings?.closedDates as string[]) || [];
    if (closedDates.includes(dateParam)) {
      return res.json({ success: true, closed: true, slots: [] });
    }

    const slots = await prisma.deliverySlot.findMany({
      where: { isActive: true },
      orderBy: { startHour: 'asc' },
    });
    res.json({ success: true, closed: false, slots });
  } catch (err) {
    next(err);
  }
});

deliveriesRouter.get('/check-pincode/:pincode', async (req, res, next) => {
  try {
    const settings = await prisma.bakerySettings.findUnique({ where: { id: 'default' } });
    const list = (settings?.serviceablePincodes as string[]) || [];
    const serviceable = list.length === 0 || list.includes(req.params.pincode);
    res.json({
      success: true,
      serviceable,
      baseDeliveryCharge: Number(settings?.baseDeliveryCharge ?? 99),
      freeDeliveryThreshold: Number(settings?.freeDeliveryThreshold ?? 1499),
    });
  } catch (err) {
    next(err);
  }
});

deliveriesRouter.get(
  '/',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN', 'DELIVERY_PARTNER'),
  async (_req, res, next) => {
    try {
      const deliveries = await prisma.delivery.findMany({
        orderBy: { scheduledDate: 'asc' },
        include: {
          order: { select: { orderNumber: true, status: true, shippingSnapshot: true, totalAmount: true } },
          slot: true,
        },
        take: 100,
      });
      res.json({ success: true, deliveries });
    } catch (err) {
      next(err);
    }
  }
);

deliveriesRouter.patch(
  '/:id',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN', 'DELIVERY_PARTNER'),
  validateBody(
    z.object({
      status: z.enum(['SCHEDULED', 'ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED']).optional(),
      partnerName: z.string().optional(),
      partnerPhone: z.string().optional(),
      trackingNotes: z.string().optional(),
    })
  ),
  async (req, res, next) => {
    try {
      const delivery = await prisma.delivery.update({
        where: { id: String(req.params.id) },
        data: {
          ...req.body,
          deliveredAt: req.body.status === 'DELIVERED' ? new Date() : undefined,
        },
      });
      res.json({ success: true, delivery });
    } catch (err) {
      next(err);
    }
  }
);
