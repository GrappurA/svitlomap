import { searchStreets } from "../db/streets.ts";
import type { Env } from "../env.ts";
import { searchWords } from "../http/params.ts";
import { cacheFor, error, json, MAX_AGE } from "../http/responses.ts";

export async function getStreets(params: URLSearchParams, env: Env): Promise<Response> {
  const query = params.get("q");
  if (query === null) return error(400, "q is required");
  const words = searchWords(query);
  return json(words.length ? await searchStreets(env.DB, words) : [], 200, cacheFor(MAX_AGE.lists));
}
