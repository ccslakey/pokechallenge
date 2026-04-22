import type { SavedTeam, TeamDraft } from '../shared/teamTypes.js';

export type TeamStore = {
  listTeams(deviceId: string): Promise<SavedTeam[]>;
  createTeam(deviceId: string, draft: TeamDraft): Promise<SavedTeam>;
};
