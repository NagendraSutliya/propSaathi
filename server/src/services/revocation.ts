import { prisma } from "../lib/prisma.js";

/**
 * Cascading revocation:
 * When Original Agent A (or an upstream sharing agent) revokes an AgentShare:
 * 1. Marks this share + all descendant onward shares (B -> C -> ...) as REVOKED.
 * 2. Deletes SavedInventory rows tied to those revoked shares (does NOT delete A's Property).
 * 3. Marks all CustomerShareLink rows tied to those revoked shares as REVOKED.
 */
export async function revokeAgentShareCascade(
  rootShareId: string,
  actingAgentId: string,
) {
  const rootShare = await prisma.agentShare.findUnique({
    where: { id: rootShareId },
    include: {
      property: { select: { originalAgentId: true } },
    },
  });

  if (!rootShare) {
    return { error: "Share record not found", status: 404 as const };
  }

  const canRevoke =
    rootShare.property.originalAgentId === actingAgentId ||
    rootShare.fromAgentId === actingAgentId;

  if (!canRevoke) {
    return {
      error: "Not authorized to revoke this share",
      status: 403 as const,
    };
  }

  // BFS collect downstream shares (A -> B -> C)
  const shareIdsToRevoke: string[] = [rootShare.id];
  const queue: string[] = [rootShare.id];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const children = await prisma.agentShare.findMany({
      where: { parentShareId: currentId, status: "ACTIVE" },
      select: { id: true },
    });
    for (const child of children) {
      if (!shareIdsToRevoke.includes(child.id)) {
        shareIdsToRevoke.push(child.id);
        queue.push(child.id);
      }
    }
  }

  const now = new Date();

  await prisma.$transaction([
    prisma.agentShare.updateMany({
      where: { id: { in: shareIdsToRevoke } },
      data: { status: "REVOKED", revokedAt: now },
    }),
    prisma.savedInventory.deleteMany({
      where: { viaShareId: { in: shareIdsToRevoke } },
    }),
    prisma.customerShareLink.updateMany({
      where: { viaAgentShareId: { in: shareIdsToRevoke }, status: "ACTIVE" },
      data: { status: "REVOKED", revokedAt: now },
    }),
  ]);

  return {
    status: 200 as const,
    revokedShareCount: shareIdsToRevoke.length,
    revokedShareIds: shareIdsToRevoke,
  };
}
