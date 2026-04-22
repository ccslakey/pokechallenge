import { formatPokemonName } from '../lib/formatPokemonName';
import type {
  DefensiveCoverageEntry,
  PokemonType,
  TeamCoverageLabel,
  TeamCoverageSummary,
} from '../lib/teamCoverage';

export type CoveragePanelState = 'loading' | 'empty' | 'ready';

type TypeCoveragePanelProps = {
  coverage: TeamCoverageSummary | null;
  state: CoveragePanelState;
};

type TypeChipListProps = {
  emptyMessage: string;
  types: PokemonType[];
};

function formatCoverageLabel(label: TeamCoverageLabel): string {
  switch (label) {
    case 'risk':
      return 'Risk';
    case 'safeguard':
      return 'Safeguard';
    default:
      return 'Neutral';
  }
}

function TypeChipList({ emptyMessage, types }: TypeChipListProps) {
  if (types.length === 0) {
    return <p className="coverage-empty-copy">{emptyMessage}</p>;
  }

  return (
    <div className="coverage-type-list">
      {types.map((type) => (
        <span className="type-pill" data-type={type} key={type}>
          {formatPokemonName(type)}
        </span>
      ))}
    </div>
  );
}

function DefensiveCoverageRow({
  attackType,
  weakCount,
  resistCount,
  immuneCount,
  label,
}: DefensiveCoverageEntry) {
  return (
    <li className="coverage-defense-row">
      <div className="coverage-row-main">
        <span className="type-pill" data-type={attackType}>
          {formatPokemonName(attackType)}
        </span>
        <span className={`coverage-badge coverage-badge-${label}`}>
          {formatCoverageLabel(label)}
        </span>
      </div>

      <div className="coverage-row-stats">
        <span className="coverage-stat">Weak {weakCount}</span>
        <span className="coverage-stat">Resist {resistCount}</span>
        <span className="coverage-stat">Immune {immuneCount}</span>
      </div>
    </li>
  );
}

export function TypeCoveragePanel({
  coverage,
  state,
}: TypeCoveragePanelProps) {
  const strongCount = coverage?.strongAgainst.length ?? 0;
  const riskCount = coverage?.teamRisks.length ?? 0;

  return (
    <section
      className="team-coverage-panel"
      aria-labelledby="team-coverage-heading"
    >
      <div className="panel-heading">
        <div>
          <p className="panel-eyebrow">Coverage</p>
          <h3 id="team-coverage-heading">Type Coverage</h3>
        </div>
        <p className="panel-meta">
          {strongCount} strong / {riskCount} risks
        </p>
      </div>

      <p className="panel-copy">
        Based on your team&apos;s current typings only. Move pools are not modeled.
      </p>

      {state === 'loading' ? (
        <div className="coverage-state">
          <h4>Coverage loading…</h4>
          <p>Finish loading Pok&eacute;mon data to inspect type matchups.</p>
        </div>
      ) : null}

      {state === 'empty' ? (
        <div className="coverage-state">
          <h4>Add a team member first</h4>
          <p>Add at least one team member to inspect coverage.</p>
        </div>
      ) : null}

      {state === 'ready' && coverage ? (
        <div className="coverage-layout">
          <section className="coverage-section" aria-labelledby="coverage-offense-heading">
            <div className="coverage-section-header">
              <div>
                <h4 id="coverage-offense-heading">Offense</h4>
                <p>Which defending types your team can pressure with STAB.</p>
              </div>
            </div>

            <div className="coverage-groups">
              <article className="coverage-group">
                <div className="coverage-group-header">
                  <h5>Strong Against</h5>
                  <span>{coverage.strongAgainst.length}</span>
                </div>
                <TypeChipList
                  emptyMessage="No super-effective matchups yet."
                  types={coverage.strongAgainst}
                />
              </article>

              <article className="coverage-group">
                <div className="coverage-group-header">
                  <h5>Coverage Gaps</h5>
                  <span>{coverage.coverageGaps.length}</span>
                </div>
                <TypeChipList
                  emptyMessage="Every type has coverage."
                  types={coverage.coverageGaps}
                />
              </article>
            </div>
          </section>

          <section className="coverage-section" aria-labelledby="coverage-defense-heading">
            <div className="coverage-section-header">
              <div>
                <h4 id="coverage-defense-heading">Defensive Profile</h4>
                <p>
                  Team-level pressure by incoming attack type, balancing weak,
                  resistant, and immune members.
                </p>
              </div>
              <p className="coverage-summary-text">
                {coverage.teamSafeguards.length} safeguards
              </p>
            </div>

            <ul className="coverage-defense-list">
              {coverage.defense.map((entry) => (
                <DefensiveCoverageRow
                  attackType={entry.attackType}
                  weakCount={entry.weakCount}
                  resistCount={entry.resistCount}
                  immuneCount={entry.immuneCount}
                  label={entry.label}
                  key={entry.attackType}
                />
              ))}
            </ul>
          </section>
        </div>
      ) : null}
    </section>
  );
}
