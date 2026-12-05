const AuditLog = require('../models/AuditLog');

/**
 * Records an immutable audit log entry.
 */
async function recordAudit({
  actor,
  action,
  entityType,
  entityId,
  before = null,
  after = null,
  reason = '',
  ipAddress = '',
  session = null,
}) {
  const doc = {
    actorId: actor?.id || null,
    actorRole: actor?.role || 'system',
    actorName: actor?.name || 'System',
    action,
    entityType,
    entityId: String(entityId),
    before,
    after,
    reason,
    ipAddress,
  };

  if (session) {
    await AuditLog.create([doc], { session });
  } else {
    await AuditLog.create(doc);
  }
}

module.exports = { recordAudit };
