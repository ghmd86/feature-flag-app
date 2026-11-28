import { readFile } from "node:fs/promises";
export class JSONFileFlagStore {
    filePath;
    data = { flags: {}, audit: [] };
    constructor(filePath) {
        this.filePath = filePath;
    }
    get(key) {
        throw new Error("Method not implemented.");
    }
    create(flag) {
        throw new Error("Method not implemented.");
    }
    update(flag) {
        throw new Error("Method not implemented.");
    }
    static async open(filePath) {
        const store = new JSONFileFlagStore(filePath);
        const loaded = filePath ? await readSnapshot(filePath) : undefined;
        if (loaded) {
            store.data = loaded;
        }
        return store;
    }
    async list() {
        return Object.values(this.data.flags).map(clone);
    }
}
async function readSnapshot(path) {
    try {
        return JSON.parse(await readFile(path, "utf8"));
    }
    catch (err) {
        if (err.code === "ENOENT")
            return undefined;
        throw err; // A corrupt file should stop startup, not be silently replaced.
    }
}
const clone = (v) => structuredClone(v);
//# sourceMappingURL=flag_repository.js.map