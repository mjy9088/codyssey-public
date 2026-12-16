import json
import sqlite3
import unittest
from contextlib import ExitStack, closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from queue import Queue
from tempfile import TemporaryDirectory
from threading import Event, Thread

import httpx
from fastapi.testclient import TestClient

from study_desk.config import Settings
from study_desk.web import COOKIE, create_app

LOG_NAME = "uvicorn.error.study_desk"
PASSWORD = "test-fixture-only"


class ModelFixture:
    def __init__(self, stack: ExitStack):
        self.requests = Queue()
        release = Event()
        fixture = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, _format, *_args):
                pass

            def do_POST(self):
                if self.path != "/v1/chat/completions":
                    self.send_error(404)
                    return
                data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                fixture.requests.put(data)
                question = data["messages"][-1]["content"]
                if question == "Wait past the deadline":
                    release.wait(10)
                    return
                if question == "Return an upstream error":
                    self.send_error(503, "fixture-only upstream details")
                    return
                if question == "Return no choices":
                    result = {"choices": []}
                else:
                    result = {"choices": [{"message": {"content": "Try three practice problems."}}]}
                body = json.dumps(result).encode()
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

        server = stack.enter_context(ThreadingHTTPServer(("127.0.0.1", 0), Handler))
        thread = Thread(target=server.serve_forever, kwargs={"poll_interval": 0.05})
        thread.start()
        stack.callback(thread.join)
        stack.callback(server.shutdown)
        stack.callback(release.set)
        self.url = httpx.URL(f"http://127.0.0.1:{server.server_port}/v1/chat/completions")


class StudyDeskTest(unittest.TestCase):
    def setUp(self):
        self.resources = self.enterContext(ExitStack())
        self.model = ModelFixture(self.resources)
        self.database = Path(self.enterContext(TemporaryDirectory())) / "desk.sqlite3"
        self.settings = Settings(self.database, self.model.url, "study-fixture", "", 1, True)

    def new_client(self):
        return TestClient(create_app(self.settings), base_url="https://desk.test")

    def sign_in(self, client, username):
        credentials = {"username": username, "password": PASSWORD}
        self.assertEqual(client.post("/api/register", json=credentials).status_code, 201)
        response = client.post("/api/login", json=credentials)
        self.assertEqual(response.status_code, 200)
        for flag in ("HttpOnly", "Secure", "SameSite=strict"):
            self.assertIn(flag, response.headers["set-cookie"])

    def test_authentication_rotation_logout_and_expiry(self):
        with self.new_client() as client:
            self.assertEqual(client.post("/api/chat", json={"question": "Ready?"}).status_code, 401)
            self.assertEqual(client.get("/api/history").status_code, 401)
            self.sign_in(client, "Learner")
            self.assertEqual(client.get("/api/me").json()["username"], "learner")
            credentials = {"username": "learner", "password": PASSWORD}
            self.assertEqual(client.post("/api/register", json=credentials).status_code, 409)
            credentials["password"] = "not-the-password"
            self.assertEqual(client.post("/api/login", json=credentials).status_code, 401)
            credentials["password"] = PASSWORD
            first = client.cookies[COOKIE]
            self.assertEqual(client.post("/api/login", json=credentials).status_code, 200)
            self.assertNotEqual(first, client.cookies[COOKIE])
            with self.new_client() as replay:
                replay.cookies.set(COOKIE, first)
                self.assertEqual(replay.get("/api/me").status_code, 401)
                replay.cookies.set(COOKIE, client.cookies[COOKIE])
                self.assertEqual(client.post("/api/logout", json={}).status_code, 204)
                self.assertEqual(replay.get("/api/me").status_code, 401)
            self.assertEqual(client.post("/api/login", json=credentials).status_code, 200)
            with closing(sqlite3.connect(self.database)) as db, db:
                db.execute("UPDATE sessions SET expires_at = 1")
            self.assertEqual(client.get("/api/me").status_code, 401)

    def test_context_and_paginated_history_are_owner_scoped_and_persisted(self):
        with self.new_client() as first, self.new_client() as second:
            self.sign_in(first, "river")
            self.sign_in(second, "summer")
            for prompt in ("Algebra", "Vectors", "Matrices", "Geometry", "What should I review?"):
                response = first.post("/api/chat", json={"question": f"  {prompt}  "})
                self.assertEqual(response.status_code, 201)
                self.assertEqual(response.json()["question"], prompt)
                outbound = self.model.requests.get_nowait()
            self.assertEqual(
                [(msg["role"], msg["content"]) for msg in outbound["messages"][1:]],
                [
                    ("user", "Vectors"),
                    ("assistant", "Try three practice problems."),
                    ("user", "Matrices"),
                    ("assistant", "Try three practice problems."),
                    ("user", "Geometry"),
                    ("assistant", "Try three practice problems."),
                    ("user", "What should I review?"),
                ],
            )
            self.assertEqual(second.get("/api/history").json(), [])
            # There is no caller-supplied owner override for context or storage.
            self.assertEqual(
                second.post("/api/chat", json={"question": "Fractions", "user_id": 1}).status_code,
                201,
            )
            messages = self.model.requests.get_nowait()["messages"]
            self.assertEqual(messages[1:], [{"role": "user", "content": "Fractions"}])
            session = first.cookies[COOKIE]
        with self.new_client() as restarted:
            restarted.cookies.set(COOKIE, session)
            page = restarted.get("/api/history", params={"limit": 2}).json()
            self.assertEqual(
                [row["question"] for row in page], ["What should I review?", "Geometry"]
            )
            self.assertTrue(all(row["created_at"].endswith("Z") for row in page))
            older = restarted.get("/api/history", params={"before": page[-1]["id"]}).json()
            self.assertEqual([row["question"] for row in older], ["Matrices", "Vectors", "Algebra"])

    def test_validation_provider_errors_and_timeout_leave_no_unsaved_turn(self):
        with self.new_client() as client:
            self.sign_in(client, "river")
            self.assertEqual(client.post("/api/chat", data={"question": "Ready?"}).status_code, 415)
            for question in ("  \n", "x" * 2001):
                self.assertEqual(
                    client.post("/api/chat", json={"question": question}).status_code, 422
                )
            self.assertTrue(self.model.requests.empty())
            for question, status, reason in (
                ("Return an upstream error", 502, "upstream_http_503"),
                ("Return no choices", 502, "invalid_answer"),
                ("Wait past the deadline", 504, "deadline"),
            ):
                with self.assertLogs(LOG_NAME, level="INFO") as log:
                    response = client.post("/api/chat", json={"question": question})
                self.assertEqual(response.status_code, status)
                self.assertNotIn("fixture-only", response.text)
                self.assertEqual(client.get("/api/history").json(), [])
                messages = "\n".join(log.output)
                self.assertIn("chat_received", messages)
                self.assertIn("model_started", messages)
                self.assertIn("model_failed", messages)
                self.assertIn(f"reason={reason}", messages)
                self.assertNotIn(question, messages)
            self.assertEqual(client.post("/api/chat", json={"question": "Resume"}).status_code, 201)

    def test_storage_failure_does_not_return_uncommitted_answer(self):
        with self.new_client() as client:
            self.sign_in(client, "river")
            with closing(sqlite3.connect(self.database)) as db, db:
                db.execute(
                    "CREATE TRIGGER reject_test_turn BEFORE INSERT ON turns "
                    "BEGIN SELECT RAISE(ABORT, 'test write refused'); END"
                )
            with self.assertLogs(LOG_NAME, level="INFO") as log:
                response = client.post("/api/chat", json={"question": "Practice"})
            self.assertEqual(response.status_code, 503)
            self.assertNotIn("Try three practice problems.", response.text)
            self.assertEqual(client.get("/api/history").json(), [])
            self.assertTrue(any("turn_write_failed" in line for line in log.output))
            self.assertFalse(any("turn_committed" in line for line in log.output))
