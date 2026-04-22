import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';
import type { SavedTeam, TeamDraft } from '../../shared/teamTypes.js';
import type { TeamStore } from '../teamStore.js';

type TeamRow = QueryResultRow & {
  id: string;
  name: string;
  created_at: Date;
  updated_at: Date;
  pokemon_ids: Array<number | string> | null;
};

type InsertedTeamRow = QueryResultRow & {
  id: string;
  name: string;
  created_at: Date;
  updated_at: Date;
};

function toIsoString(value: Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function normalizePokemonIds(value: Array<number | string> | null): number[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((pokemonId) => Number(pokemonId));
}

export class PostgresTeamRepository implements TeamStore {
  constructor(private readonly pool: Pool) {}

  async listTeams(deviceId: string): Promise<SavedTeam[]> {
    const result = await this.pool.query<TeamRow>(
      `
        select
          teams.id,
          teams.name,
          teams.created_at,
          teams.updated_at,
          coalesce(
            array_agg(team_members.pokemon_id order by team_members.slot_index)
              filter (where team_members.pokemon_id is not null),
            '{}'
          ) as pokemon_ids
        from teams
        left join team_members on team_members.team_id = teams.id
        where teams.device_id = $1
        group by teams.id
        order by teams.created_at desc
      `,
      [deviceId],
    );

    return result.rows.map((row): SavedTeam => ({
      id: row.id,
      name: row.name,
      pokemonIds: normalizePokemonIds(row.pokemon_ids),
      createdAt: toIsoString(row.created_at),
      updatedAt: toIsoString(row.updated_at),
    }));
  }

  async createTeam(deviceId: string, draft: TeamDraft): Promise<SavedTeam> {
    const client = await this.pool.connect();

    try {
      await client.query('begin');

      const teamId = randomUUID();
      const insertedTeam = await this.insertTeam(client, teamId, deviceId, draft.name);

      for (const [slotIndex, pokemonId] of draft.pokemonIds.entries()) {
        await client.query(
          `
            insert into team_members (team_id, slot_index, pokemon_id)
            values ($1, $2, $3)
          `,
          [teamId, slotIndex, pokemonId],
        );
      }

      await client.query('commit');

      return {
        id: insertedTeam.id,
        name: insertedTeam.name,
        pokemonIds: [...draft.pokemonIds],
        createdAt: toIsoString(insertedTeam.created_at),
        updatedAt: toIsoString(insertedTeam.updated_at),
      };
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
  }

  private async insertTeam(
    client: PoolClient,
    teamId: string,
    deviceId: string,
    name: string,
  ): Promise<InsertedTeamRow> {
    const result = await client.query<InsertedTeamRow>(
      `
        insert into teams (id, device_id, name)
        values ($1, $2, $3)
        returning id, name, created_at, updated_at
      `,
      [teamId, deviceId, name],
    );

    return result.rows[0];
  }
}
