import { SUBQUEUES } from "@svitlomap/shared";

/** The text in the shape LOE publishes; subqueues not listed have power. */
export function scheduleHtml(date: string, asOf: string, lines: Record<string, string> = {}) {
  const groups = SUBQUEUES
    .map((g) => `<p>Група ${g}. ${lines[g] ?? "Електроенергія є."}</p>`)
    .join("\n");
  return `<div><p><b>Графік погодинних відключень на ${date}</b></p>
<p><b>Інформація станом на ${asOf} ${date}</b></p>
${groups}</div>`;
}
