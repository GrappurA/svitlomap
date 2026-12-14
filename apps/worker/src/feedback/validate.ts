// Pure, strict parsing of a POST /api/feedback body.
import { cleanContact, cleanFeedbackText, type FeedbackRequest } from "@svitlomap/shared";
import { object, parseDevice } from "../reports/validate.ts";

export function parseFeedbackRequest(body: unknown): FeedbackRequest | "bad_request" {
  const request = object(body, ["device", "text", "contact"]);
  if (!request) return "bad_request";
  const device = parseDevice(request.device);
  const text = cleanFeedbackText(request.text);
  const contact = cleanContact(request.contact);
  if (!device || !text || contact === undefined) return "bad_request";
  return { device, text, contact };
}
