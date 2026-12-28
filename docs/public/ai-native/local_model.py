"""第 22 章可选练习。只向本机 Ollama 发送选定的合成案例，绝不创建工单。"""
import argparse
import http.client
import json
from pathlib import Path

from workshop import CASES, packet, unique_fields, verify


def request_body(item, model):
    material = packet(item)
    schema = {
        "type": "object",
        "required": material["contract"]["fields"],
        "additionalProperties": False,
        "properties": {
            "case_id": {"type": "string"},
            "snapshot": {"type": "integer"},
            "claim": {"type": "string", "enum": material["contract"]["claims"]},
            "evidence": {
                "type": "array", "items": {"type": "string"},
                "minItems": 2, "maxItems": 2,
            },
        },
    }
    instructions = (
        "只核对提供的材料。输出一个符合给定模式的 JSON 对象，不要解释。"
        "case_id 和 snapshot 采用任务值。evidence 依次为适用条款编号和现场编号。"
        "monitor_wait 表示同一进程、快照和锁的等待关系成立。"
        "meets_notice 表示申请满足提前天数。"
        "如果缺少材料、版本冲突或条件不成立，claim 使用 abstain，仍保留引用。"
    )
    return {
        "model": model,
        "stream": False,
        "format": schema,
        "messages": [
            {"role": "system", "content": instructions},
            {"role": "user", "content": json.dumps(material, ensure_ascii=False)},
        ],
        "options": {"temperature": 0},
    }


def chat(payload):
    # 固定回环地址，不跟随重定向，不从环境中读取外部代理或密钥。
    conn = http.client.HTTPConnection("127.0.0.1", 11434, timeout=90)
    try:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        conn.request("POST", "/api/chat", data, {"Content-Type": "application/json"})
        response = conn.getresponse()
        if response.status != 200:
            raise ValueError(f"本地推理服务返回 HTTP {response.status}，请核对服务和模型名")
        raw = response.read(1024 * 1024 + 1)
        if len(raw) > 1024 * 1024:
            raise ValueError("响应超过本例的大小限制")
        return json.loads(raw, object_pairs_hook=unique_fields)
    finally:
        conn.close()


def parse_reply(item, reply):
    if not isinstance(reply, dict) or reply.get("done") is not True:
        raise ValueError("缺少正常完成标记")
    if reply.get("done_reason") != "stop":
        raise ValueError("未取得预期的 stop 结束原因，不使用不完整的结果")
    message = reply.get("message")
    if not isinstance(message, dict) or not isinstance(message.get("content"), str):
        raise ValueError("缺少 message.content")
    proposal = json.loads(message["content"], object_pairs_hook=unique_fields)
    verdict = verify(item, proposal)
    return proposal, verdict


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", choices=list(CASES))
    parser.add_argument("--model", required=True, help="本机已安装，且支持结构化输出的模型名称")
    parser.add_argument("--out", type=Path, required=True, help="保存候选 JSON 的新文件")
    args = parser.parse_args()
    if args.out.exists():
        parser.error("文件已存在，请更换输出路径")
    item = CASES[args.case]
    try:
        reply = chat(request_body(item, args.model))
        proposal, report = parse_reply(item, reply)
        with args.out.open("x", encoding="utf-8") as handle:
            json.dump(proposal, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
    except (ValueError, OSError, http.client.HTTPException) as exc:
        parser.error(str(exc))
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
