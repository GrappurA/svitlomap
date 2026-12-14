import type { ReactNode } from "react";
import { Legend } from "./Legend.tsx";

/** The controls over the top of the map; children go under the legend. */
export function HomeTop(props: {
  onSearch(): void; onSaved(): void; onAbout(): void; children: ReactNode;
}) {
  return (
    <div className="home-top">
      <div className="home-row">
        <button className="home-search" onClick={props.onSearch}>Вулиця і номер будинку</button>
        <button className="primary home-saved" onClick={props.onSaved} aria-label="Дім: мої лінії">
          Дім
        </button>
      </div>
      <Legend />
      {props.children}
      <button className="home-about" onClick={props.onAbout}>Про застосунок і відгук</button>
    </div>
  );
}
