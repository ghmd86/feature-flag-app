import express from 'express';
import { listQuerySchema, parse } from '../schema/schema.js';
import { FlagService } from '../service/service.js';

export function flagRoutes(service: FlagService): express.Router {
    const router = express.Router(); 
    router.get('/', async (req, res) => {
        const query = parse(listQuerySchema, req.query);
        const flags = await service.list({ q: query.q, enabled: query.enabled === "true" ? true : query.enabled === "false" ? false : undefined });
        res.json({ flags });
    });


    return router;
}