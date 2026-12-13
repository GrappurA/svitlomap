// Older engines only know the zone by its pre-2022 name and throw on the new one.
function zone(): string {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Kyiv" });
    return "Europe/Kyiv";
  } catch {
    return "Europe/Kiev";
  }
}

export const KYIV_ZONE = zone();
