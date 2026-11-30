import { formatSatang } from "../../lib/money";
import { templateKey } from "../../lib/favoriteTemplates";
import type { TxnTemplate } from "../../lib/templates";

interface Props {
  templates: readonly TxnTemplate[];
  favorites: readonly TxnTemplate[];
  accountIds: ReadonlySet<string>;
  categoryNames: ReadonlyMap<string, string>;
  onApply: (template: TxnTemplate) => void;
  onToggleFavorite: (template: TxnTemplate) => void;
}

function Star({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** One-tap repeat chips for recent and favorite transactions. */
export function TemplateRow({ templates, favorites, accountIds, categoryNames, onApply, onToggleFavorite }: Props) {
  return (
    <div className="add__repeat" role="group" aria-label="Repeat a recent transaction">
      {templates.map((t) => {
        const favorite = favorites.some((item) => templateKey(item) === templateKey(t));
        const stale = !accountIds.has(t.accountId ?? "")
          || (!!t.categoryId && !categoryNames.has(t.categoryId));
        return (
          <div className="add__template" key={templateKey(t)}>
            <button type="button" className="add__chip" disabled={favorite && stale} onClick={() => onApply(t)}>
              <span className="add__chip-label">
                {t.note?.trim() || categoryNames.get(t.categoryId ?? "") || (t.type === "income" ? "Income" : "Expense")}
              </span>
              <span className="add__chip-amt num">
                <span className="num__baht">฿</span>
                {formatSatang(t.amount)}
              </span>
            </button>
            <button
              type="button"
              className={`add__favorite${favorite ? " is-on" : ""}`}
              onClick={() => onToggleFavorite(t)}
              aria-label={`${favorite ? "Remove" : "Add"} favorite template`}
              aria-pressed={favorite}
            >
              <Star filled={favorite} />
            </button>
            {favorite && stale && <span className="add__stale">Account or category was deleted. Remove this favorite.</span>}
          </div>
        );
      })}
    </div>
  );
}
