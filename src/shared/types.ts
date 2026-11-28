export interface Flag {
    /** Stable, URL-safe identifier used by application code, e.g. `new-checkout`. */
    key: string;
    description: string;
    enabled: boolean;
    /** Incremented on every change; used for optimistic concurrency control. */
    version: number;
    createdAt: string;
    updatedAt: string;
}

export type AuditAction = "created" | "enabled" | "disabled" | "updated";

export interface AuditEvent {
    id: string;
    flagKey: string;
    action: AuditAction;
    actor: string;
    at: string;
    /** Ties the change back to the request (and its log lines) that made it. */
    requestId: string;
    /** Description before/after, when it changed. */
    changes?: Record<string, { from: unknown; to: unknown }>;
}

export interface CreateFlagRequest {
  key: string;
  description?: string;
  enabled?: boolean;
}
