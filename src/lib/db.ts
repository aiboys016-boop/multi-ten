import { AsyncLocalStorage } from "node:async_hooks";
import { cache } from "react";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import { env } from "./env";

const requestDb = new AsyncLocalStorage<{ client: PrismaClient | null }>();

/**
 * Cloudflare Workers-safe Prisma client over Neon's WebSocket driver (@prisma/adapter-neon).
 * Reuses a single client per API request (via `runWithRequestDb`, disconnected in `finally`) or
 * per Server Component render (via `React.cache`), preventing unclosed pool leaks per query.
 */
export function createPrismaClient(url: string): PrismaClient {
  const adapter = new PrismaNeon({ connectionString: url });
  return new PrismaClient({ adapter });
}

const getRscClient = cache(() => createPrismaClient(env().DATABASE_URL));

function getClient(): PrismaClient {
  const store = requestDb.getStore();
  if (store) {
    if (!store.client) store.client = createPrismaClient(env().DATABASE_URL);
    return store.client;
  }
  return getRscClient();
}

/** Runs an API handler with one shared PrismaClient that disconnects cleanly when finished. */
export async function runWithRequestDb<T>(fn: () => Promise<T>): Promise<T> {
  const store: { client: PrismaClient | null } = { client: null };
  try {
    return await requestDb.run(store, fn);
  } finally {
    await store.client?.$disconnect().catch(() => null);
  }
}

export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const c = getClient();
    const value = Reflect.get(c, prop, c);
    return typeof value === "function" ? value.bind(c) : value;
  },
});
