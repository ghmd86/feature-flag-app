import { useEffect, useRef, useState } from "react";
import type { AuditEvent, Flag } from "../../shared/types";
import { describeError, type Api } from "../lib/api";
import { formatRelative } from "./FlagTable";

interface Props {
    api: Api;
    flag: Flag;
    onClose: () => void;
}

type State =
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "ready"; events: AuditEvent[] };

export function HistoryPanel({ api, flag, onClose }: Props) {
    const [state, setState] = useState<State>({ status: "loading" });
    const [reloadKey, setReloadKey] = useState(0);
    const headingRef = useRef<HTMLHeadingElement>(null);

    // refetch when the flag changes (e.g. after a toggle)
    useEffect(() => {
        let cancelled = false;
        setState({ status: "loading" });
        api.getHistory(flag.key).then(
            (events) => { if (!cancelled) setState({ status: "ready", events }); },
            (err) => { if (!cancelled) setState({ status: "error", message: describeError(err) }); },
        );
        return () => { cancelled = true; };
    }, [api, flag.key, flag.version, reloadKey]);

    useEffect(() => { headingRef.current?.focus(); }, [flag.key]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <aside className="history-panel" aria-labelledby="history-title">
            <div className="history-header">
                <h2 id="history-title" ref={headingRef} tabIndex={-1}>
                    History <code className="flag-key">{flag.key}</code>
                </h2>
                <button type="button" className="icon-button" onClick={onClose} aria-label="Close history">
                    ×
                </button>
            </div>

            {state.status === "loading" && <p className="muted">Loading history…</p>}
            {state.status === "error" && (
                <div role="alert" className="error-block">
                    <p>Couldn't load history. {state.message}</p>
                    <button type="button" onClick={() => setReloadKey((k) => k + 1)}>Retry</button>
                </div>
            )}
            {state.status === "ready" && state.events.length === 0 && (
                <p className="muted">No changes recorded.</p>
            )}
            {state.status === "ready" && state.events.length > 0 && (
                <ol className="timeline">
                    {state.events.map((e) => (
                        <li key={e.id}>
                            <div className="timeline-head">
                                <span className={`badge badge-${e.action}`}>{e.action}</span>
                                <span className="actor">{e.actor}</span>
                                <time dateTime={e.at} title={new Date(e.at).toLocaleString()}>
                                    {formatRelative(e.at)}
                                </time>
                            </div>
                            {e.changes && Object.keys(e.changes).length > 0 && (
                                <ul className="changes">
                                    {Object.entries(e.changes).map(([field, c]) => (
                                        <li key={field}>
                                            <span className="field-name">{field}</span>{" "}
                                            <span className="from">{show(c.from)}</span> → <span className="to">{show(c.to)}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </li>
                    ))}
                </ol>
            )}
        </aside>
    );
}

function show(v: unknown): string {
    if (typeof v === "boolean") return v ? "on" : "off";
    if (v === "" || v === undefined || v === null) return "(empty)";
    return typeof v === "string" ? `"${v}"` : JSON.stringify(v);
}
