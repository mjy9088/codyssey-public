import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    salt BLOB NOT NULL,
    password_digest BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
    token_digest BLOB PRIMARY KEY NOT NULL,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions (expires_at);
CREATE TABLE IF NOT EXISTS turns (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    question TEXT NOT NULL,
    answer TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS turns_owner_id ON turns (user_id, id);
"""


@dataclass(frozen=True, slots=True)
class User:
    id: int
    username: str


@dataclass(frozen=True, slots=True)
class Turn:
    id: int
    created_at: str
    question: str
    answer: str


class Store:
    def __init__(self, path: Path):
        self.path = path

    @contextmanager
    def connection(self) -> Iterator[sqlite3.Connection]:
        connection = sqlite3.connect(self.path, timeout=5)
        try:
            connection.execute("PRAGMA foreign_keys = ON")
            with connection:
                yield connection
        finally:
            connection.close()

    def initialize(self) -> None:
        self.path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        with self.connection() as db:
            db.execute("PRAGMA journal_mode = WAL")
            db.executescript(SCHEMA)

    def add_user(self, username: str, salt: bytes, digest: bytes) -> bool:
        with self.connection() as db:
            result = db.execute(
                "INSERT INTO users (username, salt, password_digest) VALUES (?, ?, ?) "
                "ON CONFLICT (username) DO NOTHING",
                (username, salt, digest),
            )
            return result.rowcount == 1

    def credentials(self, username: str) -> tuple[User, tuple[bytes, bytes]] | None:
        with self.connection() as db:
            row = db.execute(
                "SELECT id, salt, password_digest FROM users WHERE username = ?", (username,)
            ).fetchone()
        return (User(row[0], username), (row[1], row[2])) if row else None

    def create_session(self, digest: bytes, user_id: int, now: int, expires_at: int) -> None:
        with self.connection() as db:
            db.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
            db.execute(
                "INSERT INTO sessions (token_digest, user_id, expires_at) VALUES (?, ?, ?)",
                (digest, user_id, expires_at),
            )

    def session_user(self, digest: bytes, now: int) -> User | None:
        with self.connection() as db:
            row = db.execute(
                "SELECT users.id, users.username FROM sessions JOIN users ON users.id = user_id "
                "WHERE token_digest = ? AND expires_at > ?",
                (digest, now),
            ).fetchone()
        return User(*row) if row else None

    def drop_session(self, digest: bytes) -> None:
        with self.connection() as db:
            db.execute("DELETE FROM sessions WHERE token_digest = ?", (digest,))

    def turns(self, user_id: int, limit: int, before: int | None = None) -> list[Turn]:
        sql = "SELECT id, created_at, question, answer FROM turns WHERE user_id = ?"
        params = [user_id]
        if before is not None:
            sql += " AND id < ?"
            params.append(before)
        with self.connection() as db:
            rows = db.execute(f"{sql} ORDER BY id DESC LIMIT ?", (*params, limit)).fetchall()
        return [Turn(*row) for row in rows]

    def save_turn(self, user_id: int, question: str, answer: str) -> Turn:
        with self.connection() as db:
            row = db.execute(
                "INSERT INTO turns (user_id, question, answer) VALUES (?, ?, ?) "
                "RETURNING id, created_at, question, answer",
                (user_id, question, answer),
            ).fetchone()
        return Turn(*row)
