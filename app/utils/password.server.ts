import { pbkdf2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(pbkdf2);
const iterations = 600_000;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, iterations, 32, "sha256");
  return `pbkdf2-sha256$${iterations}$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function verifyPassword(password: string, encoded: string) {
  const [algorithm, rounds, salt, hash] = encoded.split("$");
  if (algorithm !== "pbkdf2-sha256" || Number(rounds) !== iterations || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const actual = await derive(password, Buffer.from(salt, "base64url"), iterations, 32, "sha256");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
