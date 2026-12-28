import { useRef, useState } from "react";

// members: [{ id, name, image }]
export default function MentionInput({ value, onChange, members, placeholder, className = "" }) {
  const ref = useRef(null);
  const [caret, setCaret] = useState(0);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  // Text typed after the last "@", up to the cursor
  const match = value.slice(0, caret).match(/(?:^|\s)@([^@\n]{0,30})$/);
  const query = match ? match[1].toLowerCase() : null;

  const alreadyPicked =
    query !== null &&
    query.endsWith(" ") &&
    members.some((m) => m.name?.toLowerCase() === query.trim());

  const suggestions =
    query === null || dismissed || alreadyPicked
      ? []
      : members.filter((m) => m.name?.toLowerCase().startsWith(query)).slice(0, 5);

  const open = suggestions.length > 0;

  const pick = (member) => {
    const start = caret - query.length - 1; // position of "@"
    const inserted = `@${member.name} `;
    const next = value.slice(0, start) + inserted + value.slice(caret);
    const position = start + inserted.length;

    onChange(next);
    setCaret(position);
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(position, position);
    });
  };

  const handleKeyDown = (e) => {
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      pick(suggestions[active] ?? suggestions[0]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setDismissed(true);
    }
  };

  return (
    <div className="relative w-full">
      <textarea
        ref={ref}
        value={value}
        rows={3}
        placeholder={placeholder}
        className={`w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-transparent p-3 text-sm outline-none focus:border-blue-500 ${className}`}
        onChange={(e) => {
          onChange(e.target.value);
          setCaret(e.target.selectionStart);
          setActive(0);
          setDismissed(false);
        }}
        onSelect={(e) => setCaret(e.target.selectionStart)}
        onKeyDown={handleKeyDown}
      />

      {open && (
        <ul className="page-enter absolute bottom-full left-0 z-50 mb-1 w-64 overflow-hidden rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg">
          {suggestions.map((member, i) => (
            <li key={member.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(member)}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm ${
                  i === active ? "bg-gray-100 dark:bg-zinc-800" : ""
                }`}
              >
                {member.image && (
                  <img src={member.image} alt="" className="size-6 rounded-full object-cover" />
                )}
                {member.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}