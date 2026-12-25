import type { ReactNode } from "react";
import type { CityLines } from "./line-groups.ts";

/** One city's heading and cards; `children`: the cards. */
export function LineGroup({ group, onCity, children }: {
  group: CityLines; onCity(city: string): void; children: ReactNode;
}) {
  const heading = `line-group-${group.id}`;
  return (
    <section className="line-group" aria-labelledby={heading}>
      <div className="line-group-head">
        <h3 id={heading}>{group.name}</h3>
        {group.canOpen && (
          <button aria-describedby={heading} onClick={() => onCity(group.id)}>Відкрити місто</button>
        )}
      </div>
      <ul className="line-list">{children}</ul>
    </section>
  );
}
