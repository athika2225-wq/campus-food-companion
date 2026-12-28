import "server-only";
import { cookies } from "next/headers";
import { cookieName, swiggyMode, type Service } from "./config";
import { seal, unseal } from "./crypto";

export interface SwiggySession {
  clientId: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number; // ms since epoch
}

export interface LoginAttempt {
  service: Service;
  state: string;
  codeVerifier: string;
  clientId: string;
  returnTo: string;
  expiresAt: number;
}

const CHUNK = 3500; // browsers cap one cookie at ~4096 bytes
const MAX_CHUNKS = 4;
const THIRTY_DAYS = 30 * 24 * 60 * 60;
const loginCookie = () => `swiggy_login_${swiggyMode()}`;
const LOGIN_TTL_SEC = 10 * 60;

const options = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const, // the OAuth callback arrives as a cross-site navigation
  path: "/api/swiggy", // never sent with page or asset requests
  maxAge,
});

export async function readSession(service: Service): Promise<SwiggySession | null> {
  const jar = await cookies();
  const name = cookieName(service);
  let sealed = "";
  for (let i = 0; i < MAX_CHUNKS; i++) sealed += jar.get(`${name}.${i}`)?.value ?? "";
  return sealed ? unseal<SwiggySession>(sealed, name) : null;
}

export async function writeSession(service: Service, session: SwiggySession | null) {
  const jar = await cookies();
  const name = cookieName(service);
  const sealed = session ? seal(session, name) : "";
  if (sealed.length > CHUNK * MAX_CHUNKS) throw new Error("Swiggy session is too large to store");
  for (let i = 0; i < MAX_CHUNKS; i++) {
    const part = sealed.slice(i * CHUNK, (i + 1) * CHUNK);
    if (part) jar.set(`${name}.${i}`, part, options(THIRTY_DAYS));
    else if (jar.has(`${name}.${i}`)) jar.set(`${name}.${i}`, "", options(0));
  }
}

export async function writeLoginAttempt(attempt: Omit<LoginAttempt, "expiresAt">) {
  const value = seal({ ...attempt, expiresAt: Date.now() + LOGIN_TTL_SEC * 1000 }, loginCookie());
  (await cookies()).set(loginCookie(), value, options(LOGIN_TTL_SEC));
}

/** Single use: reading the attempt also removes it. */
export async function takeLoginAttempt(): Promise<LoginAttempt | null> {
  const jar = await cookies();
  const sealed = jar.get(loginCookie())?.value;
  if (!sealed) return null;
  jar.set(loginCookie(), "", options(0));
  const attempt = unseal<LoginAttempt>(sealed, loginCookie());
  return attempt && attempt.expiresAt > Date.now() ? attempt : null;
}
