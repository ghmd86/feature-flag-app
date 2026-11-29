import { ErrorRequestHandler } from "express";
import { Flag } from "../../shared/types.js";

export class AppError extends Error {
    constructor(
        readonly statusCode: number,
        readonly title: string,
        message: string,
        readonly details?: Record<string, string[]>,
        readonly extra?: { current?: Flag }
    ) {
        super(message);
    }
}

export class ValidationError extends AppError {
    constructor(errors: Record<string, string[]>) {
        super(400, "Validation failed", "One or more validation errors occurred", errors);
    }
}

export class NotFoundError extends AppError {
    constructor(message: string) {
        super(404, "Not found", message);
    }
}

export class ConflictError extends AppError {
    constructor(message: string, current?: Flag) {
        super(409, "Conflict", message, undefined, current ? { current } : undefined);
    }
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            title: err.title,
            status: err.statusCode,
            detail: err.message,
            ...(err.details ? { errors: err.details } : {}),
            ...(err.extra?.current ? { current: err.extra.current } : {}),
        });
        return;
    }
    // invalid JSON body
    if (err?.type === "entity.parse.failed") {
        res.status(400).json({ title: "Bad request", status: 400, detail: "Request body is not valid JSON." });
        return;
    }
    req.log?.error({ err }, "Unhandled error");
    res.status(500).json({ title: "Internal server error", status: 500, detail: "Something went wrong." });
};
