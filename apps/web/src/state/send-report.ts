// Sending one report: connection, then the phone's position, then the POST, then a fresh feed
// so the new report shows at once. The steps are passed in, so this can be tested.
import type { ReportRequest, ReportTarget, ReportValue } from "@svitlomap/shared";
import type { SendOutcome } from "../app/contracts.ts";
import type { PostResult } from "./report-api.ts";
import type { PositionResult } from "./phone-position.ts";

export interface SendSteps {
  online(): boolean;
  position(): Promise<PositionResult>;
  device(): string;
  post(request: ReportRequest): Promise<PostResult>;
  refresh(): Promise<void>;
}

export async function sendReport(
  value: ReportValue, target: ReportTarget, steps: SendSteps,
): Promise<SendOutcome> {
  if (!steps.online()) return { ok: false, problem: "offline" };
  const position = await steps.position();
  if (!position.ok) return { ok: false, problem: position.problem };
  const result = await steps.post({ device: steps.device(), phone: position.point, value, target });
  if (!result.ok) return { ok: false, problem: result.problem };
  await steps.refresh();
  return { ok: true };
}
