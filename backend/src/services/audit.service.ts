import { prisma } from '../config/prisma.js';

export async function logAudit(params: {
  userId?: string;
  action: string;
  entity: string;
  entityId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        details: params.details ? (params.details as object) : undefined,
        ipAddress: params.ipAddress,
      },
    });
  } catch (err) {
    console.error('[AuditLog Error]', err);
  }
}
