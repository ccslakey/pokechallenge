/// <reference types="node" />

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PokemonRecord } from '../api/pokemon';
import { SavedTeamsList } from '../components/SavedTeamsList';
import { TeamBuilder } from '../components/TeamBuilder';
import type { SavedTeam } from '../lib/teamRepository';
import { getTeamCoverage } from '../lib/teamCoverage';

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

test('TeamBuilder renders an empty coverage state for a new draft', () => {
  const markup = renderToStaticMarkup(
    <TeamBuilder
      draftName=""
      draftPokemonIds={[]}
      pokemonById={new Map()}
      isSaving={false}
      canSave={false}
      saveMessage=""
      saveErrorMessage=""
      coverage={null}
      coverageState="empty"
      onDraftNameChange={() => {}}
      onRemoveMember={() => {}}
      onSave={() => {}}
    />,
  );

  assert.match(markup, /Type Coverage/);
  assert.match(markup, /Add at least one team member to inspect coverage\./);
});

test('TeamBuilder renders offensive and defensive coverage for a partial team', () => {
  const charizard = createPokemonRecord(6, 'charizard', ['fire', 'flying']);
  const pokemonById = new Map<number, PokemonRecord>([[charizard.id, charizard]]);
  const coverage = getTeamCoverage([6], pokemonById);
  const markup = renderToStaticMarkup(
    <TeamBuilder
      draftName="Skyfire"
      draftPokemonIds={[6]}
      pokemonById={pokemonById}
      isSaving={false}
      canSave={true}
      saveMessage=""
      saveErrorMessage=""
      coverage={coverage}
      coverageState="ready"
      onDraftNameChange={() => {}}
      onRemoveMember={() => {}}
      onSave={() => {}}
    />,
  );

  assert.match(markup, /Strong Against/);
  assert.match(markup, /Coverage Gaps/);
  assert.match(markup, /Defensive Profile/);
  assert.match(markup, /Grass/);
  assert.match(markup, /Water/);
});

test('SavedTeamsList renders compact coverage summaries and defers them while pokemon data loads', () => {
  const charizard = createPokemonRecord(6, 'charizard', ['fire', 'flying']);
  const blastoise = createPokemonRecord(9, 'blastoise', ['water']);
  const pokemonById = new Map<number, PokemonRecord>([
    [charizard.id, charizard],
    [blastoise.id, blastoise],
  ]);
  const team: SavedTeam = {
    id: 'team-1',
    name: 'Rivals',
    pokemonIds: [6, 9],
    createdAt: '2026-04-22T20:15:00.000Z',
    updatedAt: '2026-04-22T20:15:00.000Z',
  };

  const readyMarkup = renderToStaticMarkup(
    <SavedTeamsList
      teams={[team]}
      pokemonById={pokemonById}
      loadState="success"
      errorMessage=""
      isPokemonDataReady={true}
    />,
  );

  assert.match(readyMarkup, /Strong Against/);
  assert.match(readyMarkup, /Team Risks/);

  const loadingMarkup = renderToStaticMarkup(
    <SavedTeamsList
      teams={[team]}
      pokemonById={new Map()}
      loadState="success"
      errorMessage=""
      isPokemonDataReady={false}
    />,
  );

  assert.match(loadingMarkup, /Coverage appears after Pokémon data loads\./);
});
