// The app's report sender: real connection, position, device ID and POST, then a fresh feed.
import { useCallback } from "react";
import type { SendReport } from "../app/contracts.ts";
import { deviceId } from "./device-id.ts";
import { phonePosition } from "./phone-position.ts";
import { postReport } from "./report-api.ts";
import { sendReport } from "./send-report.ts";

export function useSendReport(refresh: (fresh: boolean) => Promise<void>): SendReport {
  return useCallback((value, target) => sendReport(value, target, {
    online: () => navigator.onLine,
    position: phonePosition,
    device: deviceId,
    post: postReport,
    refresh: () => refresh(true),
  }), [refresh]);
}
