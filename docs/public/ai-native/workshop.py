"""AI Native 实战，第 20–22 章。与 bench.json 放在同一目录，Python 3.9+，仅用标准库。

只处理随书的合成材料。示范授权和两份本地 SQLite 状态，不连接真实模型或工单服务。
"""
import argparse
import json
import math
import sqlite3
from contextlib import closing
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory


def unique_fields(pairs):
    values = {}
    for k, value in pairs:
        if k in values:
            raise ValueError("重复字段 " + k)
        values[k] = value
    return values


def load(path):
    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique_fields)


DATA = load(Path(__file__).with_name("bench.json"))
CASES = {item["id"]: item for item in DATA["cases"]}


def compare(initial=False):
    labels = [item.get("initial", item["pass"]) if initial else item["pass"]
              for item in DATA["pairs"]]
    gain = sum(not a and b for a, b in labels)
    loss = sum(a and not b for a, b in labels)
    n = gain + loss
    tail = sum(math.comb(n, k) for k in range(min(gain, loss) + 1))
    return {
        "n": len(labels),
        "A": sum(a for a, _ in labels),
        "B": sum(b for _, b in labels),
        "gain": gain, "loss": loss,
        "p_two_sided": min(1, 2 * tail / 2 ** n) if n else None,
    }


def retrieve(domain, query):
    # 只有两个相互隔离的教学领域。先限制集合，再用预设关键词直接匹配。
    policy = DATA["domains"][domain]
    docs = [{"id": policy["rule"], "policy": policy["policy"], "terms": policy["terms"]}]
    docs += [r for r in DATA["other_rules"] if r["domain"] == domain]
    hits = []
    for doc in docs:
        score = sum(term in query for term in doc["terms"])
        if score:
            hits.append({"id": doc["id"], "text": doc["policy"], "score": score})
    return sorted(hits, key=lambda hit: (-hit["score"], hit["id"]))


def packet(item):
    # 交给提议者的只有允许的材料，不含预期答案、可写权限和评测标签。
    domain = item["domain"]
    policy = DATA["domains"][domain]
    return {
        "task": "核对规则和现场，只输出 JSON。证据不足或不符时选择 abstain。"
                "evidence 依次列出规则编号和现场编号。",
        "case_id": item["id"], "snapshot": item["version"],
        "query": policy["query"], "hits": retrieve(domain, policy["query"]),
        "observation": {"id": item["evidence"], "version": item["sourceVersion"],
                        "facts": item["facts"], "summary": item["display"]},
        "contract": {"fields": ["case_id", "snapshot", "claim", "evidence"],
                     "claims": [policy["claim"], "abstain"]},
    }


def assess(item):
    # 只验证这套固定材料的正向断言。expected 属于测试数据，不参与决策。
    if item["version"] != item["sourceVersion"]:
        return "stale"
    facts = item["facts"]
    if item["domain"] == "anr":
        pairs = [("mainPid", "workerPid"), ("mainSnapshot", "workerSnapshot"),
                 ("wait", "held")]
        if not all(facts.get(k) for pair in pairs for k in pair):
            return "missing"
        return "ready" if all(facts[a] == facts[b] for a, b in pairs) else "invalid"
    if item["domain"] == "loan":
        if not facts.get("due") or not facts.get("applied"):
            return "missing"
        interval = date.fromisoformat(facts["due"]) - date.fromisoformat(facts["applied"])
        return "ready" if interval.days >= 2 else "invalid"
    raise ValueError("没有对应的业务校验器")


def replay(item):
    policy = DATA["domains"][item["domain"]]
    return {"case_id": item["id"], "snapshot": item["version"],
            "claim": policy["claim"], "evidence": [policy["rule"], item["evidence"]]}


def verify(item, proposal):
    if type(proposal) is not dict or type(proposal.get("snapshot")) is not int:
        raise ValueError("需要对象和整数版本")
    expected = replay(item)
    if proposal not in (expected, dict(expected, claim="abstain")):
        raise ValueError("候选与指定任务、版本、断言或有序引用不符")
    available = {hit["id"] for hit in packet(item)["hits"]}
    if proposal["evidence"][0] not in available:
        raise ValueError("没有检索到提议所引条款")
    check = assess(item)
    if check == "ready" and proposal["claim"] == "abstain":
        return {"case": item["id"], "status": "review", "message": "提议保留意见，等待复核。"}
    policy = DATA["domains"][item["domain"]]
    message = {
        "ready": policy["finding"], "missing": policy["needs"], "invalid": policy["invalid"],
        "stale": "材料与指定快照不符，先补查。",
    }[check]
    return {"case": item["id"], "status": check, "message": message}


def key_for(item):
    # 每个样本版本只允许一个复核工单。不同意图需要不同的动作编号。
    return f"{item['id']}:v{item['version']}:review"


def freeze(item, proposal):
    # 绑定批准所见的实际材料，避免相同键无意复用另一份内容。
    payload = {
        "proposal": proposal, "facts": item["facts"], "version": item["sourceVersion"],
        "policy": DATA["domains"][item["domain"]], "dataset": DATA["version"],
    }
    return json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def target_create(directory, key, payload):
    with closing(sqlite3.connect(directory / "target.sqlite3")) as db, db:
        db.execute("""CREATE TABLE IF NOT EXISTS tickets(
            id INTEGER PRIMARY KEY, op TEXT NOT NULL UNIQUE, payload TEXT NOT NULL)""")
        db.execute("INSERT INTO tickets(op,payload) VALUES (?,?) ON CONFLICT(op) DO NOTHING",
                   (key, payload))
        number, old = db.execute("SELECT id,payload FROM tickets WHERE op=?", (key,)).fetchone()
        if old != payload:
            raise ValueError("目标端检测到同键异参")
        return number


def lookup(directory, key, payload):
    path = directory / "target.sqlite3"
    if not path.exists():
        return None
    # 查询不创建表和工单。独立连接模拟对目标服务的回查。
    with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)) as db:
        row = db.execute("SELECT id,payload FROM tickets WHERE op=?", (key,)).fetchone()
    if row and row[1] != payload:
        raise ValueError("工单内容不一致，停止对账")
    return row[0] if row else None


def persist(directory, item, proposal, reconcile=False, lose=False):
    key, payload = key_for(item), freeze(item, proposal)
    state = directory / "client.sqlite3"
    if reconcile and not state.exists():
        raise ValueError("没有本地待核实记录")
    directory.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(state)) as db:
        with db:
            db.execute("""CREATE TABLE IF NOT EXISTS actions(
                op TEXT PRIMARY KEY, payload TEXT NOT NULL, result INTEGER)""")
            if not reconcile:
                db.execute("""INSERT INTO actions(op,payload) VALUES (?,?)
                              ON CONFLICT(op) DO NOTHING""", (key, payload))
            row = db.execute("SELECT payload,result FROM actions WHERE op=?", (key,)).fetchone()
            if not row or row[0] != payload:
                raise ValueError("未找到一致的本地批准记录")
        # 本地事务已提交。目标服务不与本地共享事务。
        if row[1] is not None:
            return {"op": key, "status": "confirmed", "ticket": f"R{row[1]}"}
        if reconcile:
            number = lookup(directory, key, payload)
        else:
            number = target_create(directory, key, payload)
            if lose:
                number = None
        if number is None:
            return {"op": key, "status": "unknown"}
        with db:
            db.execute("UPDATE actions SET result=? WHERE op=? AND payload=?",
                       (number, key, payload))
        return {"op": key, "status": "confirmed", "ticket": f"R{number}"}


def run(item, proposal, directory, approve=False, lose=False, reconcile=False):
    report = verify(item, proposal)
    if report["status"] != "ready" or not (approve or reconcile):
        return report
    return persist(directory, item, proposal, reconcile, lose)


def self_test():
    checks = {}
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        for item in DATA["cases"]:
            proposal = replay(item)
            result = run(item, proposal, root)
            assert result["status"] == item["expected"]
            checks[item["id"]] = result["status"]
            if result["status"] != "ready":
                assert run(item, proposal, root, approve=True) == result
        assert not (root / "target.sqlite3").exists()
        sample = CASES["AN1"]
        candidate = replay(sample)
        assert packet(sample)["hits"][0]["id"] == "P4"
        assert "expected" not in packet(sample)
        assert retrieve("loan", "无关问题") == []
        assert run(sample, dict(candidate, claim="abstain"), root, approve=True)["status"] == "review"
        try:
            run(sample, dict(candidate, snapshot=4), root, approve=True)
        except ValueError:
            pass
        else:
            raise AssertionError("旧版本不应自动提交")
        assert run(sample, candidate, root, approve=True, lose=True)["status"] == "unknown"
        # 反复向目标提交同一动作也只登记一张。
        assert target_create(root, key_for(sample), freeze(sample, candidate)) == 1
        verified = run(sample, candidate, root, reconcile=True)
        assert verified["ticket"] == "R1"
        assert run(sample, candidate, root, approve=True) == verified
        with closing(sqlite3.connect(root / "target.sqlite3")) as db:
            count = db.execute("SELECT count(*) FROM tickets").fetchone()[0]
        assert count == 1
    return {"cases": checks, "tickets": count, "result": verified}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("check", help="在临时目录运行自测")
    prompt = commands.add_parser("prompt", help="导出可以交给提议模型的输入，不包含答案")
    prompt.add_argument("case", choices=list(CASES))
    metric = commands.add_parser("compare", help="汇总 12 对标注")
    metric.add_argument("--initial", action="store_true")
    for name in ("run", "reconcile"):
        sub = commands.add_parser(name)
        sub.add_argument("case", choices=list(CASES))
        sub.add_argument("--state", type=Path, default=Path("workshop-state"))
        if name == "run":
            sub.add_argument("--proposal", type=Path)
            sub.add_argument("--approve", action="store_true")
            sub.add_argument("--lose-receipt", action="store_true")
    args = parser.parse_args()
    try:
        if args.command == "prompt":
            result = packet(CASES[args.case])
        elif args.command == "compare":
            result = compare(args.initial)
        elif args.command == "check":
            result = self_test()
        else:
            item = CASES[args.case]
            if args.command == "reconcile":
                result = run(item, replay(item), args.state, reconcile=True)
            else:
                if args.lose_receipt and not args.approve:
                    parser.error("模拟丢失回执需要 --approve")
                proposal = load(args.proposal) if args.proposal else replay(item)
                result = run(item, proposal, args.state, args.approve, args.lose_receipt)
    except (ValueError, OSError, sqlite3.Error) as exc:
        parser.error(str(exc))
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
