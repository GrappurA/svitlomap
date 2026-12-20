import { useEffect } from "react";
import type { CityToastState } from "../../state/city-toast.ts";

const SHOW_MS = 6000;

/** «Відкрито Вінницю» after the start-up check switched the city, with a way back. */
export function CityToast(props: { toast: CityToastState; onUndo(): void; onClose(): void }) {
  const { toast, onClose } = props;
  useEffect(() => {
    const timer = setTimeout(onClose, SHOW_MS);
    return () => clearTimeout(timer);
  }, [toast, onClose]);
  return (
    <div className="city-toast" role="status">
      <span>Відкрито {toast.to.nameAcc}</span>
      <button onClick={props.onUndo}>Повернути {toast.from.nameAcc}</button>
    </div>
  );
}
