import { badgeText } from "../city-data/load-progress.ts";
import { useLoadProgress } from "../city-data/use-city-file.ts";

/** «Завантажую карту… 40%» / «Оновлюю карту… 40%» while city files download; not tappable. */
export function LoadingBadge() {
  const text = badgeText(useLoadProgress());
  if (!text) return null;
  return <p className="loading-badge" role="status">{text}</p>;
}
