import { randomUUID } from "node:crypto";
import { AuditAction, AuditEvent, CreateFlagRequest, Flag, UpdateFlagRequest } from "../../shared/types.js";
import { ConflictError, NotFoundError } from "../http/error.js";
import { FlagStore } from "../repository/flag_repository.js";

export interface ListFilter {
    q?: string;
    enabled?: boolean;
}

export interface ChangeContext {
    actor: string;
    requestId: string;
}

export interface UpdateResult {
    flag: Flag;
    /** empty if the update was a no-op */
    changes: NonNullable<AuditEvent["changes"]>;
}

export class FlagService {

    constructor(private readonly store: FlagStore,
        private readonly now: () => Date = () => new Date(),
    ) { }

    async list(filter: ListFilter): Promise<Flag[]> {
        const flags = await this.store.list();
        return flags.filter(flag => filter.enabled === undefined || flag.enabled === filter.enabled)
            .filter((f) => !filter.q || f.key.includes(filter.q) || f.description?.includes(filter.q))
            .sort((a, b) => a.key.localeCompare(b.key));
    }

    async get(key: string): Promise<Flag> {
        const flag = await this.store.get(key);
        if (!flag) throw new NotFoundError(`Flag "${key}" does not exist.`);
        return flag;
    }

     async getHistory(key: string): Promise<AuditEvent[]> {
        await this.get(key); // 404 if the flag doesn't exist
        return this.store.getHistory(key);
    }

    async create(input: Required<CreateFlagRequest>, ctx: ChangeContext): Promise<Flag> {
        const at = this.now().toISOString();
        const flag: Flag = {
            key: input.key,
            description: input.description,
            enabled: input.enabled,
            version: 1,
            createdAt: at,
            updatedAt: at,
        };
        const created = await this.store.create(flag, this.event(flag.key, "created", at, ctx));
        if (!created) throw new ConflictError(`Flag "${flag.key}" already exists.`);
        return flag;
    }

    async update(key: string, patch: UpdateFlagRequest, ctx: ChangeContext): Promise<UpdateResult> {
        const current = await this.get(key);
        if (current.version !== patch.version) {
            throw new ConflictError(
                `Flag "${key}" was changed by someone else (now version ${current.version}).`,
                current,
            );
        }

        const changes: NonNullable<AuditEvent["changes"]> = {};
        if (patch.enabled !== undefined && patch.enabled !== current.enabled) {
            changes.enabled = { from: current.enabled, to: patch.enabled };
        }
        if (patch.description !== undefined && patch.description !== current.description) {
            changes.description = { from: current.description, to: patch.description };
        }
        // nothing changed
        if (Object.keys(changes).length === 0) return { flag: current, changes };

        const at = this.now().toISOString();
        const next: Flag = {
            ...current,
            enabled: patch.enabled ?? current.enabled,
            description: patch.description ?? current.description,
            version: current.version + 1,
            updatedAt: at,
        };
        const action: AuditAction = changes.description
            ? "updated"
            : next.enabled ? "enabled" : "disabled";

        const saved = await this.store.update(next, current.version, {
            ...this.event(key, action, at, ctx),
            changes,
        });
        if (!saved) {
            // lost a race with another update
            const latest = await this.store.get(key);
            throw new ConflictError(`Flag "${key}" was changed by someone else.`, latest ?? undefined);
        }
        return { flag: next, changes };
    }

    private event(flagKey: string, action: AuditAction, at: string, ctx: ChangeContext): AuditEvent {
        return { id: randomUUID(), flagKey, action, actor: ctx.actor, at, requestId: ctx.requestId };
    }
}
