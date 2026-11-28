import express from "express";
import { requestLogger } from "./http/middleware.js";
import { flagRoutes } from "./routes/routes.js";
import { FlagService } from "./service/service.js";
export function createApp(store, logger) {
    const app = express();
    app.use(requestLogger(logger));
    app.get("/healthz", (req, res) => {
        res.json({ status: "ok", uptime: Math.round(process.uptime()) });
    });
    app.use("/api/flags", flagRoutes(new FlagService(store)));
    return app;
}
//# sourceMappingURL=app.js.map