import { createHmac } from "node:crypto";
import { type APIRequestContext, expect, type Page } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const mailpitURL = process.env.MAILPIT_URL ?? "http://localhost:8025";

type MailpitAddress = { Address?: string };
type MailpitMessage = { ID: string; To?: MailpitAddress[] };
type MailpitList = { messages?: MailpitMessage[] };
type MailpitDetail = { Text?: string };

export type LoginMail = { email: string; code: string; link: string };

export function uniqueEmail(prefix: string): string {
  const nonce = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}-${nonce}@example.com`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function messagesFor(request: APIRequestContext, email: string): Promise<MailpitMessage[]> {
  const list = await request.get(`${mailpitURL}/api/v1/messages`);
  if (!list.ok()) {
    return [];
  }
  const data = (await list.json()) as MailpitList;
  return (data.messages ?? []).filter((candidate) =>
    (candidate.To ?? []).some((address) => address.Address === email),
  );
}

export async function hasMailFor(request: APIRequestContext, email: string): Promise<boolean> {
  return (await messagesFor(request, email)).length > 0;
}

export async function waitForLoginMail(
  request: APIRequestContext,
  email: string,
  excludeIds: ReadonlySet<string> = new Set(),
): Promise<string> {
  const deadline = Date.now() + 20_000;

  while (Date.now() < deadline) {
    for (const message of await messagesFor(request, email)) {
      if (excludeIds.has(message.ID)) {
        continue;
      }
      const detail = await request.get(`${mailpitURL}/api/v1/message/${message.ID}`);
      if (!detail.ok()) {
        continue;
      }
      const text = ((await detail.json()) as MailpitDetail).Text;
      if (text?.includes("Or enter this code:")) {
        return text;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`No login email arrived for ${email}`);
}

export function parseLoginMail(email: string, text: string): LoginMail {
  const link = text.match(
    new RegExp(`${escapeRegExp(baseURL)}/login/verify\\?token=[A-Za-z0-9_-]+`),
  )?.[0];
  const code = text.match(/Or enter this code: (\d{6})/)?.[1];

  if (!link || !code) {
    throw new Error(`Login email did not contain a link and code:\n${text}`);
  }

  return { email, code, link };
}

/** Requests a sign-in email. The account must already be active or invited. */
export async function beginLogin(
  page: Page,
  request: APIRequestContext,
  email: string,
): Promise<LoginMail> {
  const existing = new Set((await messagesFor(request, email)).map((message) => message.ID));

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send sign-in link" }).click();
  await expect(page.getByText("If this address can sign in, we sent you an email.")).toBeVisible();

  return parseLoginMail(email, await waitForLoginMail(request, email, existing));
}

/** Types a code into the six OTP boxes; the form auto-submits on the last digit. */
export async function fillOtp(page: Page, code: string, label = "Six-digit code"): Promise<void> {
  const group = page.getByRole("group", { name: label }).first();
  const inputs = group.locator("input");
  await inputs.first().click();
  await page.keyboard.type(code);
}

export async function signInWithCode(page: Page, login: LoginMail): Promise<void> {
  await fillOtp(page, login.code);
  await expect(page).toHaveURL((url) => url.pathname === "/");
}

export async function signIn(page: Page, request: APIRequestContext, email: string): Promise<void> {
  await signInWithCode(page, await beginLogin(page, request, email));
}

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function decodeBase32(input: string): Buffer {
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const character of input.toUpperCase().replaceAll(/[\s=-]/g, "")) {
    const index = BASE32.indexOf(character);
    if (index < 0) {
      throw new Error("Invalid TOTP secret");
    }
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/** RFC 6238 TOTP for authenticator-app E2E checks. */
export function totpCode(secret: string, at = Date.now()): string {
  const step = Math.floor(at / 30_000);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac("sha1", decodeBase32(secret)).update(counter).digest();
  const offset = (digest.at(-1) ?? 0) & 0x0f;
  const binary =
    ((digest[offset] ?? 0) & 0x7f) * 256 ** 3 +
    ((digest[offset + 1] ?? 0) & 0xff) * 256 ** 2 +
    ((digest[offset + 2] ?? 0) & 0xff) * 256 +
    ((digest[offset + 3] ?? 0) & 0xff);
  return String(binary % 1_000_000).padStart(6, "0");
}
