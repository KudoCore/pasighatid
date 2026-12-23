import Credentials from "next-auth/providers/credentials";
import { type NextAuthOptions, getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { pool, one, field } from "./db";
export const demo =
  !field &&
  (process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test");
const limits = new Map<string, { start: number; n: number }>();
export function allow(key: string, max: number, window = 60000) {
  const now = Date.now();
  if (limits.size > 5000)
    for (const [k, x] of limits) if (now - x.start > 600000) limits.delete(k);
  let hit = limits.get(key);
  if (!hit || now - hit.start >= window) {
    hit = { start: now, n: 0 };
    limits.set(key, hit);
  }
  return ++hit.n <= max;
}
export const options: NextAuthOptions = {
  providers: [
    Credentials({
      name: "Staff",
      credentials: { username: {}, password: {} },
      async authorize(c) {
        if (
          !c ||
          !/^\w{2,30}$/.test(c.username) ||
          c.password.length > 72 ||
          !allow("login" + c.username, 15)
        )
          return null;
        const u = await one(
          pool,
          "select * from users where id=$1 and enabled",
          [c.username],
        );
        if (
          !u ||
          (!field && !demo && ["driver", "conductor"].includes(u.role)) ||
          !(await bcrypt.compare(c.password, u.hash))
        )
          return null;
        return { id: u.id, name: u.id, email: null, image: String(u.revision) };
      },
    }),
  ],
  session: { strategy: "jwt", maxAge: 8 * 3600 },
  pages: { signIn: "/staff/login" },
  callbacks: {
    async session({ session, token }) {
      session.user = { name: token.sub, image: token.picture };
      return session;
    },
  },
};
export type Actor = { id: string; role: string };
export async function actor(): Promise<Actor | undefined> {
  const s = await getServerSession(options);
  if (!s?.user?.name) return;
  const u = await one(
    pool,
    "select id,role from users where id=$1 and revision=$2 and enabled",
    [s.user.name, s.user.image],
  );
  if (u && (field || demo || ["admin", "dispatcher"].includes(u.role)))
    return u as Actor;
}
