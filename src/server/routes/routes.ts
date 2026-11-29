import express from 'express';
import { createFlagSchema, flagKeySchema, listQuerySchema, parse, updateFlagSchema } from '../schema/schema.js';
import { ChangeContext, FlagService } from '../service/service.js';

export function flagRoutes(service: FlagService): express.Router {
    const router = express.Router();

    router.get('/', async (req, res) => {
        const query = parse(listQuerySchema, req.query);
        const flags = await service.list({ q: query.q, enabled: query.enabled === "true" ? true : query.enabled === "false" ? false : undefined });
        res.json({ data: flags });
    });

    router.get('/:key', async (req, res) => {
        const key = parse(flagKeySchema, req.params.key);
        res.json({ data: await service.get(key) });
    });

    router.post('/', async (req, res) => {
        const input = parse(createFlagSchema, req.body);
        const flag = await service.create(input, changeContext(req));
        res.status(201).location(`/api/flags/${flag.key}`).json({ data: flag });
    });

    router.patch('/:key', async (req, res) => {
        const key = parse(flagKeySchema, req.params.key);
        const patch = parse(updateFlagSchema, req.body);
        res.json({ data: await service.update(key, patch, changeContext(req)) });
    });

    return router;
}

function changeContext(req: express.Request): ChangeContext {
    const actor = req.header('x-actor')?.trim().slice(0, 100);
    return { actor: actor || 'anonymous', requestId: String(req.id) };
}
