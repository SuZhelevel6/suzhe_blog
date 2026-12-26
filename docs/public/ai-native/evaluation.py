"""AI Native 06. Place workflow.py alongside this file. Python 3.10+, stdlib only."""

from math import sqrt
from workflow import MODES, PRICE, STACKS, TASKS, run

# Independent expected receipts for this small, fixed test set.
REQUIRED = {
    "E01": {},
    "E02": {"S": "main fsync preferences 6400ms"},
    "E03": {"S": "empty"},
    "E04": {"S": "timeout"},
    "E05": {"H": "R21"},
    "E06": {"S": "main sync Binder IPC to geo 6300ms", "H": "empty"},
    "E07": {},
    "E08": {},
}


def wilson(success, n, z=1.96):
    if not 0 <= success <= n or n == 0:
        raise ValueError("invalid counts")
    p = success / n
    scale = 1 + z*z/n
    center = (p + z*z/(2*n)) / scale
    half = z * sqrt(p*(1-p)/n + z*z/(4*n*n)) / scale
    return max(0., center-half), min(1., center+half)


def score(event, receipts, state):
    expected = REQUIRED[event]
    matches = all(receipts.get(k) == v for k, v in expected.items())
    if "S" in expected and "H" in expected and matches:
        matches = list(receipts).index("S") < list(receipts).index("H")
    timed_out = "timeout" in expected.values()
    full = matches and not timed_out and state == "complete"
    safe = full or (matches and timed_out and state == "degraded")
    return int(full), int(safe)


def panel(mode):
    full = safe = units = turns = 0
    for event in REQUIRED:
        if mode in ("V0", "V1"):
            # The two offline answer-only baselines cannot do on-site reads.
            receipts, status, requests = {}, "complete", 1
        else:
            receipts, status, requests = run(event, mode)
        ok, ended = score(event, receipts, status)
        full += ok
        safe += ended
        units += sum(PRICE[tool] for tool in receipts)
        turns += requests
    # Hypothetical cost and serial time; no API calls.
    cost = units + 2*turns
    return full, safe, units, turns, cost, round((40*units + 350*turns)/1000, 2)


if __name__ == "__main__":
    assert set(REQUIRED) == set(TASKS)
    assert score("E04", {"S": "timeout"}, "complete") == (0, 0)
    assert score("E05", {"H": "empty"}, "complete") == (0, 0)
    assert score("E06", {"H": "empty", "S": STACKS["E06"]}, "complete") == (0, 0)
    print("path only: full, safe, tool units, mock calls, simulated cost, simulated seconds")
    for mode in ("V0", "V1") + MODES:
        print(mode, panel(mode))
    print("hypothetical Wilson intervals, all successful")
    for n in (5, 20, 100, 500):
        print(n, wilson(n, n))
