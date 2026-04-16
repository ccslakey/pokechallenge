import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { fetchOriginalPokemon, type PokemonRecord } from './api/pokemon';
import './App.css';

type LoadState = 'idle' | 'loading' | 'success' | 'error';

const EMPTY_TYPE_FILTER = '';

function formatPokemonName(name: string): string {
  return name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function App() {
  const [pokemon, setPokemon] = useState<PokemonRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState(EMPTY_TYPE_FILTER);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [activePokemonId, setActivePokemonId] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const deferredSearchTerm = useDeferredValue(searchTerm.trim().toLowerCase());

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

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

  const typeOptions = Array.from(
    new Set(pokemon.flatMap((entry) => entry.types)),
  ).sort((left, right) => left.localeCompare(right));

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

  async function playLegacyCry(entry: PokemonRecord) {
    if (!entry.legacyCryUrl) {
      setActivePokemonId(null);
      return;
    }

    try {
      let audio = audioRef.current;

      if (!audio) {
        audio = new Audio();
        audioRef.current = audio;
        audio.addEventListener('ended', () => {
          setActivePokemonId(null);
        });
        audio.addEventListener('error', () => {
          setActivePokemonId(null);
        });
      }

      audio.pause();
      audio.src = entry.legacyCryUrl;
      audio.currentTime = 0;
      setActivePokemonId(entry.id);
      await audio.play();
    } catch {
      setActivePokemonId(null);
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
              Browse the first generation Pokédex with fast filters for name and
              type, plus the classic front-facing sprites and legacy cries
              pulled directly from PokéAPI.
            </p>
          </div>
          <p className="hero-meta">
            {loadState === 'success'
              ? `${filteredPokemon.length} of ${pokemon.length} Pokémon shown`
              : 'Loading the original lineup'}
          </p>
        </div>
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
              <button
                key={entry.id}
                type="button"
                className="pokemon-card"
                onClick={() => {
                  void playLegacyCry(entry);
                }}
                aria-pressed={activePokemonId === entry.id}
                aria-label={`Play ${formatPokemonName(entry.name)} legacy cry`}
              >
                <div className="pokemon-card-header">
                  <span className="pokemon-number">
                    #{String(entry.id).padStart(3, '0')}
                  </span>
                  <div className="pokemon-types">
                    {entry.types.map((type) => (
                      <span
                        className="type-pill"
                        data-type={type}
                        key={`${entry.id}-${type}`}
                      >
                        {formatPokemonName(type)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="sprite-frame">
                  {entry.spriteUrl ? (
                    <img
                      src={entry.spriteUrl}
                      alt={`${formatPokemonName(entry.name)} sprite`}
                      loading="lazy"
                      width="96"
                      height="96"
                    />
                  ) : (
                    <span className="sprite-fallback">No sprite</span>
                  )}
                </div>

                <h2>{formatPokemonName(entry.name)}</h2>
                
              </button>
            
          ))}
        </section>
      ) : null}
    </main>
  );
}

export default App;
