export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(data, { status, headers });
}

export function error(status: number, message: string, headers?: Record<string, string>): Response {
  return json({ error: message }, status, headers);
}
