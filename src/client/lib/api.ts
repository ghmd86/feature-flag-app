import type { AuditEvent, CreateFlagRequest, Flag, Problem, UpdateFlagRequest } from "../../shared/types";

export class ApiError extends Error {
    constructor(readonly status: number, readonly problem: Problem) {
        super(problem.detail || problem.title || `HTTP error ${status}`);
        this.name = "ApiError";
    }
}

async function request<T>(url: string, actor: string, init: RequestInit = {}): Promise<T> {
    let res: Response;
    try {
        res = await fetch(url, {
            ...init,
            headers: {
                'Content-Type': 'application/json',
                ...(actor ? { 'x-actor': actor } : {}),
                ...init.headers
            }
        });
    } catch (err) {
        throw new Error(`Network error: ${err}`);
    }

    const body = await res.json().catch(() => undefined);
    if (!res.ok) {
        const problem: Problem = isProblem(body)
            ? body
            : { title: res.statusText || "Request failed", status: res.status, detail: body === undefined ? undefined : JSON.stringify(body) };
        throw new ApiError(res.status, problem);
    }
    return (body as { data: T }).data;
}

export function createAPI(getActor: () => string) {
    return {
        listFlags: () => request<Flag[]>('/api/flags', getActor()),
        createFlag: (input: CreateFlagRequest) =>
            request<Flag>('/api/flags', getActor(), { method: 'POST', body: JSON.stringify(input) }),
        getHistory: (key: string) =>
            request<AuditEvent[]>(`/api/flags/${encodeURIComponent(key)}/history`, getActor()),
        updateFlag: (key: string, patch: UpdateFlagRequest) =>
            request<Flag>(`/api/flags/${encodeURIComponent(key)}`, getActor(), { method: 'PATCH', body: JSON.stringify(patch) }),
    };
}

export type Api = ReturnType<typeof createAPI>;

export function describeError(err: unknown): string {
    if (err instanceof ApiError) {
        const fields = Object.entries(err.problem.errors ?? {})
            .map(([field, msgs]) => `${field}: ${msgs.join(", ")}`);
        return fields.length ? `${err.message} (${fields.join("; ")})` : err.message;
    }
    if (err instanceof Error) {
        return err.message;
    }
    return "Something unexpected went wrong.";
}

function isProblem(v: unknown): v is Problem {
    return typeof v === "object" && v !== null && "title" in v && "status" in v;
}
