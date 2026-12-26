"""AI Native 01 (optional). Replay a Responses SDK stream over an in-memory transport.
Python 3.13, openai 1.109.1, httpx 0.28.1, pydantic 2.11.9. No external requests.
"""
import json
from typing import Literal

import httpx
from openai import OpenAI
from pydantic import BaseModel, ConfigDict


class Citation(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    line: int
    quote: str


class Card(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    phenomenon: Literal["input_timeout", "unknown"]
    evidence: list[Citation]
    hypothesis: Literal["io", "lock", "binder"] | None
    missing: Literal["stack", "trace"] | None


LINES = ("Input dispatching timed out", "worker SQL 5800ms, no dependency shown")
MODEL = "offline-fixture"


def transport(fault):
    def respond(request):
        params = json.loads(request.content)
        assert request.url.path == "/v1/responses"
        assert params["stream"] is True
        assert params["model"] == MODEL
        assert params["text"]["format"]["strict"] is True
        assert json.loads(params["input"]) == list(LINES)
        sample = dict(phenomenon="input_timeout",
                      evidence=[dict(line=1, quote=LINES[0])],
                      hypothesis=None, missing="stack")
        if fault == "bad_quote":
            sample["evidence"][0]["line"] = 2
        if fault == "bad_reason":
            sample.update(hypothesis="io", missing=None)
            sample["evidence"].append(dict(line=2, quote=LINES[1]))
        text = json.dumps(sample)
        message = dict(type="message", id="msg_demo", status="completed", role="assistant",
                       content=[dict(type="output_text", text=text, annotations=[])])
        payload = dict(id="resp_demo", object="response", created_at=1, status="completed",
                       model=MODEL, output=[message], tools=[], parallel_tool_calls=False,
                       tool_choice="auto", instructions=None, metadata={}, temperature=1, top_p=1)
        events = [dict(type="response.output_text.delta", item_id="msg_demo",
                       sequence_number=i, output_index=0, content_index=0, delta=piece)
                  for i, piece in enumerate((text[:50], text[50:]))]
        if fault != "no_terminal":
            events.append(dict(type="response.completed", sequence_number=2, response=payload))
        wire = "".join(f"event: {e['type']}\ndata: {json.dumps(e)}\n\n" for e in events)
        return httpx.Response(200, headers={"content-type": "text/event-stream"}, text=wire)

    return httpx.MockTransport(respond)


def inspect(client):
    # A deliberately narrow protocol subset with one final assistant message.
    schema = dict(type="json_schema", name="card", strict=True, schema=Card.model_json_schema())
    with client.responses.create(model=MODEL, stream=True, text={"format": schema},
                                 instructions="只引用当前窗口。证据不足时保留空假设。",
                                 input=json.dumps(LINES)) as stream:
        for event in stream:
            if event.type == "response.output_text.delta":
                continue  # Render drafts only, never promote a delta to a verified result.
            if event.type != "response.completed":
                raise ValueError("unexpected_event")
            result = event.response
            if (result.status != "completed" or result.model != MODEL or len(result.output) != 1
                    or result.output[0].type != "message" or result.output[0].status != "completed"
                    or len(result.output[0].content) != 1
                    or result.output[0].content[0].type != "output_text"):
                raise ValueError("bad_response")
            card = Card.model_validate_json(result.output_text)
            for c in card.evidence:
                if not 1 <= c.line <= len(LINES) or LINES[c.line-1] != c.quote:
                    raise ValueError("bad_quote")
            # This expected answer belongs to the test, not to the prompt.
            if (card.phenomenon != "input_timeout" or card.hypothesis is not None
                    or card.missing != "stack" or [c.line for c in card.evidence] != [1]):
                raise ValueError("bad_reason")
            return "pass"
    raise ValueError("no_terminal")


if __name__ == "__main__":
    for expected in ["pass", "bad_quote", "bad_reason", "no_terminal"]:
        http = httpx.Client(transport=transport(expected), trust_env=False)
        with OpenAI(http_client=http, api_key="local-test", base_url="https://fixture.invalid/v1/",
                    max_retries=0) as client:
            try:
                observed = inspect(client)
            except ValueError as exc:
                observed = str(exc)
        print(expected, "->", observed)
        assert expected == observed
