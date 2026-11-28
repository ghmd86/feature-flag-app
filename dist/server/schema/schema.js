import z from "zod";
import { ValidationError } from "../http/error.js";
export const listQuerySchema = z.object({
    q: z.string().trim().max(100).optional(),
    enabled: z.enum(["true", "false"]).optional(),
});
export function parse(schema, data) {
    const result = schema.safeParse(data);
    if (result.success) {
        return result.data;
    }
    const errors = {};
    for (const issue of result.error.issues) {
        const field = issue.path.join('.');
        errors[field] = errors[field] || [];
        errors[field].push(issue.message);
    }
    throw new ValidationError(errors);
}
//# sourceMappingURL=schema.js.map