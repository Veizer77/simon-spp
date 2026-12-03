import { neon } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';

let cachedUrl: string | undefined;
let cachedDb: NeonHttpDatabase<typeof schema> | null = null;

export function getDb(): NeonHttpDatabase<typeof schema> | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  if (cachedDb && cachedUrl === url) return cachedDb;
  const sql = neon(url);
  cachedUrl = url;
  cachedDb = drizzle(sql, { schema });
  return cachedDb;
}
