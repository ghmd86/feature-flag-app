import express from 'express';
import { listQuerySchema, parse } from '../schema/schema.js';
export function flagRoutes(service) {
    const router = express.Router();
    router.get('/', async (req, res) => {
        const query = parse(listQuerySchema, req.query);
        const flags = await service.list({ q: query.q, enabled: query.enabled === "true" ? true : query.enabled === "false" ? false : undefined });
        res.json({ data: flags });
    });
    return router;
}
//# sourceMappingURL=routes.js.map