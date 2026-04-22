import type { SavedTeam, TeamDraft } from '../../shared/teamTypes';

type ApiErrorPayload = {
  error?: string;
};

const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

async function readResponseError(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as ApiErrorPayload;

    if (typeof payload.error === 'string' && payload.error.trim().length > 0) {
      return payload.error;
    }
  } catch {
    // Fall through to the generic message below.
  }

  return `Request failed with status ${response.status}.`;
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(await readResponseError(response));
  }

  return (await response.json()) as T;
}

export type { SavedTeam, TeamDraft };

export type TeamRepository = {
  listTeams(deviceId: string): Promise<SavedTeam[]>;
  createTeam(deviceId: string, draft: TeamDraft): Promise<SavedTeam>;
};

export function createHttpTeamRepository(baseUrl = ''): TeamRepository {
  return {
    async listTeams(deviceId) {
      const query = new URLSearchParams({ deviceId });
      const response = await fetch(`${baseUrl}/api/teams?${query.toString()}`);
      return readJson<SavedTeam[]>(response);
    },
    async createTeam(deviceId, draft) {
      const response = await fetch(`${baseUrl}/api/teams`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify({
          deviceId,
          team: draft,
        }),
      });

      return readJson<SavedTeam>(response);
    },
  };
}
