import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Flag } from '../shared/types.js';
import { ApiError, createAPI, describeError } from './lib/api.js';
import { FlagTable } from './component/FlagTable.js';
import { CreateFlagForm } from './component/CreateFlagForm.js';
import { HistoryPanel } from './component/HistoryPanel.js';

const ACTOR_KEY = "feature-flags.actor";
type StatusFilter = "all" | "on" | "off";
type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ready" };
export function App() {
    const [query, setQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
    const [historyKey, setHistoryKey] = useState<string>();
    const closeHistory = useCallback(() => setHistoryKey(undefined), []);
    const [flags, setFlags] = useState<Flag[]>([]);
    const [actor, setActor] = useState(() =>
    (readStorage(ACTOR_KEY) || 'anonymous')
    );
    const [load, setLoad] = useState<Load>({ status: "loading" });

    const [announcement, setAnnouncement] = useState("");

    useEffect(() => writeStorage(ACTOR_KEY, actor), [actor]);
    // stable so typing in the actor field doesn't refetch
    const actorRef = useRef(actor);
    actorRef.current = actor;
    const api = useMemo(() => createAPI(() => actorRef.current.trim()), []);
    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        return flags.filter(
            (f) =>
                (statusFilter === "all" || f.enabled === (statusFilter === "on")) &&
                (!q || f.key.includes(q) || f.description.toLowerCase().includes(q)),
        );
    }, [flags, query, statusFilter]);
    const historyFlag = flags.find((f) => f.key === historyKey);


    const replace = (flag: Flag) => setFlags((fs) => fs.map((f) => (f.key === flag.key ? flag : f)));
    const setKeyPending = (key: string, on: boolean) =>
        setPending((s) => { const n = new Set(s); if (on) n.add(key); else n.delete(key); return n; });

    async function handleToggle(flag: Flag) {
        const target = !flag.enabled;
        replace({ ...flag, enabled: target });
        setKeyPending(flag.key, true);
        try {
            const saved = await api.updateFlag(flag.key, { version: flag.version, enabled: target });
            replace(saved);
            setAnnouncement(`${flag.key} turned ${saved.enabled ? "on" : "off"}.`);
        } catch (err) {
            if (err instanceof ApiError && err.status === 409 && err.problem.current) {
                replace(err.problem.current);
                setAnnouncement(`${flag.key} was changed by someone else and is now ${err.problem.current.enabled ? "on" : "off"}. Review and try again if needed.`);
            } else {
                replace(flag); // roll back
                setAnnouncement(`Couldn't update ${flag.key}: ${describeError(err)}`);
            }
        } finally {
            setKeyPending(flag.key, false);
        }
    }

    const refresh = useCallback(async () => {
        setLoad({ status: "loading" });
        try {
            setFlags(await api.listFlags());
            setLoad({ status: "ready" });
        } catch (err) {
            setLoad({ status: "error", message: describeError(err) });
        }
    }, [api]);

    useEffect(() => { void refresh(); }, [refresh]);

    return (
        <>
            <header className="app-header">
                <h1>Feature Flags</h1>
                <p>
                    {load.status === "ready"
                        ? `Showing ${visible.length} of ${flags.length} flags`
                        : "Loading…"}
                </p>
                <label>
                    Actor:
                    <input value={actor} onChange={(e) => setActor(e.target.value)} />
                </label>
            </header>
            <p role="status" aria-live="polite" className="announcement">{announcement}</p>
            <main id="main" className={historyFlag ? "app-main with-history" : "app-main"}>
                <CreateFlagForm
                    api={api}
                    onCreated={(flag) => {
                        setFlags((fs) => [...fs, flag].sort((a, b) => a.key.localeCompare(b.key)));
                        setAnnouncement(`Created ${flag.key}.`);
                    }}
                />
                <section className="card list">
                    <div className="toolbar">
                        <label>
                            Search:
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Key or description"
                            />
                        </label>
                        <label>
                            Status:
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                            >
                                <option value="all">All</option>
                                <option value="on">On</option>
                                <option value="off">Off</option>
                            </select>
                        </label>
                    </div>
                    {load.status === "loading" && <p>Loading flags…</p>}
                    {load.status === "error" && (
                        <div role="alert" className="error-block">
                            <p>Couldn't load flags. {load.message}</p>
                            <button type="button" onClick={() => void refresh()}>Retry</button>
                        </div>
                    )}
                    {load.status === "ready" && (
                        <FlagTable
                            flags={visible}
                            pendingKeys={pending}
                            selectedKey={historyKey}
                            onToggle={(f) => void handleToggle(f)}
                            onShowHistory={(f) => setHistoryKey((k) => (k === f.key ? undefined : f.key))}
                        />
                    )}
                </section>
                {historyFlag && <HistoryPanel api={api} flag={historyFlag} onClose={closeHistory} />}
            </main>
        </>

    );
}


function readStorage(key: string): string {
    try { return localStorage.getItem(key) || ''; } catch { return ''; }
}

function writeStorage(key: string, value: string) {
    try { localStorage.setItem(key, value); } catch { /* ignore */ }
}