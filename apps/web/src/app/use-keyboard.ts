// Keeps the open panel right above the on-screen keyboard (sheet.css reads the values set
// here) and the focused field in view. One listener serves every panel.
import { useEffect } from "react";
import { fieldScroll, keyboardSpace } from "./keyboard-inset.ts";

/** Fields that open the keyboard; a select or a button does not. */
function typedField(target: unknown): HTMLInputElement | HTMLTextAreaElement | null {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement ? target : null;
}

function showField(): void {
  const field = typedField(document.activeElement);
  const panel = field?.closest(".sheet-body");
  if (!field || !panel) return;
  const submit = [...(field.form?.elements ?? [])].find(
    (item) => item instanceof HTMLButtonElement && item.type === "submit",
  );
  const labelled = field.closest("label") ?? field;
  panel.scrollTop += fieldScroll(
    panel.getBoundingClientRect(), labelled.getBoundingClientRect(),
    submit?.getBoundingClientRect() ?? null,
  );
}

export function useKeyboard(): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    let height: number | null = null;

    const place = () => {
      const space = keyboardSpace({
        pageHeight: root.clientHeight, visibleHeight: viewport.height,
        visibleTop: viewport.pageTop, scale: viewport.scale,
      });
      root.toggleAttribute("data-keyboard", space !== null);
      if (space) {
        root.style.setProperty("--keyboard-bottom", `${space.bottom}px`);
        root.style.setProperty("--visible-height", `${space.height}px`);
      }
      // Only when the keyboard opens or changes size, so the user can still scroll away.
      const next = space?.height ?? null;
      if (next !== null && next !== height) showField();
      height = next;
    };
    // Neither another field nor new results under the field change the keyboard's size.
    const recheck = () => { if (height !== null) requestAnimationFrame(showField); };

    viewport.addEventListener("resize", place);
    viewport.addEventListener("scroll", place);
    document.addEventListener("focusin", recheck);
    document.addEventListener("input", recheck);
    place();
    return () => {
      viewport.removeEventListener("resize", place);
      viewport.removeEventListener("scroll", place);
      document.removeEventListener("focusin", recheck);
      document.removeEventListener("input", recheck);
      root.removeAttribute("data-keyboard");
    };
  }, []);
}
