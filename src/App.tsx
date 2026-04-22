import { useDeferredValue, useEffect, useState } from 'react';
import { fetchOriginalPokemon, type PokemonRecord } from './api/pokemon';
import { PokemonCard } from './components/PokemonCard';
import { SavedTeamsList } from './components/SavedTeamsList';
import { TeamBuilder } from './components/TeamBuilder';
import { getDeviceId } from './lib/deviceId';
import { formatPokemonName } from './lib/formatPokemonName';
import {
  createHttpTeamRepository,
  type SavedTeam,
  type TeamDraft,
} from './lib/teamRepository';
import { getTeamCoverage } from './lib/teamCoverage';
import './App.css';
import { MAX_TEAM_SIZE } from '../shared/teamTypes';

type LoadState = 'idle' | 'loading' | 'success' | 'error';

const EMPTY_TYPE_FILTER = '';
const teamRepository = createHttpTeamRepository();

function App() {
  const [pokemon, setPokemon] = useState<PokemonRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState(EMPTY_TYPE_FILTER);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [savedTeams, setSavedTeams] = useState<SavedTeam[]>([]);
  const [savedTeamsLoadState, setSavedTeamsLoadState] = useState<LoadState>('idle');
  const [savedTeamsErrorMessage, setSavedTeamsErrorMessage] = useState('');
  const [draftName, setDraftName] = useState('');
  const [draftPokemonIds, setDraftPokemonIds] = useState<number[]>([]);
  const [teamSaveState, setTeamSaveState] = useState<'idle' | 'saving' | 'error'>(
    'idle',
  );
  const [teamSaveMessage, setTeamSaveMessage] = useState('');
  const [teamSaveErrorMessage, setTeamSaveErrorMessage] = useState('');
  const [deviceId] = useState(() => getDeviceId());

  const deferredSearchTerm = useDeferredValue(searchTerm.trim().toLowerCase());

  useEffect(() => {
    const controller = new AbortController();

    async function loadPokemon() {
      try {
        setLoadState('loading');
        setErrorMessage('');

        const records = await fetchOriginalPokemon(controller.signal);
        setPokemon(records);
        setLoadState('success');
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : 'Something went wrong while loading Pokémon.';

        setErrorMessage(message);
        setLoadState('error');
      }
    }

    void loadPokemon();

    return () => {
      controller.abort();
    };
  }, [reloadKey]);

  useEffect(() => {
    let isDisposed = false;

    async function loadSavedTeams() {
      try {
        setSavedTeamsLoadState('loading');
        setSavedTeamsErrorMessage('');

        const teams = await teamRepository.listTeams(deviceId);

        if (isDisposed) {
          return;
        }

        setSavedTeams(teams);
        setSavedTeamsLoadState('success');
      } catch (error) {
        if (isDisposed) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : 'Something went wrong while loading saved teams.';

        setSavedTeamsErrorMessage(message);
        setSavedTeamsLoadState('error');
      }
    }

    void loadSavedTeams();

    return () => {
      isDisposed = true;
    };
  }, [deviceId]);

  const typeOptions = Array.from(
    new Set(pokemon.flatMap((entry) => entry.types)),
  ).sort((left, right) => left.localeCompare(right));

  const pokemonById = new Map<number, PokemonRecord>();
  const draftPokemonCounts = new Map<number, number>();

  for (const entry of pokemon) {
    pokemonById.set(entry.id, entry);
  }

  for (const pokemonId of draftPokemonIds) {
    draftPokemonCounts.set(pokemonId, (draftPokemonCounts.get(pokemonId) ?? 0) + 1);
  }

  const filteredPokemon = pokemon.filter((entry) => {
    const matchesName =
      deferredSearchTerm.length === 0 ||
      entry.name.toLowerCase().includes(deferredSearchTerm);
    const matchesType =
      selectedType.length === 0 || entry.types.includes(selectedType);

    return matchesName && matchesType;
  });

  const isLoading = loadState === 'loading';
  const isError = loadState === 'error';
  const showEmptyState = loadState === 'success' && filteredPokemon.length === 0;
  const isPokemonDataReady = loadState === 'success';
  const isDraftFull = draftPokemonIds.length >= MAX_TEAM_SIZE;
  const canSaveTeam =
    teamSaveState !== 'saving' &&
    draftName.trim().length > 0 &&
    draftPokemonIds.length > 0 &&
    draftPokemonIds.length <= MAX_TEAM_SIZE;
  const draftCoverageState =
    !isPokemonDataReady
      ? 'loading'
      : draftPokemonIds.length === 0
        ? 'empty'
        : 'ready';
  const draftCoverage =
    draftCoverageState === 'ready'
      ? getTeamCoverage(draftPokemonIds, pokemonById)
      : null;

  function resetTeamFeedback() {
    setTeamSaveMessage('');
    setTeamSaveErrorMessage('');
    setTeamSaveState('idle');
  }

  function handleDraftNameChange(value: string) {
    resetTeamFeedback();
    setDraftName(value);
  }

  function handleAddPokemonToDraft(pokemonId: number) {
    if (draftPokemonIds.length >= MAX_TEAM_SIZE) {
      setTeamSaveMessage('');
      setTeamSaveErrorMessage('Team full. Remove a member before adding another Pokémon.');
      setTeamSaveState('error');
      return;
    }

    resetTeamFeedback();
    setDraftPokemonIds((current) => [...current, pokemonId]);
  }

  function handleRemoveDraftMember(indexToRemove: number) {
    resetTeamFeedback();
    setDraftPokemonIds((current) =>
      current.filter((_, index) => index !== indexToRemove),
    );
  }

  async function handleSaveTeam() {
    const trimmedName = draftName.trim();
    const teamDraft: TeamDraft = {
      name: trimmedName,
      pokemonIds: draftPokemonIds,
    };

    if (!trimmedName) {
      setTeamSaveMessage('');
      setTeamSaveErrorMessage('Enter a team name before saving.');
      setTeamSaveState('error');
      return;
    }

    if (draftPokemonIds.length === 0) {
      setTeamSaveMessage('');
      setTeamSaveErrorMessage('Add at least one Pokémon before saving.');
      setTeamSaveState('error');
      return;
    }

    try {
      setTeamSaveState('saving');
      setTeamSaveMessage('');
      setTeamSaveErrorMessage('');

      const savedTeam = await teamRepository.createTeam(deviceId, teamDraft);

      setSavedTeams((current) => [savedTeam, ...current]);
      setSavedTeamsLoadState('success');
      setDraftName('');
      setDraftPokemonIds([]);
      setTeamSaveState('idle');
      setTeamSaveMessage(`Saved ${savedTeam.name}.`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Something went wrong while saving the team.';

      setTeamSaveState('error');
      setTeamSaveErrorMessage(message);
    }
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <p className="eyebrow">PokéAPI Challenge</p>
        <div className="hero-copy">
          <div>
            <h1>Original 151, one screen.</h1>
            <p className="hero-text">
              Build Kanto teams on top of the first generation Pokédex, then save
              them through a small API backed by Postgres. Filtering still happens
              instantly in the browser while team persistence runs asynchronously.
            </p>
          </div>
          <p className="hero-meta">
            {loadState === 'success'
              ? `${filteredPokemon.length} of ${pokemon.length} Pokémon shown`
              : 'Loading the original lineup'}
          </p>
        </div>
      </section>

      <section className="team-layout">
        <TeamBuilder
          draftName={draftName}
          draftPokemonIds={draftPokemonIds}
          pokemonById={pokemonById}
          isSaving={teamSaveState === 'saving'}
          canSave={canSaveTeam}
          saveMessage={teamSaveMessage}
          saveErrorMessage={teamSaveErrorMessage}
          coverage={draftCoverage}
          coverageState={draftCoverageState}
          onDraftNameChange={handleDraftNameChange}
          onRemoveMember={handleRemoveDraftMember}
          onSave={() => {
            void handleSaveTeam();
          }}
        />

        <SavedTeamsList
          teams={savedTeams}
          pokemonById={pokemonById}
          loadState={savedTeamsLoadState}
          errorMessage={savedTeamsErrorMessage}
          isPokemonDataReady={isPokemonDataReady}
        />
      </section>

      <section className="controls" aria-label="Pokémon filters">
        <label className="control">
          <span>Name</span>
          <input
            type="search"
            placeholder="Search by name"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </label>

        <label className="control">
          <span>Type</span>
          <select
            value={selectedType}
            onChange={(event) => setSelectedType(event.target.value)}
          >
            <option value={EMPTY_TYPE_FILTER}>All types</option>
            {typeOptions.map((type) => (
              <option key={type} value={type}>
                {formatPokemonName(type)}
              </option>
            ))}
          </select>
        </label>
      </section>

      {isLoading ? (
        <section className="state-panel" aria-live="polite">
          <h2>Loading Pokémon…</h2>
          <p>Fetching sprites and type data for the first generation roster.</p>
          <div className="placeholder-grid" aria-hidden="true">
            {Array.from({ length: 12 }, (_, index) => (
              <div className="placeholder-card" key={index} />
            ))}
          </div>
        </section>
      ) : null}

      {isError ? (
        <section className="state-panel error-panel" aria-live="assertive">
          <h2>Couldn&apos;t load Pokédex data</h2>
          <p>{errorMessage}</p>
          <button
            type="button"
            className="retry-button"
            onClick={() => setReloadKey((current) => current + 1)}
          >
            Try again
          </button>
        </section>
      ) : null}

      {showEmptyState ? (
        <section className="state-panel" aria-live="polite">
          <h2>No Pokémon match those filters</h2>
          <p>Adjust the name search or choose a different type to broaden the list.</p>
        </section>
      ) : null}

      {!isLoading && !isError && !showEmptyState ? (
        <section className="pokemon-grid" aria-live="polite">
          {filteredPokemon.map((entry) => (
            <PokemonCard
              key={entry.id}
              entry={entry}
              isDisabled={isDraftFull}
              selectedCount={draftPokemonCounts.get(entry.id) ?? 0}
              onSelect={handleAddPokemonToDraft}
            />
          ))}
        </section>
      ) : null}
    </main>
  );
}

export default App;
