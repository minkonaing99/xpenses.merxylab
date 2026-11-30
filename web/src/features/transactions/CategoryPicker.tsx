import type { KeyboardEvent } from "react";
import { categoryColor } from "../../lib/categoryColor";
import "./CategoryPicker.css";

interface Props {
  options: readonly { value: string; label: string }[];
  value: string | null;
  onChange: (value: string) => void;
}

function nextIndex(key: string, index: number, count: number): number | null {
  if (key === "ArrowRight" || key === "ArrowDown") return (index + 1) % count;
  if (key === "ArrowLeft" || key === "ArrowUp") return index === -1 ? count - 1 : (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

/** Wrapping grid of category chips, tinted by category. Arrow-key radio group. */
export function CategoryPicker({ options, value, onChange }: Props) {
  if (options.length === 0) return <p className="chips__empty">No categories yet.</p>;
  const index = options.findIndex((o) => o.value === value);
  const focusable = index === -1 ? 0 : index;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const next = nextIndex(event.key, index, options.length);
    if (next === null) return;
    event.preventDefault();
    onChange(options[next].value);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <div className="catpick" role="radiogroup" aria-label="Category" onKeyDown={handleKeyDown}>
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={i === focusable ? 0 : -1}
          className={`catpick__opt${o.value === value ? " is-on" : ""}`}
          style={{ ["--cat" as string]: categoryColor(o.value) }}
          onClick={() => onChange(o.value)}
        >
          <span className="catpick__dot" aria-hidden="true" />
          <span className="catpick__label">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
