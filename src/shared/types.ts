export interface Flag {
    key: string;
    description: string;
    enabled: boolean;
    /** bumped on every change */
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
    requestId: string;
    changes?: Record<string, { from: unknown; to: unknown }>;
}

export interface CreateFlagRequest {
  key: string;
  description?: string;
  enabled?: boolean;
}

export interface UpdateFlagRequest {
  version: number;
  enabled?: boolean;
  description?: string;
}

export interface Problem {
  title: string;
  status: number;
  detail?: string;
  errors?: Record<string, string[]>;
  /** set on 409 */
  current?: Flag;
}
