// Pure: a channel's posts into what is on now (docs/gav-warning-plan.md). The whole page is read each
// time, so an edited post is taken as it now stands.
import { type GavCity, type GavEvent, gavEvents, type GavKind, type Quantity } from "./gav-events.ts";
import type { ChannelPost } from "./gav-posts.ts";

export interface GavActive {
  since: string;           // Kyiv stamp
  groups: number[] | null; // group numbers, when the company named them
  count: number | null;    // how many groups; null: not said
  postId: number;          // the last post about it
  lastAt: string;          // ISO 8601, when that post was posted
}

export type GavState = Partial<Record<GavKind, GavActive>>;

export interface GavAlert {
  kind: GavKind;
  since: string;
  groups: number[] | null;
  postId: number;
  expiresAt: string; // ISO 8601
}

/** GET /api/gav?city=<id> */
export interface GavAnswer {
  fetchedAt: string | null; // ISO 8601 UTC; null: never read, so nothing is known
  alerts: GavAlert[];
}

/** Some ends are never posted, so a warning is not believed longer than this after its last post. */
export const GAV_LIFE_MS = 8 * 3_600_000;
/** A copy older than this says nothing about now. */
export const GAV_FRESH_MS = 3_600_000;
const ALL_GROUPS = 10;

const expired = (one: GavActive, atMs: number) => atMs - Date.parse(one.lastAt) >= GAV_LIFE_MS;

function started(held: GavActive | undefined, quantity: Quantity | null): Pick<GavActive, "groups" | "count"> {
  if (!held) return { groups: quantity?.groups ?? null, count: quantity?.count ?? null };
  if (!quantity) return { groups: held.groups, count: held.count };
  if (quantity.count === ALL_GROUPS) return { groups: quantity.groups, count: ALL_GROUPS };
  if (quantity.groups && held.groups) {
    const groups = [...new Set([...held.groups, ...quantity.groups])].sort((a, b) => a - b);
    return { groups, count: groups.length };
  }
  if (held.count === null) return { groups: null, count: null };
  const count = quantity.added ? held.count + quantity.count : Math.max(held.count, quantity.count);
  return { groups: null, count: Math.min(count, ALL_GROUPS) };
}

/** What is left after a part is cancelled; null: nothing. */
function left(held: GavActive, quantity: Quantity): Pick<GavActive, "groups" | "count"> | null {
  if (quantity.count === ALL_GROUPS) return null;
  const groups = quantity.groups && held.groups
    ? held.groups.filter((group) => !quantity.groups!.includes(group)) : null;
  const count = groups ? groups.length : held.count === null ? null : held.count - quantity.count;
  return count !== null && count <= 0 ? null : { groups, count };
}

function apply(state: GavState, event: GavEvent, post: ChannelPost): GavState {
  const { kind } = event;
  const current = state[kind];
  const held = current && !expired(current, Date.parse(post.at)) ? current : undefined;
  const { [kind]: _, ...others } = state;
  const stamp = { postId: post.id, lastAt: post.at };
  if (event.type === "start") {
    return { ...others, [kind]: { since: held?.since ?? event.since, ...started(held, event.quantity), ...stamp } };
  }
  if (!held) return others;
  if (event.type === "keep") return { ...others, [kind]: { ...held, ...stamp } };
  const rest = event.quantity && left(held, event.quantity);
  return rest ? { ...others, [kind]: { ...held, ...rest, ...stamp } } : others;
}

export function applyPost(city: GavCity, state: GavState, post: ChannelPost): GavState {
  return gavEvents(city, post.text, post.at).reduce((next, event) => apply(next, event, post), state);
}

/**
 * The state after a page of posts. `prior`, the state kept from the last read, counts only where its
 * post has already left the page.
 */
export function replayPage(
  city: GavCity, posts: readonly ChannelPost[], prior: GavState, now: Date,
): GavState {
  const oldest = posts[0]?.id ?? 0;
  const seed = Object.fromEntries(Object.entries(prior).filter(([, one]) => one.postId < oldest)) as GavState;
  const state = posts.reduce((next, post) => applyPost(city, next, post), seed);
  return Object.fromEntries(
    Object.entries(state).filter(([, one]) => !expired(one, now.getTime())),
  ) as GavState;
}

export function alertsOf(state: GavState, now: Date): GavAlert[] {
  return (["gav", "sgav"] as const).flatMap((kind) => {
    const one = state[kind];
    if (!one || expired(one, now.getTime())) return [];
    const { since, groups, postId, lastAt } = one;
    const expiresAt = new Date(Date.parse(lastAt) + GAV_LIFE_MS).toISOString();
    return [{ kind, since, groups, postId, expiresAt }];
  });
}
