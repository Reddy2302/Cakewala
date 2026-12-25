import { Router } from 'express';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { AppError, NotFoundError } from '../utils/errors.js';
import { deductIngredientsForOrder } from '../services/inventory.service.js';
import { sendOrderConfirmationEmail, sendOrderStatusEmail } from '../services/email.service.js';
import { logAudit } from '../services/audit.service.js';

export const ordersRouter = Router();

const razorpay =
  env.razorpayKeyId && env.razorpayKeySecret
    ? new Razorpay({ key_id: env.razorpayKeyId, key_secret: env.razorpayKeySecret })
    : null;

const createOrderSchema = z.object({
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(8),
  addressId: z.string().optional(),
  shippingAddress: z.object({
    recipientName: z.string().min(2),
    phone: z.string().min(8),
    line1: z.string().min(3),
    line2: z.string().optional(),
    landmark: z.string().optional(),
    city: z.string().min(2),
    state: z.string().min(2),
    pincode: z.string().regex(/^\d{6}$/),
  }),
  deliveryDate: z.string(),
  deliverySlotId: z.string(),
  paymentProvider: z.enum(['RAZORPAY', 'COD']),
  couponCode: z.string().optional(),
  redeemLoyaltyPoints: z.number().int().min(0).default(0),
  specialNotes: z.string().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.string(),
        variantId: z.string().optional().nullable(),
        quantity: z.number().int().min(1).max(20),
        customCake: z
          .object({
            flavour: z.string(),
            weightLabel: z.string(),
            shape: z.string(),
            designStyle: z.string(),
            colourPalette: z.string(),
            isEggless: z.boolean(),
            creamType: z.string(),
            filling: z.string(),
            cakeMessage: z.string().optional(),
            referenceImageUrl: z.string().optional(),
            calculatedPrice: z.number().positive(),
          })
          .optional(),
      })
    )
    .min(1),
});

ordersRouter.post('/', optionalAuthenticate, validateBody(createOrderSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createOrderSchema>;
    const settings = await prisma.bakerySettings.findUnique({ where: { id: 'default' } });

    // Validate pincode serviceability
    const serviceable = (settings?.serviceablePincodes as string[]) || [];
    if (serviceable.length > 0 && !serviceable.includes(body.shippingAddress.pincode)) {
      throw new AppError(
        `Sorry, we do not deliver to pincode ${body.shippingAddress.pincode} yet.`,
        400,
        'PINCODE_UNSERVICEABLE'
      );
    }

    // Validate closed dates
    const closedDates = (settings?.closedDates as string[]) || [];
    const dateOnly = body.deliveryDate.slice(0, 10);
    if (closedDates.includes(dateOnly)) {
      throw new AppError('The bakery is closed on the selected delivery date.', 400, 'BAKERY_CLOSED');
    }

    const slot = await prisma.deliverySlot.findUnique({ where: { id: body.deliverySlotId } });
    if (!slot || !slot.isActive) {
      throw new AppError('Selected delivery slot is unavailable', 400, 'SLOT_UNAVAILABLE');
    }

    // Compute subtotal securely on backend
    let subtotal = 0;
    const resolvedItems: Array<{
      productId: string;
      variantId: string | null;
      productName: string;
      variantLabel: string | null;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
      customCake?: z.infer<typeof createOrderSchema>['items'][number]['customCake'];
    }> = [];

    for (const item of body.items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        include: { variants: true },
      });
      if (!product || !product.isAvailable) {
        throw new AppError('One or more products are unavailable', 400, 'PRODUCT_UNAVAILABLE');
      }

      let unitPrice = Number(product.discountPrice ?? product.basePrice);
      let variantLabel: string | null = null;
      if (item.variantId) {
        const variant = product.variants.find((v) => v.id === item.variantId);
        if (variant) {
          unitPrice = Number(variant.discountPrice ?? variant.price);
          variantLabel = variant.weightLabel;
        }
      }
      if (item.customCake) {
        unitPrice = item.customCake.calculatedPrice;
        variantLabel = `Custom (${item.customCake.weightLabel})`;
      }

      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;
      resolvedItems.push({
        productId: product.id,
        variantId: item.variantId || null,
        productName: product.name,
        variantLabel,
        quantity: item.quantity,
        unitPrice,
        totalPrice: lineTotal,
        customCake: item.customCake,
      });
    }

    const minOrder = Number(settings?.minOrderAmount ?? 399);
    if (subtotal < minOrder) {
      throw new AppError(`Minimum order amount is ₹${minOrder}`, 400, 'MIN_ORDER_AMOUNT');
    }

    // Coupon calculation
    let discountAmount = 0;
    let couponId: string | null = null;
    if (body.couponCode) {
      const coupon = await prisma.coupon.findUnique({ where: { code: body.couponCode.toUpperCase().trim() } });
      const now = new Date();
      if (coupon && coupon.isActive && coupon.startsAt <= now && coupon.expiresAt > now) {
        if (subtotal >= Number(coupon.minOrderAmount)) {
          discountAmount =
            coupon.discountType === 'PERCENTAGE'
              ? (subtotal * Number(coupon.discountValue)) / 100
              : Number(coupon.discountValue);
          if (coupon.maxDiscountAmount) {
            discountAmount = Math.min(discountAmount, Number(coupon.maxDiscountAmount));
          }
          discountAmount = Math.round(discountAmount * 100) / 100;
          couponId = coupon.id;
        }
      }
    }

    // Loyalty discount
    let loyaltyDiscount = 0;
    if (req.user && body.redeemLoyaltyPoints > 0) {
      const u = await prisma.user.findUnique({ where: { id: req.user.userId } });
      if (u && u.loyaltyPoints >= body.redeemLoyaltyPoints) {
        loyaltyDiscount = Math.min(body.redeemLoyaltyPoints, Math.floor(subtotal * 0.2));
      }
    }

    const taxRate = Number(settings?.taxPercentage ?? 5);
    const taxable = Math.max(0, subtotal - discountAmount - loyaltyDiscount);
    const taxAmount = Math.round(((taxable * taxRate) / 100) * 100) / 100;

    const freeThreshold = Number(settings?.freeDeliveryThreshold ?? 1499);
    const baseDelivery = Number(settings?.baseDeliveryCharge ?? 99);
    const deliveryCharge = (subtotal >= freeThreshold ? 0 : baseDelivery) + Number(slot.extraCharge);
    const totalAmount = Math.round((taxable + taxAmount + deliveryCharge) * 100) / 100;

    const orderNumber = `MC-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const initialStatus = body.paymentProvider === 'COD' ? 'CONFIRMED' : 'PENDING';

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          userId: req.user?.userId || null,
          guestEmail: req.user ? null : body.customerEmail,
          guestName: req.user ? null : body.customerName,
          guestPhone: req.user ? null : body.customerPhone,
          addressId: body.addressId || null,
          shippingSnapshot: body.shippingAddress,
          status: initialStatus,
          statusHistory: [{ status: initialStatus, timestamp: new Date().toISOString(), note: 'Order created' }],
          subtotal,
          taxAmount,
          deliveryCharge,
          discountAmount,
          loyaltyDiscount,
          totalAmount,
          couponCode: body.couponCode?.toUpperCase() || null,
          specialNotes: body.specialNotes,
          items: {
            create: resolvedItems.map((ri) => ({
              productId: ri.productId,
              variantId: ri.variantId,
              productName: ri.productName,
              variantLabel: ri.variantLabel,
              quantity: ri.quantity,
              unitPrice: ri.unitPrice,
              totalPrice: ri.totalPrice,
              customCakeDetail: ri.customCake
                ? {
                    create: {
                      ...ri.customCake,
                      requestedDate: new Date(body.deliveryDate),
                      requestedSlot: slot.label,
                    },
                  }
                : undefined,
            })),
          },
          delivery: {
            create: {
              slotId: slot.id,
              scheduledDate: new Date(body.deliveryDate),
              pincode: body.shippingAddress.pincode,
              status: 'SCHEDULED',
            },
          },
        },
        include: { items: { include: { customCakeDetail: true } }, delivery: { include: { slot: true } } },
      });

      if (couponId) {
        await tx.coupon.update({ where: { id: couponId }, data: { usedCount: { increment: 1 } } });
        await tx.couponUsage.create({
          data: {
            couponId,
            userId: req.user?.userId || null,
            orderId: created.id,
            discount: discountAmount,
          },
        });
      }

      if (req.user && loyaltyDiscount > 0) {
        await tx.user.update({
          where: { id: req.user.userId },
          data: { loyaltyPoints: { decrement: loyaltyDiscount } },
        });
        await tx.loyaltyTransaction.create({
          data: {
            userId: req.user.userId,
            points: -loyaltyDiscount,
            type: 'ORDER_REDEEM',
            description: `Redeemed on order ${orderNumber}`,
            orderId: created.id,
          },
        });
      }

      return created;
    });

    // Payment creation
    let razorpayOrderPayload: { id: string; amount: number; currency: string; keyId: string } | null = null;
    if (body.paymentProvider === 'RAZORPAY') {
      const amountPaise = Math.round(totalAmount * 100);
      let rzpOrderId = `order_sim_${crypto.randomBytes(6).toString('hex')}`;
      if (razorpay) {
        const rzpOrder = await razorpay.orders.create({
          amount: amountPaise,
          currency: 'INR',
          receipt: order.orderNumber,
        });
        rzpOrderId = rzpOrder.id;
      }

      await prisma.payment.create({
        data: {
          orderId: order.id,
          provider: 'RAZORPAY',
          razorpayOrderId: rzpOrderId,
          amount: totalAmount,
          currency: 'INR',
          status: 'INITIATED',
        },
      });
      razorpayOrderPayload = {
        id: rzpOrderId,
        amount: amountPaise,
        currency: 'INR',
        keyId: env.razorpayKeyId || 'rzp_test_placeholder',
      };
    } else {
      await prisma.payment.create({
        data: {
          orderId: order.id,
          provider: 'COD',
          method: 'COD',
          amount: totalAmount,
          currency: 'INR',
          status: 'COD_PENDING',
        },
      });
      await deductIngredientsForOrder(order.id, 'COD_ORDER');
      await sendOrderConfirmationEmail(body.customerEmail, order.orderNumber, String(totalAmount), body.customerName);
    }

    // Clear user's persistent cart if logged in
    if (req.user) {
      await prisma.cartItem.deleteMany({ where: { cart: { userId: req.user.userId } } });
    }

    res.status(201).json({
      success: true,
      order,
      razorpay: razorpayOrderPayload,
    });
  } catch (err) {
    next(err);
  }
});

// Verify Razorpay payment signature (never trust frontend-only status)
ordersRouter.post(
  '/payments/verify',
  validateBody(
    z.object({
      orderId: z.string(),
      razorpay_order_id: z.string(),
      razorpay_payment_id: z.string(),
      razorpay_signature: z.string(),
      method: z.string().optional(),
    })
  ),
  async (req, res, next) => {
    try {
      const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature, method } = req.body;
      const payment = await prisma.payment.findFirst({
        where: { orderId, razorpayOrderId: razorpay_order_id },
        include: { order: { include: { user: true } } },
      });
      if (!payment) throw new NotFoundError('Payment record not found');
      if (payment.status === 'PAID') {
        return res.json({ success: true, message: 'Payment already verified', order: payment.order });
      }

      if (env.razorpayKeySecret) {
        const expected = crypto
          .createHmac('sha256', env.razorpayKeySecret)
          .update(`${razorpay_order_id}|${razorpay_payment_id}`)
          .digest('hex');
        if (expected !== razorpay_signature) {
          await prisma.payment.update({
            where: { id: payment.id },
            data: { status: 'FAILED', failureReason: 'Signature mismatch' },
          });
          throw new AppError('Payment signature verification failed', 400, 'INVALID_SIGNATURE');
        }
      }

      const updatedOrder = await prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            razorpayPaymentId: razorpay_payment_id,
            razorpaySignature: razorpay_signature,
            method: method || 'UPI',
            status: 'PAID',
          },
        });

        const history = (payment.order.statusHistory as any[]) || [];
        return tx.order.update({
          where: { id: orderId },
          data: {
            status: 'PAYMENT_COMPLETED',
            statusHistory: [
              ...history,
              { status: 'PAYMENT_COMPLETED', timestamp: new Date().toISOString(), note: 'Razorpay payment verified' },
            ] as any,
          },
        });
      });

      await deductIngredientsForOrder(orderId, 'RAZORPAY_VERIFY');
      const email = payment.order.user?.email || payment.order.guestEmail;
      const name = payment.order.user?.name || payment.order.guestName || 'Valued Guest';
      if (email) {
        await sendOrderConfirmationEmail(email, updatedOrder.orderNumber, String(updatedOrder.totalAmount), name);
      }

      res.json({ success: true, order: updatedOrder });
    } catch (err) {
      next(err);
    }
  }
);

// Razorpay Webhook (idempotent)
ordersRouter.post('/payments/webhook', async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'] as string | undefined;
    if (env.razorpayWebhookSecret && signature) {
      const expected = crypto
        .createHmac('sha256', env.razorpayWebhookSecret)
        .update(JSON.stringify(req.body))
        .digest('hex');
      if (expected !== signature) {
        return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
      }
    }

    const event = req.body?.event;
    const entity = req.body?.payload?.payment?.entity;
    if (event === 'payment.captured' && entity?.order_id) {
      const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: entity.order_id } });
      if (payment && payment.status !== 'PAID') {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'PAID', razorpayPaymentId: entity.id, method: entity.method?.toUpperCase() },
        });
        await prisma.order.update({
          where: { id: payment.orderId },
          data: { status: 'PAYMENT_COMPLETED' },
        });
        await deductIngredientsForOrder(payment.orderId, 'RAZORPAY_WEBHOOK');
      }
    }
    res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

// Get logged-in customer's orders
ordersRouter.get('/my', authenticate, async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        items: { include: { customCakeDetail: true } },
        payments: true,
        delivery: { include: { slot: true } },
      },
    });
    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
});

// Track order by orderNumber (public/customer)
ordersRouter.get('/track/:orderNumber', async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { orderNumber: req.params.orderNumber },
      include: {
        items: { include: { customCakeDetail: true } },
        delivery: { include: { slot: true } },
        payments: { select: { provider: true, method: true, status: true, amount: true } },
      },
    });
    if (!order) throw new NotFoundError('Order not found');
    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
});

// Customer cancel eligible order
ordersRouter.post('/:id/cancel', authenticate, async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundError('Order not found');

    const cancellable = ['PENDING', 'CONFIRMED', 'PAYMENT_COMPLETED'];
    if (!cancellable.includes(order.status)) {
      throw new AppError('Order is already in preparation and cannot be cancelled online', 400, 'NOT_CANCELLABLE');
    }

    const history = (order.statusHistory as any[]) || [];
    const hasPaid = order.payments.some((p: { status: string }) => p.status === 'PAID');
    const nextStatus = hasPaid ? 'REFUND_INITIATED' : 'CANCELLED';

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        statusHistory: [
          ...history,
          { status: nextStatus, timestamp: new Date().toISOString(), note: 'Cancelled by customer' },
        ] as any,
      },
    });

    if (hasPaid) {
      await prisma.refund.create({
        data: {
          orderId: order.id,
          amount: order.totalAmount,
          reason: 'Customer cancellation',
          status: 'INITIATED',
        },
      });
    }

    res.json({ success: true, order: updated });
  } catch (err) {
    next(err);
  }
});

// Admin: list all orders, update status, process refund
ordersRouter.get('/', authenticate, authorize('ADMIN', 'SUPER_ADMIN', 'BAKERY_STAFF'), async (req, res, next) => {
  try {
    const { status, q } = req.query as Record<string, string | undefined>;
    const orders = await prisma.order.findMany({
      where: {
        status: status || undefined,
        orderNumber: q ? { contains: q, mode: 'insensitive' } : undefined,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        items: { include: { customCakeDetail: true } },
        payments: true,
        delivery: { include: { slot: true } },
        refunds: true,
      },
      take: 100,
    });
    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
});

ordersRouter.patch(
  '/:id/status',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN', 'BAKERY_STAFF', 'DELIVERY_PARTNER'),
  validateBody(
    z.object({
      status: z.enum([
        'PENDING',
        'CONFIRMED',
        'PAYMENT_COMPLETED',
        'PREPARING',
        'BAKING',
        'DECORATION',
        'READY_FOR_PICKUP',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'CANCELLED',
        'REFUND_INITIATED',
        'REFUNDED',
      ]),
      note: z.string().optional(),
    })
  ),
  async (req, res, next) => {
    try {
      const order = await prisma.order.findUnique({
        where: { id: String(req.params.id) },
        include: { user: true },
      });
      if (!order) throw new NotFoundError('Order not found');

      const history = (order.statusHistory as any[]) || [];
      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          status: req.body.status,
          statusHistory: [
            ...history,
            { status: req.body.status, timestamp: new Date().toISOString(), note: req.body.note || '' },
          ] as any,
        },
      });

      if (['CONFIRMED', 'PREPARING', 'BAKING'].includes(req.body.status)) {
        await deductIngredientsForOrder(order.id, req.user!.userId);
      }

      const recipient = order.user?.email || order.guestEmail;
      if (recipient) {
        await sendOrderStatusEmail(recipient, order.orderNumber, req.body.status);
      }

      await logAudit({
        userId: req.user!.userId,
        action: 'ORDER_STATUS_UPDATE',
        entity: 'Order',
        entityId: order.id,
        details: { status: req.body.status },
      });

      res.json({ success: true, order: updated });
    } catch (err) {
      next(err);
    }
  }
);
