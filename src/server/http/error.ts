import { Flag } from "../../shared/types.js";

export class AppError extends Error {
    constructor(
        readonly statusCode: number,
        readonly title: string,
        message: string,
        readonly details?: Record<string, string[]>,
        readonly extra?: {errors?: Record<string, string[]>; current?: Flag}

    ) {
        super(message);
    }
}

export class ValidationError extends AppError {
    constructor(errors: Record<string, string[]>) {
        super(400, "Validation failed", "One or more validation errors occurred", errors);
    }
}