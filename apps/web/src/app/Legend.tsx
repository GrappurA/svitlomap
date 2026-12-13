import type { Status } from "@svitlomap/shared";
import { STATUS_COLORS } from "./status-style.ts";

const ITEMS: [Status, string][] = [
  ["green", "є світло"], ["red", "немає"], ["yellow", "скоро вимкнуть"], ["grey", "невідомо"],
];

export function Legend() {
  return (
    <ul className="legend" aria-label="Позначення кольорів">
      {ITEMS.map(([status, text]) => (
        <li key={status}>
          <span className="dot" style={{ background: STATUS_COLORS[status] }} />
          {text}
        </li>
      ))}
    </ul>
  );
}
