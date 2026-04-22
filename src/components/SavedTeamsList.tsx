import type { PokemonRecord } from '../api/pokemon';
import { formatPokemonName } from '../lib/formatPokemonName';
import type { SavedTeam } from '../lib/teamRepository';
import { getTeamCoverage, type PokemonType } from '../lib/teamCoverage';

type SavedTeamsListProps = {
  teams: SavedTeam[];
  pokemonById: Map<number, PokemonRecord>;
  loadState: 'idle' | 'loading' | 'success' | 'error';
  errorMessage: string;
  isPokemonDataReady: boolean;
};

const COMPACT_COVERAGE_LIMIT = 4;

const teamDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

function formatCreatedAt(value: string): string {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return 'Recently saved';
  }

  return teamDateFormatter.format(parsed);
}

type CompactCoverageRowProps = {
  label: string;
  types: PokemonType[];
  emptyMessage: string;
};

function CompactCoverageRow({
  label,
  types,
  emptyMessage,
}: CompactCoverageRowProps) {
  const visibleTypes = types.slice(0, COMPACT_COVERAGE_LIMIT);
  const hiddenCount = Math.max(0, types.length - visibleTypes.length);

  return (
    <div className="saved-team-coverage-row">
      <span className="saved-team-coverage-label">{label}</span>
      {visibleTypes.length > 0 ? (
        <div className="saved-team-coverage-chips">
          {visibleTypes.map((type) => (
            <span className="type-pill" data-type={type} key={`${label}-${type}`}>
              {formatPokemonName(type)}
            </span>
          ))}
          {hiddenCount > 0 ? (
            <span className="coverage-more-pill">+{hiddenCount} more</span>
          ) : null}
        </div>
      ) : (
        <p className="coverage-muted">{emptyMessage}</p>
      )}
    </div>
  );
}

export function SavedTeamsList({
  teams,
  pokemonById,
  loadState,
  errorMessage,
  isPokemonDataReady,
}: SavedTeamsListProps) {
  return (
    <section className="saved-teams surface-panel" aria-labelledby="saved-teams-heading">
      <div className="panel-heading">
        <div>
          <p className="panel-eyebrow">Saved Teams</p>
          <h2 id="saved-teams-heading">Persisted rosters for this browser.</h2>
        </div>
        <p className="panel-meta">{teams.length} saved</p>
      </div>

      {loadState === 'loading' || loadState === 'idle' ? (
        <div className="saved-teams-state" aria-live="polite">
          <h3>Loading teams…</h3>
          <p>Fetching database-backed teams for this anonymous device.</p>
        </div>
      ) : null}

      {loadState === 'error' ? (
        <div className="saved-teams-state saved-teams-error" aria-live="assertive">
          <h3>Couldn&apos;t load saved teams</h3>
          <p>{errorMessage}</p>
        </div>
      ) : null}

      {loadState === 'success' && teams.length === 0 ? (
        <div className="saved-teams-state" aria-live="polite">
          <h3>No teams yet</h3>
          <p>The first saved roster will appear here after you create it.</p>
        </div>
      ) : null}

      {loadState === 'success' && teams.length > 0 ? (
        <div className="saved-teams-grid">
          {teams.map((team) => (
            <article className="saved-team-card" key={team.id}>
              <header className="saved-team-card-header">
                <div>
                  <h3>{team.name}</h3>
                  <p>{team.pokemonIds.length} members</p>
                </div>
                <time dateTime={team.createdAt}>{formatCreatedAt(team.createdAt)}</time>
              </header>

              <div className="saved-team-members">
                {team.pokemonIds.map((pokemonId, index) => {
                  const member = pokemonById.get(pokemonId);
                  const fallbackLabel = `#${String(pokemonId).padStart(3, '0')}`;

                  return (
                    <div className="saved-team-member" key={`${team.id}-${index}-${pokemonId}`}>
                      {member?.spriteUrl ? (
                        <img
                          src={member.spriteUrl}
                          alt={`${formatPokemonName(member.name)} sprite`}
                          width="48"
                          height="48"
                          loading="lazy"
                        />
                      ) : (
                        <div className="saved-team-member-fallback" aria-hidden="true">
                          ?
                        </div>
                      )}
                      <span>{member ? formatPokemonName(member.name) : fallbackLabel}</span>
                    </div>
                  );
                })}
              </div>

              {isPokemonDataReady ? (
                (() => {
                  const coverage = getTeamCoverage(team.pokemonIds, pokemonById);

                  return (
                    <div className="saved-team-coverage">
                      <CompactCoverageRow
                        label="Strong Against"
                        types={coverage.strongAgainst}
                        emptyMessage="No strong matchups yet."
                      />
                      <CompactCoverageRow
                        label="Team Risks"
                        types={coverage.teamRisks}
                        emptyMessage="No clear team risks."
                      />
                    </div>
                  );
                })()
              ) : (
                <div className="saved-team-coverage">
                  <p className="coverage-muted">
                    Coverage appears after Pok&eacute;mon data loads.
                  </p>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
