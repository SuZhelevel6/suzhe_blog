"""AI Native 02. Python 3.10+. Offline, synthetic, already filtered for one user.
python3 retrieval.py                      # default experiment
python3 retrieval.py bm25 337             # per-query results
python3 retrieval.py hybrid 850 --export  # ranks and blocks for the browser
"""

import json
import math
import re
import sys
from collections import Counter, defaultdict

# Each tuple is (source location, heading, paragraph). This fixture contains only
# published guides v2 and shareable retrospectives v1, for synthetic group alpha.
LIBRARY = [('runbook@2:L1-2',
  'Input dispatching timed out',
  'If the main stack is missing, request the incident stack using CAP-27.'),
 ('runbook@2:L3-4',
  'Late snapshot nativePollOnce',
  'For a late idle stack, collect the scheduling timeline with WIN-42.'),
 ('runbook@2:L5-6', 'Monitor contention', 'For a blocked main thread, inspect the lock holder with OWN-16.'),
 ('runbook@2:L7-8', 'Sync BinderProxy.transact', 'For synchronous IPC, follow the remote reply with IPC-31.'),
 ('runbook@2:L9-10', 'Slow fsync', 'For disk write latency on the main thread, use IO-08.'),
 ('runbook@2:L11-12',
  'Main thread CPU',
  'For sustained running during layout or sort, capture CPU samples with HOT-19.'),
 ('ops@2:L1-2',
  'Input dispatching timed out focus',
  'For a confirmed absent focused window, inspect window state with FOC-05.'),
 ('ops@2:L3-4', 'Binder pool', 'For background binder pool saturation, record queue depth with QUE-03.'),
 ('ops@2:L5-6', 'Trace upload', 'For a failed timeline upload, retry the export with NET-41.'),
 ('retro@1:L1-2',
  'Input dispatching timed out missing stack',
  'Release 1 repeated input dispatching timed out. A database query led to DB-01.'),
 ('retro@1:L3-4', 'Slow fsync disk write', 'A release 1 backup stalled a worker. That team used ARC-12.')]

QUESTIONS = [('Input dispatching timed out missing stack', ['Input dispatching timed out']),
 ('nativePollOnce late snapshot', ['Input dispatching timed out', 'late main stack nativePollOnce']),
 ('mutex owned by another task',
  ['Input dispatching timed out', 'main blocked on L 6100ms', 'worker owns L during wait']),
 ('BinderProxy.transact sync IPC', ['Input dispatching timed out', 'main sync Binder IPC to maps 5900ms']),
 ('fsync disk write', ['Input dispatching timed out', 'main fsync settings 6200ms']),
 ('main running sort CPU', ['Input dispatching timed out', 'main running sort CPU 5700ms'])]

AXES = [
    {"input","dispatching","focus","window"},
    {"stack","late","idle","snapshot","timeline"},
    {"lock","holder","monitor","mutex","owned","blocked"},
    {"sync","synchronous","binder","ipc","remote","pool","queue"},
    {"disk","write","database","backup"},
    {"cpu","running","sort","layout","samples"},
]



DB = {ref: dict(ref=ref, title=title, text=text,
                kind="history" if ref.startswith("retro") else "guide",
                version=int(ref.split("@")[1][0]), scope="alpha")
      for ref, title, text in LIBRARY}


def terms(s):
    return re.findall(r"[a-z0-9]+(?:[._-][a-z0-9]+)*", s.lower())


def toy(words):
    v = [len(group.intersection(words)) for group in AXES]
    norm = math.sqrt(sum(x*x for x in v)) or 1
    return [x/norm for x in v]


def ranking(query, method):
    """Tie-break by source. An explicit term-count embedding replaces a learned encoder."""
    def ordered(scores):
        return sorted(scores, key=lambda ref: (-scores[ref], ref))

    docs = {ref: terms(t + " " + s) for ref, t, s in LIBRARY}
    n = len(docs)
    avg = sum(map(len, docs.values())) / n
    wanted = set(terms(query))
    sparse, vector = defaultdict(float), {}
    q = toy(wanted)
    for ref, words in docs.items():
        count = Counter(words)
        norm = 0.25 + 0.75 * len(words) / avg
        for term in sorted(wanted.intersection(words)):
            df = sum(term in doc for doc in docs.values())
            idf = math.log1p((n - df + .5) / (df + .5))
            sparse[ref] += idf * count[term] * 2.2 / (count[term] + 1.2 * norm)
        score = sum(a*b for a, b in zip(toy(words), q))
        if score > 0:
            vector[ref] = score

    if method == "bm25":
        return ordered(sparse)[:3]
    if method == "vector":
        return ordered(vector)[:3]
    fusion = defaultdict(float)
    for scores in (sparse, vector):
        for rank, ref in enumerate(ordered(scores)[:5], 1):
            fusion[ref] += 1 / (60 + rank)
    pool = ordered(fusion)
    if method == "hybrid":
        pool.sort(key=lambda r: (DB[r]["kind"] == "guide", len(wanted.intersection(docs[r]))),
                  reverse=True)
    return pool[:3]


def pack(query, lines, refs, limit):
    def size():
        return len(json.dumps(body, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))

    body = dict(lines=[dict(line=n, text=s) for n, s in enumerate(lines, 1)],
                question=query, references=[])
    if size() > limit:
        raise ValueError("scene_over_budget")
    for ref in refs:
        body["references"].append(DB[ref])
        if size() > limit:
            body["references"].pop()
    return size(), [r["ref"] for r in body["references"]]


def experiment(method, limit, trust_first=False):
    totals = [0, 0, 0]
    for n, (query, lines) in enumerate(QUESTIONS):
        top = ranking(query, method)
        size, kept = pack(query, lines, top, limit)
        selected = next((r for r in kept if trust_first or DB[r]["kind"] == "guide"), None)
        # Scoring is separate. Each question is labelled with a line pair.
        target = f"runbook@2:L{2*n+1}-{2*n+2}"
        row = (target in top, target in kept, target == selected)
        totals = [a+b for a, b in zip(totals, row)]
        print(f"Q{n+1}", size, top, "->", kept, "->", selected, row)
    return totals


if __name__ == "__main__":
    methods = ["bm25", "vector", "rrf", "hybrid"]
    if "--export" in sys.argv:
        items = [dict(query=q, lines=lines, top=[ranking(q, m) for m in methods])
                 for q, lines in QUESTIONS]
        print(json.dumps(dict(blocks=DB, items=items), indent=2))
    else:
        method = sys.argv[1] if len(sys.argv) > 1 else "bm25"
        budget = int(sys.argv[2]) if len(sys.argv) > 2 else 850
        if method not in methods:
            raise SystemExit("choose bm25, vector, rrf or hybrid")
        print("hits, kept, correct:", experiment(method, budget, "--first" in sys.argv))
