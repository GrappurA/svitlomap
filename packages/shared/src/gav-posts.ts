// Pure: a company's public Telegram preview page (t.me/s/<channel>) into posts.

export interface ChannelPost {
  id: number;
  at: string;   // ISO 8601, when it was posted
  text: string; // plain, one line
}

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', apos: "'", nbsp: " ", lt: "<", gt: ">" };

const plain = (html: string) => html
  .replace(/<br\s*\/?>/g, " ")
  .replace(/<[^>]+>/g, "")
  .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
  .replace(/&(\w+);/g, (all, name) => ENTITIES[name] ?? all)
  .replace(/\s+/g, " ")
  .trim();

/**
 * Posts in the order of their numbers. Throws when the page holds none, so a changed or refused page
 * is never read as «nothing happened».
 */
export function readChannelPage(html: string, channel: string): ChannelPost[] {
  const posts: ChannelPost[] = [];
  for (const block of html.split('<div class="tgme_widget_message_wrap').slice(1)) {
    const id = new RegExp(`data-post="${channel}/(\\d+)"`, "i").exec(block)?.[1];
    const at = /<time datetime="([^"]+)"/.exec(block)?.[1];
    if (!id || !at) continue;
    // The quoted post of a reply comes first and has another class.
    const text = /<div class="tgme_widget_message_text js-message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/.exec(block)?.[1];
    posts.push({ id: Number(id), at, text: text ? plain(text) : "" });
  }
  if (!posts.length) throw new Error("no posts on the page");
  return posts.sort((a, b) => a.id - b.id);
}
