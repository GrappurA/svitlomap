/** Edges hidden under the app's own controls, so popups flip away from them. */
export function coveredEdges() {
  const top = document.querySelector(".home-top")?.getBoundingClientRect().bottom ?? 0;
  return { top: top + 8, bottom: 90, left: 0, right: 0 };
}
