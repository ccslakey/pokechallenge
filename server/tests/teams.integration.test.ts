import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createRequest, createResponse } from 'node-mocks-http';
import type { SavedTeam, TeamDraft } from '../../shared/teamTypes.js';
import { createApp } from '../app.js';
import type { TeamStore } from '../teamStore.js';

type StoredTeamRecord = {
  deviceId: string;
  team: SavedTeam;
};

class InMemoryTeamStore implements TeamStore {
  private teams: StoredTeamRecord[] = [];
  private nextId = 1;

  async listTeams(deviceId: string): Promise<SavedTeam[]> {
    return this.teams
      .filter((team) => team.deviceId === deviceId)
      .map(({ team }) => team)
      .sort((left: SavedTeam, right: SavedTeam) =>
        right.createdAt.localeCompare(left.createdAt),
      );
  }

  async createTeam(deviceId: string, draft: TeamDraft): Promise<SavedTeam> {
    const createdAt = new Date(Date.now() + this.nextId).toISOString();
    const team: SavedTeam = {
      id: `team-${this.nextId}`,
      name: draft.name,
      pokemonIds: [...draft.pokemonIds],
      createdAt,
      updatedAt: createdAt,
    };

    this.nextId += 1;
    this.teams.push({
      deviceId,
      team,
    });

    return team;
  }
}

type MockRequestOptions = {
  method: 'GET' | 'POST';
  url: string;
  body?: unknown;
};

async function executeRequest(
  store: TeamStore,
  options: MockRequestOptions,
): Promise<{ status: number; body: unknown }> {
  const app = createApp(store, {
    skipJsonParsing: true,
  });
  const request = createRequest({
    method: options.method,
    url: options.url,
    body: options.body,
    headers: {
      'content-type': 'application/json',
    },
  });
  const response = createResponse({
    eventEmitter: EventEmitter,
  });

  await new Promise<void>((resolve, reject) => {
    response.on('end', resolve);
    response.on('error', reject);

    app.handle(request, response, (error: unknown) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });

  return {
    status: response.statusCode,
    body: response._getJSONData(),
  };
}

test('POST /api/teams creates a team and GET /api/teams returns it for the same device', async () => {
  const store = new InMemoryTeamStore();
  const createResponse = await executeRequest(store, {
    method: 'POST',
    url: '/api/teams',
    body: {
      deviceId: 'device-alpha',
      team: {
        name: 'Alpha Squad',
        pokemonIds: [1, 4, 7],
      },
    },
  });

  assert.equal(createResponse.status, 201);

  const createdTeam = createResponse.body as SavedTeam;
  assert.equal(createdTeam.name, 'Alpha Squad');
  assert.deepEqual(createdTeam.pokemonIds, [1, 4, 7]);

  const listResponse = await executeRequest(store, {
    method: 'GET',
    url: '/api/teams?deviceId=device-alpha',
  });

  assert.equal(listResponse.status, 200);

  const teams = listResponse.body as SavedTeam[];
  assert.equal(teams.length, 1);
  assert.equal(teams[0].id, createdTeam.id);
});

test('POST /api/teams rejects invalid payloads', async () => {
  const response = await executeRequest(new InMemoryTeamStore(), {
    method: 'POST',
    url: '/api/teams',
    body: {
      deviceId: 'device-alpha',
      team: {
        name: 'Broken Team',
        pokemonIds: [1, 999],
      },
    },
  });

  assert.equal(response.status, 400);
  assert.match((response.body as { error: string }).error, /1 to 6 Pokémon IDs/);
});

test('GET /api/teams isolates results by deviceId', async () => {
  const store = new InMemoryTeamStore();

  await store.createTeam('device-alpha', {
    name: 'Alpha Squad',
    pokemonIds: [25],
  });

  await store.createTeam('device-beta', {
    name: 'Beta Squad',
    pokemonIds: [133],
  });

  const response = await executeRequest(store, {
    method: 'GET',
    url: '/api/teams?deviceId=device-beta',
  });

  assert.equal(response.status, 200);

  const teams = response.body as SavedTeam[];
  assert.equal(teams.length, 1);
  assert.equal(teams[0].name, 'Beta Squad');
  assert.deepEqual(teams[0].pokemonIds, [133]);
});
