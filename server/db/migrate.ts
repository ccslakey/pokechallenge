import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';

async function main() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required to run migrations.');
  }

  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  const pool = new Pool({
    connectionString: databaseUrl,
  });

  try {
    await pool.query(schema);
    console.log('Database schema applied successfully.');
  } finally {
    await pool.end();
  }
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
