import type { Flag } from "../../shared/types";

interface Props {
  flags: Flag[];
  pendingKeys: ReadonlySet<string>;
  selectedKey?: string;
  onToggle: (flag: Flag) => void;
  onShowHistory: (flag: Flag) => void;
}

export function FlagTable({ flags, pendingKeys, selectedKey, onToggle, onShowHistory }: Props) {
  if (flags.length === 0) {
    return <p className="empty">No flags match.</p>;
  }

  return (
    <table className="flags">
      <caption className="visually-hidden">Feature flags</caption>
      <thead>
        <tr>
          <th scope="col">Flag</th>
          <th scope="col">Status</th>
          <th scope="col">Last changed</th>
          <th scope="col"><span className="visually-hidden">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {flags.map((flag) => {
          const pending = pendingKeys.has(flag.key);
          return (
            <tr key={flag.key} aria-current={selectedKey === flag.key ? "true" : undefined}>
              <th scope="row">
                <code className="flag-key">{flag.key}</code>
                {flag.description && <span className="flag-desc">{flag.description}</span>}
              </th>
              <td>
                <button
                  type="button"
                  role="switch"
                  className="switch"
                  aria-checked={flag.enabled}
                  aria-label={`${flag.key} enabled`}
                  aria-busy={pending || undefined}
                  disabled={pending}
                  onClick={() => onToggle(flag)}
                >
                  <span className="switch-track" aria-hidden="true"><span className="switch-thumb" /></span>
                  <span className="switch-text" aria-hidden="true">{flag.enabled ? "On" : "Off"}</span>
                </button>
              </td>
              <td>
                <time dateTime={flag.updatedAt} title={new Date(flag.updatedAt).toLocaleString()}>
                  {formatRelative(flag.updatedAt)}
                </time>
              </td>
              <td>
                <button type="button" className="link" onClick={() => onShowHistory(flag)}>
                  History<span className="visually-hidden"> for {flag.key}</span>
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

export function formatRelative(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return "just now";
}
