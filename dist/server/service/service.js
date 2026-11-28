export class FlagService {
    store;
    now;
    constructor(store, now = () => new Date()) {
        this.store = store;
        this.now = now;
    }
    async list(filter) {
        const flags = await this.store.list();
        return flags.filter(flag => filter.enabled === undefined || flag.enabled === filter.enabled)
            .filter((f) => !filter.q || f.key.includes(filter.q) || f.description?.includes(filter.q))
            .sort((a, b) => a.key.localeCompare(b.key));
    }
}
//# sourceMappingURL=service.js.map