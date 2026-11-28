import { pinoHttp } from "pino-http";
import { randomUUID } from "crypto";
export function requestLogger(logger) {
    return pinoHttp({
        logger,
        genReqId: (req, res) => {
            const incoming = req.headers['x-request-id'];
            const id = typeof incoming === 'string' ? incoming : randomUUID();
            res.setHeader('x-request-id', id);
            return id;
        },
        customLogLevel: (_req, res, err) => {
            if (res.statusCode >= 500 || err) {
                return 'error';
            }
            else if (res.statusCode >= 400) {
                return 'warn';
            }
            return 'info';
        },
        // Keep access logs clean by only logging the request and response objects, without the body or other sensitive information.    
        serializers: {
            req: (req) => ({
                method: req.method,
                url: req.url, id: req.id,
                headers: req.headers,
            }),
            res: (res) => ({
                statusCode: res.statusCode,
            })
        },
    });
}
//# sourceMappingURL=middleware.js.map