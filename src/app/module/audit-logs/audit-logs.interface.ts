export interface IAuditLogQuery {
  page?: string;
  limit?: string;
  actorId?: string;
  entityType?: string;
  entityId?: string;
  action?: string;
}
