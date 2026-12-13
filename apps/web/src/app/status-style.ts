import type { PowerState, Status } from "@svitlomap/shared";

export const STATUS_COLORS: Record<Status, string> = {
  green: "#2fae68", yellow: "#f08a24", red: "#e5484d", grey: "#9a9db0",
};

export function statusLabel({ status, until }: PowerState): string {
  if (status === "grey") return "невідомо";
  if (status === "red") {
    // Tomorrow is not looked at, so midnight is not a return time.
    return until === "24:00"
      ? "без світла до кінця доби, далі невідомо"
      : `без світла, увімкнуть о ${until}`;
  }
  if (status === "yellow") return `вимкнуть о ${until}`;
  return until ? `світло є до ${until}` : "світло є, до кінця доби без відключень";
}
