import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { getAdminSettings } from "@/lib/store";

function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function superAdminEmails() {
  return (process.env.SUPER_ADMIN_EMAILS ?? "admin@kwizmash.local")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET ?? "kwizmash-prototype-dev-secret-change-me",
  providers: [
    ...(googleConfigured()
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
    Credentials({
      id: "demo",
      name: "Demo",
      credentials: {
        email: { label: "Email", type: "email" },
        name: { label: "Name", type: "text" },
      },
      async authorize(credentials) {
        const settings = await getAdminSettings();
        if (!settings.demoAuthEnabled) return null;
        const email = String(credentials?.email ?? "")
          .trim()
          .toLowerCase();
        const name = String(credentials?.name ?? "").trim() || email.split("@")[0];
        if (!email || !email.includes("@")) return null;
        const listed = settings.accounts.find((account) => account.email.toLowerCase() === email);
        if (settings.accounts.length > 0 && !listed && !superAdminEmails().includes(email)) {
          return null;
        }
        return {
          id: email,
          email,
          name: listed?.name ?? name,
        };
      },
    }),
  ],
  pages: {
    signIn: "/sign-in",
  },
  callbacks: {
    async signIn({ user }) {
      const email = String(user.email ?? "")
        .trim()
        .toLowerCase();
      if (!email) return false;
      if (superAdminEmails().includes(email)) return true;
      const settings = await getAdminSettings();
      if (settings.accounts.length === 0) return true;
      return settings.accounts.some((account) => account.email.toLowerCase() === email);
    },
    async jwt({ token, user }) {
      if (user?.email) {
        token.email = user.email;
        token.name = user.name;
      }
      const email = String(token.email ?? "").toLowerCase();
      token.role = superAdminEmails().includes(email) ? "admin" : "host";
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.email = String(token.email ?? "");
        session.user.name = String(token.name ?? "");
        session.user.role = token.role === "admin" ? "admin" : "host";
      }
      return session;
    },
  },
});

export function authCapabilities() {
  return {
    googleConfigured: googleConfigured(),
    phoneConfigured: Boolean(
      process.env.TWILIO_ACCOUNT_SID &&
        process.env.TWILIO_AUTH_TOKEN &&
        process.env.TWILIO_FROM_NUMBER,
    ),
  };
}
