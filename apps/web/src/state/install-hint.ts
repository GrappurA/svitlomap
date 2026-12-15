// Whether the install button on the home screen was closed for good on this phone.
const KEY = "svitlomap.install-hidden";

export function installHidden(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

export function hideInstall(): void {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // No storage: it comes back at the next start.
  }
}
