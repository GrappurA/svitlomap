// Message encryption for web push (RFC 8291) in the aes128gcm content coding (RFC 8188).
import { type Bytes, concat, utf8 } from "./base64url.ts";
import { importPublicEcdh } from "./keys.ts";

const RECORD_SIZE = 4096;

/** What the browser's subscription gives: its public key (65 bytes) and auth secret (16). */
export interface Receiver { publicKey: Bytes; auth: Bytes }

/** Fixed sender key and salt, only for the RFC test vector. */
export interface Fixed { keys: { privateKey: CryptoKey; publicKey: Bytes }; salt: Bytes }

async function hkdf(salt: Bytes, ikm: Bytes, info: Bytes, bytes: number) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8);
  return new Uint8Array(bits);
}

async function senderKeys(): Promise<Fixed["keys"]> {
  const pair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const raw = await crypto.subtle.exportKey("raw", pair.publicKey) as ArrayBuffer;
  return { privateKey: pair.privateKey, publicKey: new Uint8Array(raw) };
}

/** The request body: header (salt, record size, sender key) and one encrypted record. */
export async function encryptPayload(
  plaintext: Bytes, receiver: Receiver, fixed?: Fixed,
): Promise<Bytes> {
  const sender = fixed?.keys ?? await senderKeys();
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "ECDH", public: await importPublicEcdh(receiver.publicKey) }, sender.privateKey, 256));

  const keyInfo = concat(utf8("WebPush: info\0"), receiver.publicKey, sender.publicKey);
  const ikm = await hkdf(receiver.auth, ecdh, keyInfo, 32);
  const cek = await hkdf(salt, ikm, utf8("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, utf8("Content-Encoding: nonce\0"), 12);

  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  // 0x02 marks the last (and only) record; no further padding.
  const record = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: nonce }, aes, concat(plaintext, new Uint8Array([2]))));

  const header = new Uint8Array(21);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, RECORD_SIZE);
  header[20] = sender.publicKey.byteLength;
  return concat(header, sender.publicKey, record);
}
