export const MAX_TEAM_SIZE = 6;
export const MIN_POKEMON_ID = 1;
export const MAX_POKEMON_ID = 151;

export type TeamDraft = {
  name: string;
  pokemonIds: number[];
};

export type SavedTeam = {
  id: string;
  name: string;
  pokemonIds: number[];
  createdAt: string;
  updatedAt: string;
};
