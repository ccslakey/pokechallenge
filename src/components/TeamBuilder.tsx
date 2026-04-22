import type { PokemonRecord } from '../api/pokemon';
import { formatPokemonName } from '../lib/formatPokemonName';
import { MAX_TEAM_SIZE } from '../../shared/teamTypes';
import {
  TypeCoveragePanel,
  type CoveragePanelState,
} from './TypeCoveragePanel';
import type { TeamCoverageSummary } from '../lib/teamCoverage';

type TeamBuilderProps = {
  draftName: string;
  draftPokemonIds: number[];
  pokemonById: Map<number, PokemonRecord>;
  isSaving: boolean;
  canSave: boolean;
  saveMessage: string;
  saveErrorMessage: string;
  coverage: TeamCoverageSummary | null;
  coverageState: CoveragePanelState;
  onDraftNameChange(value: string): void;
  onRemoveMember(index: number): void;
  onSave(): void;
};

export function TeamBuilder({
  draftName,
  draftPokemonIds,
  pokemonById,
  isSaving,
  canSave,
  saveMessage,
  saveErrorMessage,
  coverage,
  coverageState,
  onDraftNameChange,
  onRemoveMember,
  onSave,
}: TeamBuilderProps) {
  const isDraftFull = draftPokemonIds.length >= MAX_TEAM_SIZE;
  const slots = Array.from({ length: MAX_TEAM_SIZE }, (_, index) => {
    const pokemonId = draftPokemonIds[index];
    const member = pokemonId ? pokemonById.get(pokemonId) : null;

    return {
      slot: index + 1,
      pokemonId,
      member,
    };
  });

  return (
    <section className="team-builder surface-panel" aria-labelledby="team-builder-heading">
      <div className="panel-heading">
        <div>
          <p className="panel-eyebrow">Team Builder</p>
          <h2 id="team-builder-heading">Build a roster before you browse.</h2>
        </div>
        <p className="panel-meta">
          {draftPokemonIds.length}/{MAX_TEAM_SIZE} selected
        </p>
      </div>

      <p className="panel-copy">
        Name the team, then click any Pok&eacute;mon card below to add it to the
        current roster. Saving sends the team to the API and stores it in Postgres.
      </p>

      <label className="control team-name-control">
        <span>Team name</span>
        <input
          type="text"
          placeholder="Kanto Bench Mob"
          value={draftName}
          onChange={(event) => onDraftNameChange(event.target.value)}
          maxLength={60}
        />
      </label>

      <div className="team-slot-grid" aria-label="Current team draft">
        {slots.map(({ slot, pokemonId, member }, index) => {
          const fallbackLabel = pokemonId ? `Pokémon #${String(pokemonId).padStart(3, '0')}` : 'Empty slot';

          return (
            <article
              className={`team-slot ${pokemonId ? 'team-slot-filled' : 'team-slot-empty'}`}
              key={slot}
            >
              <header className="team-slot-header">
                <span>Slot {slot}</span>
                {pokemonId ? (
                  <button
                    type="button"
                    className="slot-remove-button"
                    onClick={() => onRemoveMember(index)}
                  >
                    Remove
                  </button>
                ) : null}
              </header>

              <div className="team-slot-body">
                {member?.spriteUrl ? (
                  <img
                    src={member.spriteUrl}
                    alt={`${formatPokemonName(member.name)} sprite`}
                    width="72"
                    height="72"
                    loading="lazy"
                  />
                ) : (
                  <div className="slot-sprite-fallback" aria-hidden="true">
                    ?
                  </div>
                )}

                <div>
                  <strong>
                    {member ? formatPokemonName(member.name) : fallbackLabel}
                  </strong>
                  <p>
                    {member
                      ? member.types.map((type) => formatPokemonName(type)).join(' / ')
                      : 'Click a card below to add a member.'}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="team-builder-footer">
        <div className="team-builder-status" aria-live="polite">
          {saveErrorMessage ? <p className="status-inline error-text">{saveErrorMessage}</p> : null}
          {!saveErrorMessage && saveMessage ? (
            <p className="status-inline success-text">{saveMessage}</p>
          ) : null}
          {!saveErrorMessage && !saveMessage && isDraftFull ? (
            <p className="status-inline">Team full. Remove a member to add another Pok&eacute;mon.</p>
          ) : null}
          {!saveErrorMessage && !saveMessage && !isDraftFull ? (
            <p className="status-inline">Teams can include 1 to 6 Pok&eacute;mon, and duplicates are allowed.</p>
          ) : null}
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={onSave}
          disabled={!canSave}
        >
          {isSaving ? 'Saving team…' : 'Create team'}
        </button>
      </div>

      <TypeCoveragePanel coverage={coverage} state={coverageState} />
    </section>
  );
}
