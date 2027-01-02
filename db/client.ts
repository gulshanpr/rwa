import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

let instance: { db: Db; sql: postgres.Sql } | undefined;

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Whether the catalog is read from Postgres or from the Git copy under data/ and discovered/.
 * The site and the worker read the Git copy: it ships with every deploy, catalog-sync keeps Postgres
 * identical to it, and one load from Postgres costs about 0.6 MB of Neon's monthly transfer allowance.
 * Tools that need what only Postgres has (drafts) prefer "db". `CATALOG_SOURCE=files|db` overrides both.
 */
export function readsFromDatabase(prefer: "files" | "db" = "files"): boolean {
  return (process.env.CATALOG_SOURCE || prefer) === "db" && hasDatabase();
}

export function getDb(): Db {
  if (!instance) {
    const url = process.env.DATABASE_URL;
    if (!url)
      throw new Error(
        "DATABASE_URL is not set. For local use run `bun run db:local` and set DATABASE_URL=postgres://postgres@localhost:5433/postgres",
      );
    // PGlite's socket server accepts one connection and no prepared statements.
    const local = /localhost|127\.0\.0\.1/.test(url);
    // Neon's pooler (PgBouncer, transaction mode) does not support prepared statements.
    const pooled = /-pooler\./.test(url);
    const sql = postgres(url, {
      max: local ? 1 : 5,
      prepare: !local && !pooled,
      onnotice: () => {},
      // By default each failed connection makes the next wait longer, up to 20s. With the database unreachable,
      // every page in `next dev` then takes about a minute to fall back.
      ...(process.env.NODE_ENV === "development" && { backoff: () => 0.1 }),
    });
    instance = { db: drizzle(sql, { schema }), sql };
  }
  return instance.db;
}

export async function closeDb() {
  await instance?.sql.end({ timeout: 5 });
  instance = undefined;
}

export { schema };
