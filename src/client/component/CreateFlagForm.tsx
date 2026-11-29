import { useState, type FormEvent } from "react";
import type { Flag } from "../../shared/types";
import { ApiError, describeError, type Api } from "../lib/api";

interface Props {
    api: Api;
    onCreated: (flag: Flag) => void;
}

export function CreateFlagForm({ api, onCreated }: Props) {
    const [key, setKey] = useState("");
    const [description, setDescription] = useState("");
    const [enabled, setEnabled] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
    const [formError, setFormError] = useState<string>();

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setSubmitting(true);
        setFieldErrors({});
        setFormError(undefined);
        try {
            const flag = await api.createFlag({ key: key.trim(), description, enabled });
            onCreated(flag);
            setKey("");
            setDescription("");
            setEnabled(false);
        } catch (err) {
            if (err instanceof ApiError && err.problem.errors) {
                setFieldErrors(err.problem.errors);
            } else if (err instanceof ApiError && err.status === 409) {
                setFieldErrors({ key: [err.message] });
            } else {
                setFormError(describeError(err));
            }
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <form className="card create-flag" onSubmit={(e) => void handleSubmit(e)} noValidate>
            <h2>New flag</h2>
            <div className="field">
                <label htmlFor="new-flag-key">Key</label>
                <input
                    id="new-flag-key"
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    placeholder="new-checkout"
                    required
                    aria-invalid={fieldErrors.key ? true : undefined}
                    aria-describedby={fieldErrors.key ? "new-flag-key-error" : undefined}
                />
                {fieldErrors.key && <p id="new-flag-key-error" className="field-error">{fieldErrors.key.join(" ")}</p>}
            </div>
            <div className="field">
                <label htmlFor="new-flag-desc">Description</label>
                <input
                    id="new-flag-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    aria-invalid={fieldErrors.description ? true : undefined}
                    aria-describedby={fieldErrors.description ? "new-flag-desc-error" : undefined}
                />
                {fieldErrors.description && <p id="new-flag-desc-error" className="field-error">{fieldErrors.description.join(" ")}</p>}
            </div>
            <label className="checkbox">
                <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
                Enabled
            </label>
            {formError && <p role="alert" className="error-block">{formError}</p>}
            <button type="submit" disabled={submitting || !key.trim()}>
                {submitting ? "Creating…" : "Create flag"}
            </button>
        </form>
    );
}
