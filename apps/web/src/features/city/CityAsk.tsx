/** First open, before the system popup: one soft line. */
export function CityAsk(props: { busy: boolean; onYes(): void; onManual(): void }) {
  return (
    <div className="city-ask" role="dialog" aria-label="Місто">
      <p>Дозволите визначити місто?</p>
      <div className="city-ask-buttons">
        <button className="primary" disabled={props.busy} onClick={props.onYes}>
          {props.busy ? "Визначаємо…" : "Так"}
        </button>
        <button disabled={props.busy} onClick={props.onManual}>Обрати вручну</button>
      </div>
    </div>
  );
}
