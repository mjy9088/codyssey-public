import asyncio
from typing import TypedDict

import httpx


class Message(TypedDict):
    role: str
    content: str


class ModelUnavailable(Exception):
    pass


class ModelTimeout(ModelUnavailable):
    pass


class ChatProvider:
    def __init__(self, client: httpx.AsyncClient, url: httpx.URL, model: str, timeout: float):
        self.client = client
        self.url = url
        self.model = model
        self.timeout = timeout

    async def complete(self, messages: list[Message]) -> str:
        try:
            async with asyncio.timeout(self.timeout):
                response = await self.client.post(
                    self.url,
                    json={
                        "model": self.model,
                        "messages": messages,
                        "max_tokens": 256,
                        "stream": False,
                    },
                )
            response.raise_for_status()
            answer = response.json()["choices"][0]["message"]["content"]
            if not isinstance(answer, str) or not answer.strip():
                raise ModelUnavailable("empty_answer")
            return answer.strip()
        except (TimeoutError, httpx.TimeoutException) as exc:
            raise ModelTimeout("deadline") from exc
        except httpx.HTTPStatusError as exc:
            raise ModelUnavailable(f"upstream_http_{exc.response.status_code}") from exc
        except httpx.RequestError as exc:
            raise ModelUnavailable("upstream_transport") from exc
        except (ValueError, KeyError, IndexError, TypeError) as exc:
            raise ModelUnavailable("invalid_answer") from exc
