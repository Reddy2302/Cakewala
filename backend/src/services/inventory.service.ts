import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';

/**
 * Idempotently deducts ingredient inventory based on configured product recipes
 * when an order is confirmed/paid/prepared. Uses an atomic flag (`inventoryDeducted`)
 * and transaction-level `InventoryTransaction` records to prevent duplicate deductions.
 */
export async function deductIngredientsForOrder(
  orderId: string,
  performedBy?: string
): Promise<{ deducted: boolean; itemsProcessed: number }> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            product: {
              include: {
                recipes: {
                  include: { ingredient: true },
                },
              },
            },
          },
        },
      },
    });

    if (!order || order.inventoryDeducted) {
      return { deducted: false, itemsProcessed: 0 };
    }

    let processed = 0;

    for (const item of order.items) {
      if (!item.product?.recipes?.length) continue;

      for (const recipe of item.product.recipes) {
        const totalQty = new Prisma.Decimal(recipe.quantityPerUnit).mul(item.quantity);

        await tx.ingredient.update({
          where: { id: recipe.ingredientId },
          data: {
            currentStock: {
              decrement: totalQty,
            },
          },
        });

        await tx.inventoryTransaction.create({
          data: {
            ingredientId: recipe.ingredientId,
            type: 'ORDER_DEDUCTION',
            quantity: totalQty.neg(),
            orderId: order.id,
            reason: `Order ${order.orderNumber} (${item.productName} x${item.quantity})`,
            performedBy: performedBy || 'SYSTEM',
          },
        });

        processed++;
      }
    }

    await tx.order.update({
      where: { id: order.id },
      data: { inventoryDeducted: true },
    });

    return { deducted: true, itemsProcessed: processed };
  });
}
