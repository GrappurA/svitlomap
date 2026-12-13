// Popup body for a place, built with DOM nodes and textContent only (names are untrusted).
import type { MapPlace, PowerState } from "@svitlomap/shared";
import { STATUS_COLORS, statusLabel } from "../../app/status-style.ts";
import { CATEGORY_LABELS, routeUrl } from "./place-info.ts";

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, className: string, text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function placePopupContent(place: MapPlace, state: PowerState): HTMLElement {
  const root = el("div", "place-popup");
  root.append(el("strong", "place-popup-name", place.name));
  root.append(el("div", "place-popup-category", CATEGORY_LABELS[place.category] ?? place.category));

  const status = el("div", "place-popup-status");
  const dot = el("span", "dot");
  dot.style.background = STATUS_COLORS[state.status];
  status.append(dot, document.createTextNode(statusLabel(state)));
  root.append(status);

  root.append(el("div", "place-popup-hours", place.openingHours ?? "години невідомі"));

  const link = el("a", "place-popup-route", "Маршрут");
  link.href = routeUrl(place.lat, place.lon);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  root.append(link);
  return root;
}
