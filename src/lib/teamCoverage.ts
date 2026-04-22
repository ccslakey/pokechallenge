import type { PokemonRecord } from '../api/pokemon';

export const POKEMON_TYPES = [
  'normal',
  'fire',
  'water',
  'electric',
  'grass',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'dark',
  'steel',
  'fairy',
] as const;

export type PokemonType = (typeof POKEMON_TYPES)[number];
export type TeamCoverageLabel = 'risk' | 'safeguard' | 'neutral';

export type OffensiveCoverageEntry = {
  defendingType: PokemonType;
  bestMultiplier: number;
};

export type DefensiveCoverageEntry = {
  attackType: PokemonType;
  weakCount: number;
  resistCount: number;
  immuneCount: number;
  label: TeamCoverageLabel;
};

export type TeamCoverageSummary = {
  offense: OffensiveCoverageEntry[];
  defense: DefensiveCoverageEntry[];
  strongAgainst: PokemonType[];
  coverageGaps: PokemonType[];
  teamRisks: PokemonType[];
  teamSafeguards: PokemonType[];
};

type TypeEffectivenessChart = Record<PokemonType, Partial<Record<PokemonType, number>>>;

const TYPE_INDEX = new Map(POKEMON_TYPES.map((type, index) => [type, index]));
const POKEMON_TYPE_SET = new Set<string>(POKEMON_TYPES);

const TYPE_EFFECTIVENESS_CHART: TypeEffectivenessChart = {
  normal: { rock: 0.5, ghost: 0, steel: 0.5 },
  fire: {
    fire: 0.5,
    water: 0.5,
    grass: 2,
    ice: 2,
    bug: 2,
    rock: 0.5,
    dragon: 0.5,
    steel: 2,
  },
  water: {
    fire: 2,
    water: 0.5,
    grass: 0.5,
    ground: 2,
    rock: 2,
    dragon: 0.5,
  },
  electric: {
    water: 2,
    electric: 0.5,
    grass: 0.5,
    ground: 0,
    flying: 2,
    dragon: 0.5,
  },
  grass: {
    fire: 0.5,
    water: 2,
    grass: 0.5,
    poison: 0.5,
    ground: 2,
    flying: 0.5,
    bug: 0.5,
    rock: 2,
    dragon: 0.5,
    steel: 0.5,
  },
  ice: {
    fire: 0.5,
    water: 0.5,
    grass: 2,
    ice: 0.5,
    ground: 2,
    flying: 2,
    dragon: 2,
    steel: 0.5,
  },
  fighting: {
    normal: 2,
    ice: 2,
    poison: 0.5,
    flying: 0.5,
    psychic: 0.5,
    bug: 0.5,
    rock: 2,
    ghost: 0,
    dark: 2,
    steel: 2,
    fairy: 0.5,
  },
  poison: {
    grass: 2,
    poison: 0.5,
    ground: 0.5,
    rock: 0.5,
    ghost: 0.5,
    steel: 0,
    fairy: 2,
  },
  ground: {
    fire: 2,
    electric: 2,
    grass: 0.5,
    poison: 2,
    flying: 0,
    bug: 0.5,
    rock: 2,
    steel: 2,
  },
  flying: {
    electric: 0.5,
    grass: 2,
    fighting: 2,
    bug: 2,
    rock: 0.5,
    steel: 0.5,
  },
  psychic: {
    fighting: 2,
    poison: 2,
    psychic: 0.5,
    dark: 0,
    steel: 0.5,
  },
  bug: {
    fire: 0.5,
    grass: 2,
    fighting: 0.5,
    poison: 0.5,
    flying: 0.5,
    psychic: 2,
    ghost: 0.5,
    dark: 2,
    steel: 0.5,
    fairy: 0.5,
  },
  rock: {
    fire: 2,
    ice: 2,
    fighting: 0.5,
    ground: 0.5,
    flying: 2,
    bug: 2,
    steel: 0.5,
  },
  ghost: {
    normal: 0,
    psychic: 2,
    ghost: 2,
    dark: 0.5,
  },
  dragon: {
    dragon: 2,
    steel: 0.5,
    fairy: 0,
  },
  dark: {
    fighting: 0.5,
    psychic: 2,
    ghost: 2,
    dark: 0.5,
    fairy: 0.5,
  },
  steel: {
    fire: 0.5,
    water: 0.5,
    electric: 0.5,
    ice: 2,
    rock: 2,
    steel: 0.5,
    fairy: 2,
  },
  fairy: {
    fire: 0.5,
    fighting: 2,
    poison: 0.5,
    dragon: 2,
    dark: 2,
    steel: 0.5,
  },
};

function isPokemonType(value: string): value is PokemonType {
  return POKEMON_TYPE_SET.has(value);
}

function getNormalizedTypes(types: readonly string[]): PokemonType[] {
  return types.filter(isPokemonType);
}

function sortPokemonTypes(types: readonly PokemonType[]): PokemonType[] {
  return [...types].sort(
    (left, right) =>
      (TYPE_INDEX.get(left) ?? Number.MAX_SAFE_INTEGER) -
      (TYPE_INDEX.get(right) ?? Number.MAX_SAFE_INTEGER),
  );
}

export function getTypeMultiplier(
  attackType: PokemonType,
  defendingType: PokemonType,
): number {
  return TYPE_EFFECTIVENESS_CHART[attackType][defendingType] ?? 1;
}

export function getOffensiveCoverage(
  attackTypes: readonly PokemonType[],
): OffensiveCoverageEntry[] {
  const uniqueAttackTypes = [...new Set(sortPokemonTypes(attackTypes))];

  return POKEMON_TYPES.map((defendingType) => ({
    defendingType,
    bestMultiplier: uniqueAttackTypes.reduce(
      (bestMultiplier, attackType) =>
        Math.max(bestMultiplier, getTypeMultiplier(attackType, defendingType)),
      1,
    ),
  }));
}

function getIncomingMultiplier(
  attackType: PokemonType,
  defendingTypes: readonly PokemonType[],
): number {
  return defendingTypes.reduce(
    (multiplier, defendingType) =>
      multiplier * getTypeMultiplier(attackType, defendingType),
    1,
  );
}

export function getDefensiveCoverage(
  pokemon: readonly Pick<PokemonRecord, 'types'>[],
): DefensiveCoverageEntry[] {
  return POKEMON_TYPES.map((attackType) => {
    let weakCount = 0;
    let resistCount = 0;
    let immuneCount = 0;

    for (const member of pokemon) {
      const memberTypes = getNormalizedTypes(member.types);
      const multiplier = getIncomingMultiplier(attackType, memberTypes);

      if (multiplier === 0) {
        immuneCount += 1;
      } else if (multiplier > 1) {
        weakCount += 1;
      } else if (multiplier < 1) {
        resistCount += 1;
      }
    }

    const label: TeamCoverageLabel =
      weakCount > resistCount + immuneCount
        ? 'risk'
        : weakCount < resistCount + immuneCount
          ? 'safeguard'
          : 'neutral';

    return {
      attackType,
      weakCount,
      resistCount,
      immuneCount,
      label,
    };
  });
}

export function getTeamCoverage(
  pokemonIds: readonly number[],
  pokemonById: ReadonlyMap<number, PokemonRecord>,
): TeamCoverageSummary {
  const pokemon = pokemonIds.flatMap((pokemonId) => {
    const member = pokemonById.get(pokemonId);
    return member ? [member] : [];
  });

  const attackTypes = pokemon.flatMap((member) => getNormalizedTypes(member.types));
  const offense = getOffensiveCoverage(attackTypes);
  const defense = getDefensiveCoverage(pokemon);
  const strongAgainst = offense
    .filter((entry) => entry.bestMultiplier > 1)
    .map(({ defendingType }) => defendingType);
  const coverageGaps = offense
    .filter((entry) => entry.bestMultiplier <= 1)
    .map(({ defendingType }) => defendingType);
  const teamRisks = defense
    .filter((entry) => entry.label === 'risk')
    .map(({ attackType }) => attackType);
  const teamSafeguards = defense
    .filter((entry) => entry.label === 'safeguard')
    .map(({ attackType }) => attackType);

  return {
    offense,
    defense,
    strongAgainst,
    coverageGaps,
    teamRisks,
    teamSafeguards,
  };
}
