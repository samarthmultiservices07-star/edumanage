import { useEffect, useId, useMemo, useRef, useState } from "react";
import { control } from "@/components/kit";

export type SearchOption = { value: string; label: string };

/**
 * Combobox. Typing filters the list immediately — the first letter is enough.
 * Enter or a click chooses the highlighted row.
 */
export function SearchSelect({
  value,
  onChange,
  options,
  placeholder = "Type to search",
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  options: SearchOption[];
  placeholder?: string;
  className?: string;
}) {
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hi, setHi] = useState(0);
  const selected = options.find((o) => o.value === value);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options
      .map((o) => ({ o, rank: rank(o.label, q) }))
      .filter((row) => row.rank < 3)
      .sort((a, b) => a.rank - b.rank || a.o.label.localeCompare(b.o.label))
      .map((row) => row.o);
  }, [options, query]);

  useEffect(() => {
    setHi(0);
  }, [query, open]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function choose(next: string) {
    onChange(next);
    setQuery("");
    setOpen(false);
  }

  return (
    <div ref={root} className={`relative ${className}`}>
      <input
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        className={`${control} w-full`}
        placeholder={selected?.label ?? placeholder}
        value={open ? query : (selected?.label ?? "")}
        onFocus={() => {
          setOpen(true);
          setQuery("");
        }}
        onChange={(e) => {
          setOpen(true);
          setQuery(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setHi((i) => Math.min(shown.length - 1, i + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHi((i) => Math.max(0, i - 1));
          } else if (e.key === "Enter") {
            e.preventDefault();
            const row = shown[hi];
            if (row) choose(row.value);
          } else if (e.key === "Escape") {
            setOpen(false);
            setQuery("");
          }
        }}
      />
      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-line bg-card py-1 shadow-sm"
        >
          {shown.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted">No match</li>
          ) : (
            shown.map((o, i) => (
              <li key={o.value} role="option" aria-selected={o.value === value}>
                <button
                  type="button"
                  className={`block w-full px-3 py-2 text-left text-sm ${i === hi ? "bg-paper text-ink" : "text-ink"}`}
                  onMouseEnter={() => setHi(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(o.value)}
                >
                  {o.label}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}

function rank(label: string, q: string) {
  const text = label.toLowerCase();
  if (text.startsWith(q)) return 0;
  if (text.split(/[^a-z0-9]+/).some((word) => word.startsWith(q))) return 1;
  if (text.includes(q)) return 2;
  return 3;
}
