-- LocalLoop database schema
-- Run from the repo root:  psql localloop -f database/schema.sql
-- WARNING: drops and recreates every table (all data is lost). Fine during development.

CREATE EXTENSION IF NOT EXISTS postgis;

DROP TABLE IF EXISTS comment_votes, community_members, place_interactions, saved_places, votes, comments,
                     posts, events, offers, places, users CASCADE;

-- 1. USERS: explorers and business owners
CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    name          TEXT NOT NULL,
    username      TEXT NOT NULL UNIQUE,                -- shown as u/username
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'explorer'
                  CHECK (role IN ('explorer', 'business')),
    interests     TEXT[] NOT NULL DEFAULT '{}',      -- categories picked at sign-up (cold-start recommendations)
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. PLACES: anything you can discover nearby
CREATE TABLE places (
    id            SERIAL PRIMARY KEY,
    owner_id      INT REFERENCES users(id) ON DELETE SET NULL,
    name          TEXT NOT NULL,
    category      TEXT NOT NULL
                  CHECK (category IN ('cafe', 'food', 'sports', 'outdoors', 'shopping',
                                      'study', 'services', 'stay', 'campus')),
    description   TEXT,
    address       TEXT,
    location      GEOGRAPHY(POINT, 4326) NOT NULL,   -- (longitude, latitude) in WGS 84
    avg_price     INT CHECK (avg_price >= 0),         -- average spend per person in rupees (NULL = free / n.a.)
    tags          TEXT[] NOT NULL DEFAULT '{}',       -- e.g. {wifi, student-discount, quiet}
    phone         TEXT,
    opening_hours TEXT,
    image_url     TEXT,                               -- e.g. ../images/places/lotus-bay.jpg (real photos only)
    embedding     REAL[],                             -- sentence embedding for semantic search (filled by a script)
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX places_location_idx ON places USING GIST (location);
CREATE INDEX places_category_idx ON places (category);

-- 3. OFFERS: deals posted by a place
CREATE TABLE offers (
    id          SERIAL PRIMARY KEY,
    place_id    INT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
    title       TEXT NOT NULL,
    description TEXT,
    valid_from  DATE NOT NULL DEFAULT CURRENT_DATE,
    valid_until DATE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. EVENTS: things happening at a time and place
CREATE TABLE events (
    id           SERIAL PRIMARY KEY,
    organizer_id INT REFERENCES users(id) ON DELETE SET NULL,
    place_id     INT REFERENCES places(id) ON DELETE SET NULL,
    title        TEXT NOT NULL,
    description  TEXT,
    starts_at    TIMESTAMPTZ NOT NULL,
    ends_at      TIMESTAMPTZ,
    location     GEOGRAPHY(POINT, 4326) NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX events_location_idx ON events USING GIST (location);

-- 5. POSTS: the community feed
CREATE TABLE posts (
    id         SERIAL PRIMARY KEY,
    author_id  INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    place_id   INT REFERENCES places(id) ON DELETE SET NULL,
    title      TEXT NOT NULL,
    body       TEXT,
    category   TEXT NOT NULL DEFAULT 'discussion'
               CHECK (category IN ('discussion', 'event', 'collab', 'issue',
                                   'recommendation', 'marketplace', 'campus')),
    image_url  TEXT,                                -- uploaded photo, e.g. /uploads/<random>.jpg
    location   GEOGRAPHY(POINT, 4326) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX posts_location_idx ON posts USING GIST (location);
CREATE INDEX posts_created_idx  ON posts (created_at DESC);

-- 6. COMMENTS: replies, including replies to replies
CREATE TABLE comments (
    id         SERIAL PRIMARY KEY,
    post_id    INT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    author_id  INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id  INT REFERENCES comments(id) ON DELETE CASCADE,
    body       TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX comments_post_idx ON comments (post_id);

-- 7. VOTES: one vote per user per post
CREATE TABLE votes (
    user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id    INT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    value      SMALLINT NOT NULL CHECK (value IN (-1, 1)),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, post_id)
);

-- 8. SAVED PLACES: a user's bookmarks
CREATE TABLE saved_places (
    user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    place_id   INT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, place_id)
);

-- 9. PLACE INTERACTIONS: real analytics for owners + signals for recommendations
CREATE TABLE place_interactions (
    id         SERIAL PRIMARY KEY,
    place_id   INT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
    user_id    INT REFERENCES users(id) ON DELETE SET NULL,
    action     TEXT NOT NULL
               CHECK (action IN ('view', 'save', 'directions', 'call', 'offer_claim')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX place_interactions_place_idx ON place_interactions (place_id, created_at);

-- 10. COMMUNITY MEMBERS: who joined which local community (communities = post categories)
CREATE TABLE community_members (
    user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    community  TEXT NOT NULL CHECK (community IN ('discussion', 'event', 'collab', 'issue',
                                                  'recommendation', 'marketplace', 'campus')),
    joined_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, community)
);

-- 11. COMMENT VOTES: one vote per user per comment (for "best" comment sorting)
CREATE TABLE comment_votes (
    user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    comment_id INT NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
    value      SMALLINT NOT NULL CHECK (value IN (-1, 1)),
    PRIMARY KEY (user_id, comment_id)
);
