import { pino } from "pino";
import { createApp } from "./app.js";
import { JSONFileFlagStore } from "./repository/flag_repository.js";
const config = {
    port: Number(process.env.PORT || 3000),
    logLevel: process.env.LOG_LEVEL || 'info',
    prettyLogs: process.env.NODE_ENV !== 'production',
    dataFile: process.env.DATA_FILE || 'data/flags.json',
};
const logger = pino({
    level: config.logLevel,
    transport: config.prettyLogs ? {
        target: 'pino-pretty',
        options: {
            colorize: true
        }
    } : undefined
});
logger.info(`Server configuration: ${JSON.stringify(config)}`);
const store = await JSONFileFlagStore.open(config.dataFile);
const app = createApp(store, logger);
app.listen(config.port, () => {
    logger.info(`Server is running on port ${config.port}`);
});
//# sourceMappingURL=index.js.map