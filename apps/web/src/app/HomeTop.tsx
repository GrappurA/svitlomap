import type { ReactNode } from "react";
import { Legend } from "./Legend.tsx";

/** The controls over the top of the map; children go under the legend. */
export function HomeTop(props: {
  onSearch(): void; onSaved(): void; children: ReactNode;
}) {
  return (
    <div className="home-top">
      <div className="home-row">
        <button className="home-search" onClick={props.onSearch}>
          <span aria-hidden="true">🔍 </span>Вулиця, будинок
        </button>
        <button className="primary home-saved" onClick={props.onSaved}>Мої місця</button>
      </div>
      <Legend />
      {props.children}
    </div>
  );
}
