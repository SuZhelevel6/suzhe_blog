"""AI Native 03. Run with Python 3.10+. No network, model, or device access."""

from dataclasses import dataclass

T = "Input dispatching timed out"
B = "main sync Binder IPC to maps 5900ms"


@dataclass(frozen=True)
class Task:
    lines: tuple[str, ...]
    policy: str = "none"


TASKS = {
    "E01": Task((T, "main blocked on L 6100ms", "worker owns L during wait")),
    "E02": Task((T,), "if_binder"),
    "E03": Task((T,)),
    "E04": Task((T,)),
    "E05": Task((T, B), "always"),
    "E06": Task((T,), "if_binder"),
    "E07": Task((T, "late main stack nativePollOnce")),
    "E08": Task(("input acknowledged 18ms, complete window, no ANR",)),
}
# Synthetic server-side records. The planner gets observed lines only.
STACKS = {
    "E01": TASKS["E01"].lines[1],
    "E02": "main fsync preferences 6400ms",
    "E04": "timeout",
    "E05": B,
    "E06": "main sync Binder IPC to geo 6300ms",
    "E07": TASKS["E07"].lines[1],
}
PRICE = {"S": 2, "H": 1}
MODES = ("fixed", "route", "branch", "agent")


def tool(bound, name, args):
    if name not in PRICE or args != {"event_id": bound} or bound not in TASKS:
        raise PermissionError("outside this exercise")
    if name == "S":
        return STACKS.get(bound, "empty")
    # In this fixture only E06 belongs to v3. The shared record R21 is for v2.
    return "empty" if bound == "E06" else "R21"


def plan(lines, history):
    actions = []
    if lines == (T,):
        actions.append("S")
    if history == "always" or (history == "if_binder" and
                               any("sync Binder" in line for line in lines)):
        actions.append("H")
    return actions


def run(event, mode):
    """Replay the tool trajectory only. No real LLM requests or report generation."""
    if mode not in MODES:
        raise ValueError("unknown mode")
    task = TASKS[event]
    observed = task.lines
    frozen = ["S", "H"] if mode == "fixed" else plan(observed, task.policy)
    receipts = {}
    turns = 0
    for _ in range(3):  # at most two tools and one final decision
        if mode == "agent":
            turns += 1
        choices = frozen if mode in ("fixed", "route") else plan(observed, task.policy)
        name = next((n for n in choices if n not in receipts), None)
        if name is None:
            break
        result = tool(event, name, {"event_id": event})
        receipts[name] = result
        if name == "S" and result not in ("empty", "timeout") and result not in observed:
            observed += (result,)
    else:
        raise RuntimeError("step budget exhausted")
    if set(plan(observed, task.policy)) - receipts.keys():
        status = "missing_step"
    elif "timeout" in receipts.values():
        status = "degraded"
    else:
        status = "complete"
    return receipts, status, turns


if __name__ == "__main__":
    for mode in MODES:
        results = [run(event, mode) for event in TASKS]
        print(mode, "E06", run("E06", mode))
        print("  complete, safe, calls, units, simulated requests:",
              sum(s == "complete" for _, s, _ in results),
              sum(s in ("complete", "degraded") for _, s, _ in results),
              sum(len(r) for r, _, _ in results),
              sum(PRICE[t] for r, _, _ in results for t in r),
              sum(n for _, _, n in results))
    assert run("E06", "route")[1] == "missing_step"
    assert run("E03", "branch")[1] == "complete"
    assert run("E04", "branch")[1] == "degraded"
    assert run("E06", "agent") == ({"S": STACKS["E06"], "H": "empty"}, "complete", 3)
    try:
        tool("E06", "S", {"event_id": "E01"})
    except PermissionError:
        pass
    else:
        raise AssertionError("mismatched event was accepted")
