# B7-1 · Study Desk

Study Desk helps a learner turn a broad topic into a short practice plan. The learner creates an account, asks a question, then refines the plan without retyping the topic. Saved turns are available after refreshing or signing back in.

For example, ask **“I have 25 minutes to practice SQL joins. Plan a session.”** Then ask **“Make the last exercise about matching books to borrowers.”** A possible answer to the second question is “Use a `LEFT JOIN` from books to current loans and identify titles without a borrower.” Model wording can vary. Sign out and sign into a different account to see an empty history, independent of the first learner's turns.

## Run with Docker Compose

Run these commands in this directory. Docker Engine and Compose are sufficient; the first run downloads images, dependencies, and model weights.

```sh
cp .env.example .env                 # first run only; leave the key empty for Ollama
docker compose --profile local-model up -d --wait ollama
docker compose exec -T ollama ollama pull qwen2.5:0.5b
docker compose up --build -d web
```

Open <http://127.0.0.1:8000/>, create an account, then sign in. `docker compose logs -f web` shows request progress. Stop both services with `docker compose --profile local-model down`; the named volumes retain chat data and model weights. Adding `--volumes` deletes both volumes and all local accounts and conversations.

For a hosted model, set `B7_AI_URL`, `B7_AI_MODEL`, and `B7_AI_KEY` in `.env` and run only `docker compose up --build -d web`. Use an OpenAI-compatible chat completions endpoint that supports `messages` and `max_tokens`. The browser never receives the provider key. The provider does receive the question and recent turns, so use only data allowed by the provider's retention policy.

| Setting | Meaning |
| --- | --- |
| `B7_PORT` | Compose's loopback port (default `8000`). |
| `B7_AI_URL` | Full chat completions URL. Compose defaults to `http://ollama:11434/v1/chat/completions`; outside Compose the default host is `127.0.0.1`. Use HTTPS if setting a key. |
| `B7_AI_MODEL` | Provider's model identifier (default `qwen2.5:0.5b`). Pull that tag first when using Ollama. |
| `B7_AI_KEY` | Optional bearer credential; leave it unset for the local provider. |
| `B7_AI_TIMEOUT` | Positive wall-clock deadline in seconds (default `60`). Includes the time spent waiting for the response body. |
| `B7_SECURE_COOKIE` | Set to `true` for HTTPS deployments; `false` permits local HTTP. |
| `B7_DB_PATH` | Database path for direct Python execution (default `data/study-desk.sqlite3`). Compose sets `/app/data/study-desk.sqlite3` on the `chat-data` volume. |

For direct development, start a model reachable from the host and run `uv run --locked uvicorn study_desk.web:create_app --factory` with Python 3.13 and `uv`. Export overrides in your shell; the direct process does not automatically read Compose's `.env`. Keep `.env`, cookie jars, and database files out of version control. Use `.env.example` to share setting names, not secrets.

## How the solution works

```text
Browser → FastAPI → stored session → authenticated user
                 → chat service → read recent turns from SQLite
                                → ask the configured model over HTTP
                                → commit complete turn to SQLite → response
```

- [`web.py`](study_desk/web.py) wires resources, checks the session on protected requests, converts validation and service failures to HTTP responses, and serves the same-origin page. The browser renders prompts and answers as text, not HTML.
- [`auth.py`](study_desk/auth.py) handles username normalization, salted scrypt password hashing, and opaque session tokens. The database stores a hash of the token, not the cookie value. Cookies are `HttpOnly` and `SameSite=Strict`; login replaces the current session and logout revokes it. State-changing routes require JSON and do not grant CORS access.
- [`chat.py`](study_desk/chat.py) trims the question, rejects blanks and input over 2,000 characters, and combines the user's last three committed turns in chronological order with the new question. Parallel requests see the committed history available at the start of each request; there is no open write transaction during a model call.
- [`provider.py`](study_desk/provider.py) owns the external request/response format and deadline. An upstream timeout yields `504`; an upstream HTTP, transport, or payload error yields `502`. Failures leave no partial turn. A database failure yields `503` without returning an uncommitted answer.
- [`store.py`](study_desk/store.py) owns the schema and persistence. SQLite is the authority for identities, sessions, and turn history. The scoped session lookup, not an ID supplied by the browser, determines the owner of reads and writes.

| SQLite table | Columns and relationships |
| --- | --- |
| `users` | `id` primary key; unique normalized `username`; `salt` and `password_digest`. |
| `sessions` | `token_digest` primary key; `user_id` references `users.id`; `expires_at` is a UTC epoch second. |
| `turns` | `id` primary key; `user_id` references `users.id`; UTC `created_at`; `question` and `answer`. The `(user_id, id)` index supports owner-scoped history. |

The API below is also the database inspection path: `GET /api/history` returns the caller's persisted turns, not the browser's local state. Server logs correlate `chat_received`, `model_started`, `model_finished` or `model_failed`, and `turn_committed` or `turn_write_failed` with the same `request_id`. They include identifiers and model timing, not prompts, answers, passwords, or API keys.

## API and example requests

JSON POSTs use `Content-Type: application/json`. Protected requests without a valid session return `401`; errors use `{"detail":"…"}`.

| Method and path | Session required | Request → success |
| --- | --- | --- |
| `POST /api/register` | No | `{"username":"learner","password":"<local password>"}` → `201 {"username":"learner"}` (`409` if taken). |
| `POST /api/login` | No | Same credential fields → `200 {"id":1,"username":"learner"}` and the session cookie. |
| `GET /api/me` | Yes | No body → `200` with the signed-in user's ID and username. |
| `POST /api/chat` | Yes | `{"question":"What is a join key?"}` → `201` with one saved turn. |
| `GET /api/history` | Yes | Optional `limit` (1–50, default 20) and exclusive `before` turn ID → `200` with a newest-first list of saved turns. For the next page use the last ID as `before`. |
| `POST /api/logout` | No | `{}` → `204`; revokes the presented session if present. |

From a Bash or POSIX shell, against a running **local** instance with its model started:

```sh
base=http://127.0.0.1:8000
jar=$(mktemp)
trap 'rm -f "$jar"' EXIT
sample=$(od -An -N12 -tx1 /dev/urandom | tr -d ' \n')
credentials=$(printf '{"username":"learner_%s","password":"%s"}' "$sample" "$sample")
curl -fsS --json "$credentials" "$base/api/register"
curl -fsS -c "$jar" --json "$credentials" "$base/api/login"
curl -fsS -b "$jar" --json '{"question":"What is a join key?"}' "$base/api/chat"
curl -fsS -b "$jar" "$base/api/history?limit=1"
curl -fsS -b "$jar" --json '{}' "$base/api/logout"
```

The history response has this shape; the values are illustrative:

```json
[{"id":7,"created_at":"2026-01-15T10:20:30.000Z","question":"What is a join key?","answer":"It is the column or set of columns used to match rows across tables."}]
```

## Checks and deployment

Run the tests without model weights or real credentials. The suite uses temporary SQLite databases and a loopback HTTP fixture that returns successful, malformed, failed, or delayed model responses.

```sh
uv run --locked ruff format --check .
uv run --locked ruff check .
uv run --locked python -m unittest discover -s tests -v
```

For a local failure walkthrough, stop the model with `docker compose stop ollama`, ask a question as a signed-in learner, and confirm the page shows a retry message and history is unchanged. Start it again with `docker compose --profile local-model up -d --wait ollama`.

For an externally evaluated deployment, use a Linux host running Compose and terminate TLS at a host reverse proxy. Point the public hostname at that proxy and keep the backend and model ports private. For example, the Caddy site block (replace the hostname) on that host is:

```caddyfile
study.example.org {
    reverse_proxy 127.0.0.1:8000
}
```

Set `B7_SECURE_COOKIE=true` before starting `web`; keep its volume on persistent storage and take consistent SQLite backups. At the proxy, bound request sizes and rate-limit login, registration, and model requests to protect the password hashing and model capacity. Disclose model data handling and set a retention policy before inviting users. Verify the HTTPS URL from a separate network: register with throwaway credentials, ask a question, reload history, and confirm a signed-out request is denied. This repository example does not publish a hosted instance.

### Example team handoff

For a team delivery, divide ownership by verifiable outcomes: **interface** (account and conversation flows), **backend** (sessions, history, provider integration), and **operations** (Compose, TLS, backup, and verification). Start feature branches from `main` and use reviewed PRs; make small commits that each deliver a coherent change or test. In the team's submission, record the actual repository and deployment URLs, each contributor's work with commit and PR links, and the verification commands and results. This reference implementation is not evidence of a team's collaboration history.
