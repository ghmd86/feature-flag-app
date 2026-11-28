import { Flag } from "../../shared/types.js";
import { FlagStore } from "../repository/flag_repository.js";

export interface ListFilter {
 q?: string;
 enabled?: boolean;
}

export class FlagService {

    constructor(private readonly store: FlagStore, 
        private readonly now: () => Date = () => new Date(),
    ) {}
   async list(filter: ListFilter): Promise<Flag[]> {
        const flags = await this.store.list();
        return flags.filter(flag => filter.enabled === undefined || flag.enabled === filter.enabled)
        .filter((f) => !filter.q || f.key.includes(filter.q)|| f.description?.includes(filter.q))
        .sort((a, b) => a.key.localeCompare(b.key));
    }
}