import { AuditEvent, Flag } from "../../shared/types.js";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export interface FlagStore {
    list(): Promise<Flag[]>;
    get(key: string): Promise<Flag | null>;

    getHistory(key: string): Promise<AuditEvent[]>;
    /** false if the key already exists */
    create(flag: Flag, event: AuditEvent): Promise<boolean>;
    /** false if the flag is missing or its version != expectedVersion */
    update(flag: Flag, expectedVersion: number, event: AuditEvent): Promise<boolean>;
}

interface Snapshot {
    flags: Record<string, Flag>;
    audit: AuditEvent[];
}

export class JSONFileFlagStore implements FlagStore {
    private data: Snapshot = { flags: {}, audit: [] };
    // queue so writes land in order
    private writes: Promise<void> = Promise.resolve();

    constructor(private readonly filePath?: string) { }


    static async open(filePath: string): Promise<JSONFileFlagStore> {
        const store = new JSONFileFlagStore(filePath);
        const loaded = filePath ? await readSnapshot(filePath) : undefined;
        if (loaded) {
            store.data = { flags: loaded.flags ?? {}, audit: loaded.audit ?? [] };
        }
        return store;
    }

    async list(): Promise<Flag[]> {
        return Object.values(this.data.flags).map(clone);
    }

    async get(key: string): Promise<Flag | null> {
        const flag = this.data.flags[key];
        return flag ? clone(flag) : null;
    }

    getHistory(key: string): Promise<AuditEvent[]> {
        return Promise.resolve(this.data.audit.filter((event) => event.flagKey === key).sort((a, b) => b.at.localeCompare(a.at)).map(clone));  
    }

    async create(flag: Flag, event: AuditEvent): Promise<boolean> {
        if (Object.hasOwn(this.data.flags, flag.key)) return false;
        this.data.flags[flag.key] = clone(flag);
        this.data.audit.push(clone(event));
        await this.persist();
        return true;
    }

    async update(flag: Flag, expectedVersion: number, event: AuditEvent): Promise<boolean> {
        const current = this.data.flags[flag.key];
        if (!current || current.version !== expectedVersion) return false;
        this.data.flags[flag.key] = clone(flag);
        this.data.audit.push(clone(event));
        await this.persist();
        return true;
    }

    private persist(): Promise<void> {
        const path = this.filePath;
        if (!path) return Promise.resolve();
        const json = JSON.stringify(this.data, null, 4);
        const next = this.writes.then(async () => {
            await mkdir(dirname(path), { recursive: true });
            // write to tmp + rename so a crash can't leave a half-written file
            const tmp = `${path}.tmp`;
            await writeFile(tmp, json, "utf8");
            await rename(tmp, path);
        });
        this.writes = next.catch(() => undefined);
        return next;
    }
}

async function readSnapshot(path: string): Promise<Snapshot | undefined> {
    try {
        return JSON.parse(await readFile(path, "utf8")) as Snapshot;
    } catch (err) {
        if ((err as NodeJS.ErrnoException).code === "ENOENT") return undefined;
        throw err; // don't start on a corrupt file
    }
}

const clone = <T>(v: T): T => structuredClone(v);
