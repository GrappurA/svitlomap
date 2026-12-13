// Can a Worker encrypt and send one web push within the free CPU limit?
import { buildPushPayload } from "@block65/webcrypto-web-push";

// Only real browser push services, so the public probe cannot be pointed elsewhere.
const PUSH_HOSTS = [/\.googleapis\.com$/, /\.mozilla\.com$/, /\.apple\.com$/, /\.windows\.com$/];

export async function sendTestPush(subscription, env) {
  const host = new URL(subscription.endpoint).hostname;
  if (!PUSH_HOSTS.some((pattern) => pattern.test(host))) {
    return { error: `unknown push host: ${host}` };
  }
  const request = await buildPushPayload(
    { data: "SvitloMap: test push works", options: { ttl: 60 } },
    subscription,
    {
      subject: "https://example.com",
      publicKey: env.VAPID_PUBLIC_KEY,
      privateKey: env.VAPID_PRIVATE_KEY,
    },
  );
  const response = await fetch(subscription.endpoint, request);
  return { pushService: host, status: response.status };
}
