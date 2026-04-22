import 'dotenv/config';
import { createServer } from 'node:http';
import { Pool } from 'pg';
import { createApp } from './app.js';
import { PostgresTeamRepository } from './repositories/postgresTeamRepository.js';

const DEFAULT_PORT = 3001;

function getPort(): number {
  const value = Number.parseInt(process.env.PORT ?? `${DEFAULT_PORT}`, 10);
  return Number.isNaN(value) ? DEFAULT_PORT : value;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required to start the API server.');
  }

  const pool = new Pool({
    connectionString: databaseUrl,
  });
  const repository = new PostgresTeamRepository(pool);
  const app = createApp(repository);
  const server = createServer(app);
  const port = getPort();

  const shutdown = async () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown();
  });

  process.on('SIGTERM', () => {
    void shutdown();
  });

  server.listen(port, () => {
    console.log(`Team API listening on http://localhost:${port}`);
  });
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
