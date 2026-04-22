/// <reference types="node" />

import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PokemonRecord } from '../api/pokemon';
import {
  getDefensiveCoverage,
  getOffensiveCoverage,
  getTeamCoverage,
} from '../lib/teamCoverage';

function createPokemonRecord(
  id: number,
  name: string,
  types: PokemonRecord['types'],
): PokemonRecord {
  return {
    id,
    name,
    types,
    spriteUrl: '',
    legacyCryUrl: '',
  };
}

test('getOffensiveCoverage marks super-effective defending types as strong coverage', () => {
  const coverage = getOffensiveCoverage(['fire']);
  const strongAgainst = coverage
    .filter((entry) => entry.bestMultiplier > 1)
    .map((entry) => entry.defendingType);
  const coverageGaps = coverage
    .filter((entry) => entry.bestMultiplier <= 1)
    .map((entry) => entry.defendingType);

  assert.deepEqual(strongAgainst, ['grass', 'ice', 'bug', 'steel']);
  assert.ok(coverageGaps.includes('water'));
  assert.ok(coverageGaps.includes('dragon'));
});

test('getDefensiveCoverage applies dual-type multipliers and immunities correctly', () => {
  const coverage = getDefensiveCoverage([
    createPokemonRecord(130, 'gyarados', ['water', 'flying']),
  ]);
  const electricEntry = coverage.find((entry) => entry.attackType === 'electric');
  const groundEntry = coverage.find((entry) => entry.attackType === 'ground');

  assert.ok(electricEntry);
  assert.ok(groundEntry);
  assert.equal(electricEntry?.weakCount, 1);
  assert.equal(electricEntry?.label, 'risk');
  assert.equal(groundEntry?.immuneCount, 1);
  assert.equal(groundEntry?.label, 'safeguard');
});

test('getTeamCoverage uses duplicate team members in defensive counts and labels', () => {
  const charizard = createPokemonRecord(6, 'charizard', ['fire', 'flying']);
  const pokemonById = new Map<number, PokemonRecord>([[charizard.id, charizard]]);
  const coverage = getTeamCoverage([6, 6], pokemonById);
  const rockEntry = coverage.defense.find((entry) => entry.attackType === 'rock');

  assert.ok(rockEntry);
  assert.equal(rockEntry?.weakCount, 2);
  assert.equal(rockEntry?.label, 'risk');
  assert.ok(coverage.strongAgainst.includes('grass'));
  assert.ok(coverage.coverageGaps.includes('water'));
});
