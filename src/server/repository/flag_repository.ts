import { AuditEvent, Flag } from "../../shared/types.js";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";

export interface FlagStore {
    list(): Promise<Flag[]>;
    get(key: string): Promise<Flag | null>;
    create(flag: Omit<Flag, 'version' | 'createdAt' | 'updatedAt'>): Promise<Flag>;
    update(flag: Flag): Promise<Flag>;
}

interface Snapshot {
    flags: Record<string, Flag>;
    audit: AuditEvent[];
}

export class JSONFileFlagStore implements FlagStore {
    private data: Snapshot = { flags: {}, audit: [] };
    constructor(private readonly filePath?: string) { }
    get(key: string): Promise<Flag | null> {
        throw new Error("Method not implemented.");
    }
    create(flag: Omit<Flag, 'version' | 'createdAt' | 'updatedAt'>): Promise<Flag> {
        throw new Error("Method not implemented.");
    }
    update(flag: Flag): Promise<Flag> {
        throw new Error("Method not implemented.");
    }
    static async open(filePath: string): Promise<JSONFileFlagStore> {
        const store = new JSONFileFlagStore(filePath);
        const loaded = filePath ? await readSnapshot(filePath) : undefined;
        if (loaded) {
            store.data = loaded;
        }
        return store;
    }

    async list(): Promise<Flag[]> {
        return Object.values(this.data.flags).map(clone);
    }

    


   
    
}


 async function readSnapshot(path: string): Promise<Snapshot | undefined> {
    try {
        return JSON.parse(await readFile(path, "utf8")) as Snapshot;
    } catch (err) {
        if ((err as NodeJS.ErrnoException).code === "ENOENT") return undefined;
        throw err; // A corrupt file should stop startup, not be silently replaced.
    }
}

const clone = <T>(v: T): T => structuredClone(v);