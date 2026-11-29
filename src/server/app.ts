import express from "express";
import { requestLogger } from "./http/middleware.js";
import { errorHandler } from "./http/error.js";
import { Logger } from "pino";
import { flagRoutes } from "./routes/routes.js";
import { FlagStore } from "./repository/flag_repository.js";
import { FlagService } from "./service/service.js";

export function createApp(store: FlagStore, logger: Logger): express.Express {
    const app = express();
    app.use(requestLogger(logger));
    app.get("/healthz", (req, res) => {
        res.json({ status: "ok", uptime: Math.round(process.uptime()) });
    });

    app.use("/api", express.json({ limit: "16kb" }));
    app.use("/api/flags", flagRoutes(new FlagService(store)));
    app.use(errorHandler);
    return app;

}