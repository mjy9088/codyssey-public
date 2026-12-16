import asyncio
import logging
import sqlite3
from time import monotonic
from uuid import uuid4

from .provider import ChatProvider, Message, ModelUnavailable
from .store import Store, Turn

CONTEXT_TURNS = 3
MAX_QUESTION = 2_000
SYSTEM_MESSAGE = (
    "You are Study Desk, a friendly study companion. Help the learner break down a topic or "
    "plan a study session. Be concise and use the provided conversation when relevant."
)
log = logging.getLogger("uvicorn.error").getChild("study_desk")


def validated_question(text: str) -> str:
    question = text.strip()
    if not question or len(text) > MAX_QUESTION:
        raise ValueError("Enter a question of 1–2,000 characters.")
    return question


def context_messages(recent: list[Turn], question: str) -> list[Message]:
    messages: list[Message] = [{"role": "system", "content": SYSTEM_MESSAGE}]
    for turn in reversed(recent):
        messages.extend(
            [
                {"role": "user", "content": turn.question},
                {"role": "assistant", "content": turn.answer},
            ]
        )
    messages.append({"role": "user", "content": question})
    return messages


async def answer_question(
    store: Store, provider: ChatProvider, user_id: int, question: str
) -> Turn:
    trace = f"request_id={uuid4().hex} user_id={user_id}"
    log.info("chat_received %s", trace)
    try:
        recent = await asyncio.to_thread(store.turns, user_id, CONTEXT_TURNS)
    except sqlite3.Error as exc:
        log.warning("context_load_failed %s reason=%s", trace, type(exc).__name__)
        raise

    started = monotonic()
    log.info("model_started %s", trace)
    try:
        answer = await provider.complete(context_messages(recent, question))
    except ModelUnavailable as exc:
        log.warning("model_failed %s reason=%s", trace, str(exc))
        raise
    log.info("model_finished %s duration_ms=%d", trace, int((monotonic() - started) * 1000))

    try:
        turn = await asyncio.to_thread(store.save_turn, user_id, question, answer)
    except sqlite3.Error as exc:
        log.warning("turn_write_failed %s reason=%s", trace, type(exc).__name__)
        raise
    log.info("turn_committed %s turn_id=%s", trace, turn.id)
    return turn
