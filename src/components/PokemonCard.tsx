import type { PokemonRecord } from '../api/pokemon';
import { formatPokemonName } from '../lib/formatPokemonName';

type PokemonCardProps = {
  entry: PokemonRecord;
  isDisabled: boolean;
  selectedCount: number;
  onSelect(pokemonId: number): void;
};

export function PokemonCard({
  entry,
  isDisabled,
  selectedCount,
  onSelect,
}: PokemonCardProps) {
  const formattedName = formatPokemonName(entry.name);

  return (
    <button
      type="button"
      className="pokemon-card"
      onClick={() => onSelect(entry.id)}
      disabled={isDisabled}
      aria-label={`Add ${formattedName} to the current team`}
    >
      <div className="pokemon-card-header">
        <span className="pokemon-number">#{String(entry.id).padStart(3, '0')}</span>
        <div className="pokemon-types">
          {entry.types.map((type) => (
            <span className="type-pill" data-type={type} key={`${entry.id}-${type}`}>
              {formatPokemonName(type)}
            </span>
          ))}
        </div>
      </div>

      <div className="sprite-frame">
        {entry.spriteUrl ? (
          <img
            src={entry.spriteUrl}
            alt={`${formattedName} sprite`}
            loading="lazy"
            width="96"
            height="96"
          />
        ) : (
          <span className="sprite-fallback">No sprite</span>
        )}
      </div>

      <div className="pokemon-card-body">
        <h2>{formattedName}</h2>
        <p className="pokemon-card-hint">
          {isDisabled ? 'Team full' : 'Click to add to team'}
        </p>
      </div>

      {selectedCount > 0 ? (
        <span className="pokemon-card-count" aria-label={`${selectedCount} in current team`}>
          In team: {selectedCount}
        </span>
      ) : null}
    </button>
  );
}
