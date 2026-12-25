import { createHmac, pbkdf2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(pbkdf2);
// Hosted Workers cap PBKDF2 at 100,000 iterations even when local workerd accepts more.
const iterations = 100_000;
const algorithm = "pbkdf2-sha256-hmac";

async function passwordDigest(password: string, salt: Buffer) {
  const pepper = process.env.PASSWORD_PEPPER;
  if (!pepper) throw new Error("PASSWORD_PEPPER must be set");
  const key = await derive(password, salt, iterations, 32, "sha256");
  return createHmac("sha256", pepper).update(key).digest();
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await passwordDigest(password, salt);
  return [algorithm, iterations, salt.toString("base64url"), hash.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, encoded: string) {
  const [format, rounds, salt, hash] = encoded.split("$");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const bytes = Buffer.from(salt, "base64url");
  let actual: Buffer;
  if (format === algorithm && Number(rounds) === iterations) {
    actual = await passwordDigest(password, bytes);
  } else if (format === "pbkdf2-sha256" && rounds === "600000") {
    // Earlier local installations could create these hashes.
    actual = await derive(password, bytes, 600_000, 32, "sha256");
  } else {
    return false;
  }
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
