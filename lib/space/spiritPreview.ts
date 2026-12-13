import "server-only";
import { cookies } from "next/headers";
import { isSpirit, type Spirit } from "./spiritBlessing";

const COOKIE = "classflow-spirit-preview";

export async function readSpiritPreview(userId: string): Promise<Spirit | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  const [owner, element] = value?.split(".") ?? [];
  return owner === userId && isSpirit(element) ? element : null;
}

export async function writeSpiritPreview(userId: string, spirit: Spirit | null) {
  const jar = await cookies();
  if (!spirit) {
    jar.delete(COOKIE);
    return;
  }
  jar.set(COOKIE, `${userId}.${spirit}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/",
  });
}
