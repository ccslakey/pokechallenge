import express from 'express';
import {
  MAX_POKEMON_ID,
  MAX_TEAM_SIZE,
  MIN_POKEMON_ID,
  type TeamDraft,
} from '../shared/teamTypes.js';
import type { TeamStore } from './teamStore.js';

type TeamApiRequestBody = {
  deviceId?: unknown;
  team?: unknown;
};

type CreateAppOptions = {
  skipJsonParsing?: boolean;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected server error.';
}

function isValidPokemonId(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= MIN_POKEMON_ID &&
    value <= MAX_POKEMON_ID
  );
}

function normalizeDeviceId(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

function normalizeTeamDraft(value: unknown): TeamDraft | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const { name, pokemonIds } = value as Record<string, unknown>;

  if (typeof name !== 'string') {
    return null;
  }

  const normalizedName = name.trim();

  if (normalizedName.length === 0 || !Array.isArray(pokemonIds)) {
    return null;
  }

  if (
    pokemonIds.length === 0 ||
    pokemonIds.length > MAX_TEAM_SIZE ||
    !pokemonIds.every(isValidPokemonId)
  ) {
    return null;
  }

  return {
    name: normalizedName,
    pokemonIds: [...pokemonIds],
  };
}

export function createApp(
  repository: TeamStore,
  options: CreateAppOptions = {},
) {
  const app = express();

  app.disable('x-powered-by');

  if (!options.skipJsonParsing) {
    app.use(express.json());
  }

  app.get('/healthz', (_request, response) => {
    response.status(200).json({ ok: true });
  });

  app.get('/api/teams', async (request, response) => {
    const deviceId = normalizeDeviceId(request.query.deviceId);

    if (!deviceId) {
      response.status(400).json({
        error: 'The deviceId query parameter is required.',
      });
      return;
    }

    try {
      const teams = await repository.listTeams(deviceId);
      response.status(200).json(teams);
    } catch (error) {
      response.status(500).json({
        error: `Failed to load teams. ${getErrorMessage(error)}`,
      });
    }
  });

  app.post('/api/teams', async (request, response) => {
    const body = request.body as TeamApiRequestBody | undefined;
    const deviceId = normalizeDeviceId(body?.deviceId);
    const teamDraft = normalizeTeamDraft(body?.team);

    if (!deviceId) {
      response.status(400).json({
        error: 'A non-empty deviceId is required.',
      });
      return;
    }

    if (!teamDraft) {
      response.status(400).json({
        error:
          'Team payload must include a name and 1 to 6 Pokémon IDs between 1 and 151.',
      });
      return;
    }

    try {
      const team = await repository.createTeam(deviceId, teamDraft);
      response.status(201).json(team);
    } catch (error) {
      response.status(500).json({
        error: `Failed to save team. ${getErrorMessage(error)}`,
      });
    }
  });

  return app;
}
