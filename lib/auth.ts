import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { MongoClient } from "mongodb";
import { randomBytes } from "node:crypto";
import { getServers as getDnsServers, setServers as setDnsCallbackServers } from "node:dns";
import { setServers as setDnsPromiseServers } from "node:dns/promises";

const mongoUri = process.env.MONGODB_URI;
const authSecret = process.env.BETTER_AUTH_SECRET;
const baseUrl = process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

if (!mongoUri) {
  throw new Error("MONGODB_URI is missing. Add it to your .env file (see .env.example).");
}
if (!authSecret) {
  throw new Error("BETTER_AUTH_SECRET is missing. Add it to your .env file (see .env.example).");
}

// Windows/local setups sometimes expose a loopback-only resolver (127.0.0.1)
// that refuses the SRV lookup required by `mongodb+srv://` URIs. Default SRV
// lookups to public resolvers (override with MONGODB_DNS_SERVERS) so Atlas
// connections work consistently in both dev and production.
if (mongoUri.startsWith("mongodb+srv://")) {
  const dnsServers = (process.env.MONGODB_DNS_SERVERS ?? "8.8.8.8,1.1.1.1")
    .split(",")
    .map((server) => server.trim())
    .filter(Boolean);
  if (dnsServers.length) {
    // Node keeps separate c-ares resolvers for callback and promise DNS APIs;
    // the MongoDB driver resolves SRV records through `node:dns/promises`.
    setDnsCallbackServers(dnsServers);
    setDnsPromiseServers(dnsServers);
  }
}

// Re-use the MongoClient across Next.js hot reloads in development
const globalForAuth = globalThis as unknown as { __caterproMongo?: MongoClient };
const mongoClient = globalForAuth.__caterproMongo ?? new MongoClient(mongoUri, { serverSelectionTimeoutMS: 15000 });
if (process.env.NODE_ENV !== "production") globalForAuth.__caterproMongo = mongoClient;

// Use the database named in MONGODB_URI (e.g. .../caterpro). Atlas SRV URIs copied
// without a database name would otherwise fall back to the shared "test" database,
// so default to the CaterPro database used by the Express API.
function resolveDatabaseName(uri: string): string {
  try {
    const path = new URL(uri).pathname.replace(/^\/+/, "");
    const fromUri = path.split("/")[0];
    if (fromUri) return decodeURIComponent(fromUri);
  } catch {
    // fall through to default
  }
  return "caterpro";
}

const db = mongoClient.db(resolveDatabaseName(mongoUri));

const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

const localOrigins =
  process.env.NODE_ENV === "production" ? [] : ["http://localhost:3000", "http://127.0.0.1:3000"];

const trustedOrigins = Array.from(
  new Set(
    [baseUrl, process.env.NEXT_PUBLIC_APP_URL, ...localOrigins].filter((origin): origin is string => Boolean(origin)),
  ),
);

export const auth = betterAuth({
  appName: "CaterPro",
  baseURL: baseUrl,
  secret: authSecret,
  trustedOrigins,
  database: mongodbAdapter(db, { client: mongoClient }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 64,
    autoSignIn: true,
  },
  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          prompt: "select_account",
        },
      }
    : {},
  user: {
    additionalFields: {
      // Role & activation can only be changed by the Admin API — never from the client
      role: {
        type: "string",
        required: false,
        defaultValue: "customer",
        input: false,
      },
      isActive: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
      // Personal profile fields (safe for the user to update)
      phone: { type: "string", required: false, input: true },
      address: { type: "string", required: false, input: true },
      // Catering business profile fields (used by managers, editable by the owner)
      businessName: { type: "string", required: false, input: true },
      businessDescription: { type: "string", required: false, input: true },
      contactNumber: { type: "string", required: false, input: true },
      businessAddress: { type: "string", required: false, input: true },
      businessImage: { type: "string", required: false, input: true },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh session once a day
  },
  advanced: {
    database: {
      // Match the Express API's BetterAuth setup: plain 32-char hex ids so the
      // server can look up `user._id` from the JWT `sub` claim.
      generateId: () => randomBytes(16).toString("hex"),
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Defence in depth: every sign-up starts as an active customer.
        before: async (user) => ({ data: { ...user, role: "customer", isActive: true } }),
      },
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 8 },
      "/sign-up/email": { window: 60, max: 5 },
      "/forget-password": { window: 300, max: 5 },
    },
  },
  plugins: [
    jwt({
      jwt: {
        expirationTime: "7d",
        definePayload: ({ user }) => ({
          id: user.id,
          email: user.email,
          name: user.name,
          role: (user as { role?: string }).role ?? "customer",
        }),
      },
    }),
    nextCookies(),
  ],
});

export type AuthSession = typeof auth.$Infer.Session;
