export type PokemonRecord = {
  id: number;
  name: string;
  spriteUrl: string;
  legacyCryUrl: string;
  types: string[];
};

type PokemonListResponse = {
  results: Array<{
    name: string;
    url: string;
  }>;
};

type PokemonDetailResponse = {
  id: number;
  name: string;
  sprites: {
    front_default: string | null;
  };
  cries: {
    legacy: string | null;
  };
  types: Array<{
    slot: number;
    type: {
      name: string;
    };
  }>;
};

const ORIGINAL_POKEMON_COUNT = 151;
const ORIGINAL_POKEMON_URL = `https://pokeapi.co/api/v2/pokemon?limit=${ORIGINAL_POKEMON_COUNT}&offset=0`;

function normalizePokemon(detail: PokemonDetailResponse): PokemonRecord {
  const orderedTypes = [...detail.types]
    .sort((left, right) => left.slot - right.slot)
    .map(({ type }) => type.name);

  return {
    id: detail.id,
    name: detail.name,
    spriteUrl: detail.sprites.front_default ?? '',
    legacyCryUrl: detail.cries.legacy ?? '',
    types: orderedTypes,
  };
}

async function fetchPokemonDetail(
  url: string,
  signal?: AbortSignal,
): Promise<PokemonRecord> {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error('Failed to load Pokémon details from PokéAPI.');
  }

  const detail = (await response.json()) as PokemonDetailResponse;
  return normalizePokemon(detail);
}

export async function fetchOriginalPokemon(
  signal?: AbortSignal,
): Promise<PokemonRecord[]> {
  const response = await fetch(ORIGINAL_POKEMON_URL, { signal });

  if (!response.ok) {
    throw new Error('Failed to load the original 151 Pokémon.');
  }

  const payload = (await response.json()) as PokemonListResponse;
  const pokemon = await Promise.all(
    payload.results.map(({ url }) => fetchPokemonDetail(url, signal)),
  );

  return [...pokemon].sort((left, right) => left.id - right.id);
}
