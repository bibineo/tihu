CREATE TABLE IF NOT EXISTS players (
    x_id text PRIMARY KEY,
    username text NOT NULL,
    display_name text NOT NULL,
    avatar_url text,
    last_start_at timestamptz
);

CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY,
    player_id text NOT NULL REFERENCES players(x_id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS oauth_states (
    state_hash text PRIMARY KEY,
    browser_hash text NOT NULL,
    verifier text NOT NULL,
    expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS oauth_states_expiry ON oauth_states (expires_at);

CREATE TABLE IF NOT EXISTS runs (
    id uuid PRIMARY KEY,
    player_id text NOT NULL REFERENCES players(x_id) ON DELETE CASCADE,
    seed bigint NOT NULL,
    ruleset smallint NOT NULL,
    started_at timestamptz NOT NULL DEFAULT now(),
    checked_at timestamptz,
    finished_at timestamptz,
    coins integer CHECK (coins >= 0),
    distance integer CHECK (distance >= 0)
);
CREATE INDEX IF NOT EXISTS runs_player_history ON runs (player_id, finished_at DESC);
CREATE INDEX IF NOT EXISTS runs_unfinished ON runs (started_at) WHERE finished_at IS NULL;

CREATE TABLE IF NOT EXISTS personal_bests (
    player_id text PRIMARY KEY REFERENCES players(x_id) ON DELETE CASCADE,
    coins integer NOT NULL CHECK (coins >= 0),
    distance integer NOT NULL CHECK (distance >= 0),
    achieved_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS personal_bests_ranking
    ON personal_bests (coins DESC, distance DESC, achieved_at ASC, player_id ASC);
