export class AppError extends Error {
    statusCode;
    title;
    details;
    extra;
    constructor(statusCode, title, message, details, extra) {
        super(message);
        this.statusCode = statusCode;
        this.title = title;
        this.details = details;
        this.extra = extra;
    }
}
export class ValidationError extends AppError {
    constructor(errors) {
        super(400, "Validation failed", "One or more validation errors occurred", errors);
    }
}
//# sourceMappingURL=error.js.map