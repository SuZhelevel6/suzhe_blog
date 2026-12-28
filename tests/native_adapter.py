"""用本地传输替身检查第 22 章的模型适配层，不访问模型服务。"""
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "docs/public/ai-native"))
import local_model
import workshop


class AdapterTest(unittest.TestCase):
    def setUp(self):
        self.item = workshop.CASES["AN1"]
        self.candidate = workshop.replay(self.item)
        self.response = {
            "done": True, "done_reason": "stop",
            "message": {"content": json.dumps(self.candidate)},
        }

    @patch("local_model.http.client.HTTPConnection")
    def test_transport(self, connection):
        client = connection.return_value
        response = client.getresponse.return_value
        response.status = 200
        response.read.return_value = json.dumps(self.response).encode()
        body = local_model.request_body(self.item, "example")
        received = local_model.chat(body)
        connection.assert_called_once_with("127.0.0.1", 11434, timeout=90)
        method, path, raw, headers = client.request.call_args.args
        self.assertEqual((method, path), ("POST", "/api/chat"))
        self.assertEqual(headers["Content-Type"], "application/json")
        request = json.loads(raw)
        self.assertFalse(request["stream"])
        self.assertNotIn("expected", request["messages"][1]["content"])
        self.assertNotIn("approve", request["format"]["properties"])
        value, verdict = local_model.parse_reply(self.item, received)
        self.assertEqual(value, self.candidate)
        self.assertEqual(verdict["status"], "ready")
        client.close.assert_called_once()
        response.status = 503
        with self.assertRaises(ValueError):
            local_model.chat(body)
        self.assertEqual(client.close.call_count, 2)

    def test_incomplete_or_invalid(self):
        for change in [
            {"done": False}, {"done_reason": "length"}, {"message": {}},
            {"message": {"content": '{"claim":'}},
            {"message": {"content": json.dumps(dict(self.candidate, snapshot=9))}},
            {"message": {"content": json.dumps(dict(self.candidate, approved=True))}},
            {"message": {"content": json.dumps(dict(self.candidate, evidence=["P1", "S1"]))}},
        ]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                local_model.parse_reply(self.item, dict(self.response, **change))

    def test_abstain_and_missing_data(self):
        refusal = dict(self.candidate, claim="abstain")
        self.response["message"]["content"] = json.dumps(refusal)
        self.assertEqual(local_model.parse_reply(self.item, self.response)[1]["status"], "review")
        missing = workshop.CASES["AN2"]
        self.response["message"]["content"] = json.dumps(workshop.replay(missing))
        self.assertEqual(local_model.parse_reply(missing, self.response)[1]["status"], "missing")


if __name__ == "__main__":
    unittest.main()
