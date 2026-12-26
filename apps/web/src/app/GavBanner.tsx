import { GAV_CHANNELS, type GavCity } from "@svitlomap/shared";
import { useGav } from "../state/gav.ts";
import { gavText } from "./gav-text.ts";
import "./gav-banner.css";

/** Emergency cuts in the open city's region, with the company's post. Nothing when there are none. */
export function GavBanner({ city, now }: { city: string; now: Date }) {
  const alerts = useGav(now, city);
  if (!alerts.length) return null;
  const { channel, company } = GAV_CHANNELS[city as GavCity];
  const latest = Math.max(...alerts.map((one) => one.postId));
  return (
    <div className="gav-banner" role="alert">
      {alerts.map((alert) => <div key={alert.kind}>{gavText(alert, now)}</div>)}
      <a className="gav-banner-source" href={`https://t.me/${channel}/${latest}`} target="_blank" rel="noreferrer">
        {company} у Telegram
      </a>
    </div>
  );
}
