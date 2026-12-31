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





const isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);

if (mongoUri.startsWith("mongodb+srv://") && !isVercel) {
  const dnsServers = (process.env.MONGODB_DNS_SERVERS ?? "8.8.8.8,1.1.1.1")
    .split(",")
    .map((server) => server.trim())
    .filter(Boolean);
  if (dnsServers.length) {
    setDnsCallbackServers(dnsServers);
    setDnsPromiseServers(dnsServers);
  }
}


const globalForAuth = globalThis as unknown as { __caterproMongo?: MongoClient };
const mongoClient = globalForAuth.__caterproMongo ?? new MongoClient(mongoUri, { serverSelectionTimeoutMS: 15000 });
if (process.env.NODE_ENV !== "production") globalForAuth.__caterproMongo = mongoClient;




function resolveDatabaseName(uri: string): string {
  try {
    const path = new URL(uri).pathname.replace(/^\/+/, "");
    const fromUri = path.split("/")[0];
    if (fromUri) return decodeURIComponent(fromUri);
  } catch {
    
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
      
      phone: { type: "string", required: false, input: true },
      address: { type: "string", required: false, input: true },
      
      businessName: { type: "string", required: false, input: true },
      businessDescription: { type: "string", required: false, input: true },
      contactNumber: { type: "string", required: false, input: true },
      businessAddress: { type: "string", required: false, input: true },
      businessImage: { type: "string", required: false, input: true },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, 
    updateAge: 60 * 60 * 24, 
  },
  advanced: {
    database: {
      
      
      generateId: () => randomBytes(16).toString("hex"),
    },
  },
  databaseHooks: {
    user: {
      create: {
        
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
