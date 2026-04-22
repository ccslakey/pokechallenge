create table if not exists teams (
  id uuid primary key,
  device_id text not null,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists team_members (
  team_id uuid not null references teams(id) on delete cascade,
  slot_index smallint not null check (slot_index between 0 and 5),
  pokemon_id smallint not null check (pokemon_id between 1 and 151),
  primary key (team_id, slot_index)
);

create index if not exists teams_device_id_created_at_idx
  on teams (device_id, created_at desc);

create index if not exists team_members_team_id_slot_idx
  on team_members (team_id, slot_index);
