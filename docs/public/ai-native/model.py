"""AI Native 01. Python 3.10+. Numeric examples only, no model or API key."""

from math import exp, log, sqrt
from random import Random


def softmax(scores):
    peak = max(scores)
    values = [exp(v - peak) for v in scores]
    return [v / sum(values) for v in values]


def attention(last):
    keys = [(1, 0), (0, 1), (1, 1)]
    values = [(2, 0), (0, 4), last]
    result = []
    for i, (x, y) in enumerate(keys):
        scores = [(x*a + y*b) / sqrt(2) for a, b in keys[:i+1]]
        weights = softmax(scores)
        out = [sum(w * values[j][k] for j, w in enumerate(weights)) for k in range(2)]
        result.append([round(n, 4) for n in out])
    return result


def distribution(temperature, top_p):
    if not (temperature >= 0 and 0 < top_p <= 1):
        raise ValueError("out of range")
    if temperature == 0:
        return [1.0, 0.0, 0.0]
    # Scores already in descending order.
    probs = softmax([log(x) / temperature for x in (6, 3, 1)])
    keep = []
    for p in probs:
        keep.append(p if sum(keep) < top_p - 1e-12 else 0.0)
    return [p / sum(keep) for p in keep]


def validate(lines, report):
    """Demonstrate separate source and evidence checks for one fixed timeout fixture."""
    if not lines or lines[0] != "Input dispatching timed out":
        raise ValueError("unsupported example")
    seen = set()
    for number, quote in report["evidence"]:
        if type(number) is not int or not 1 <= number <= len(lines):
            raise ValueError("invalid line")
        if number in seen or lines[number - 1] != quote:
            raise ValueError("invalid citation")
        seen.add(number)
    if report["phenomenon"] != "input_timeout" or 1 not in seen:
        raise ValueError("unverified event")
    if report["hypothesis"] is not None or report["missing"] != "stack" or seen != {1}:
        raise ValueError("unsupported claim for this fixture")


if __name__ == "__main__":
    original = attention((2, 4))
    changed = attention((10, 0))
    print("original", original, "changed", changed)
    assert original[:2] == changed[:2] and original[-1] != changed[-1]
    rng = Random(27)
    for t, p in [(1, 1), (1, .9), (.5, 1), (0, 1)]:
        probs = distribution(t, p)
        draws = rng.choices(range(3), weights=probs, k=100)
        print(t, p, [round(x, 4) for x in probs], [draws.count(i) for i in range(3)])
    lines = ["Input dispatching timed out", "worker SQL 5800ms, no dependency shown"]
    report = dict(phenomenon="input_timeout", evidence=[(1, lines[0])],
                  hypothesis=None, missing="stack")
    validate(lines, report)
    for change in [dict(evidence=[(0, lines[-1])]),
                   dict(evidence=list(enumerate(lines, 1)), hypothesis="io", missing=None)]:
        try:
            validate(lines, report | change)
        except ValueError as e:
            print("rejected:", e)
        else:
            raise AssertionError("invalid report passed")
