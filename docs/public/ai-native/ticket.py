"""AI Native 04. Python 3.10+. Two local SQLite files, no HTTP or model access.
Only demonstrates crash windows and deduplication. No real approval or authorization service.
"""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sqlite3
import subprocess
import sys
from tempfile import TemporaryDirectory


def put(db, key, body):
    with sqlite3.connect(db, timeout=5) as c:
        c.execute("INSERT INTO tickets(op, body) VALUES (?, ?) ON CONFLICT(op) DO NOTHING",
                  (key, body))
        number, saved = c.execute("SELECT id, body FROM tickets WHERE op=?", (key,)).fetchone()
        if body != saved:
            raise ValueError("key_conflict")
        return number


def dispatch(root, lose_ack):
    # A test task with an approved immutable draft. There is no live approval service.
    key, body = "alpha:create:T6", "rev2: inspect geo reply"
    with sqlite3.connect(root / "task.db") as c:
        c.execute("CREATE TABLE task(op TEXT PRIMARY KEY, body TEXT, state TEXT, ticket INTEGER)")
        c.execute("INSERT INTO task VALUES (?, ?, 'UNKNOWN', NULL)", (key, body))
    # This worker exits either before sending or after the target commit but before saving the reply.
    if lose_ack:
        put(root / "target.db", key, body)


def recover(root):
    with sqlite3.connect(root / "task.db") as c:
        key, body, state, number = c.execute("SELECT * FROM task").fetchone()
    if state == "DONE":
        return number
    if state != "UNKNOWN":
        raise ValueError("unexpected state")
    with sqlite3.connect(root / "target.db") as c:
        found = c.execute("SELECT id, body FROM tickets WHERE op=?", (key,)).fetchone()
    if found:
        if found[1] != body:
            raise ValueError("key_conflict")
        number = found[0]
    else:
        # Safe only under this fixture's assumptions: continuing authority, original body and
        # key, retry budget, and transactional deduplication at the receiving end.
        number = put(root / "target.db", key, body)
    with sqlite3.connect(root / "task.db") as c:
        c.execute("UPDATE task SET state='DONE', ticket=? WHERE op=? AND state='UNKNOWN'",
                  (number, key))
    return number


def exercise(lose_ack):
    with TemporaryDirectory() as directory:
        root = Path(directory)
        db = root / "target.db"
        with sqlite3.connect(db) as c:
            c.execute("CREATE TABLE tickets(id INTEGER PRIMARY KEY, op TEXT UNIQUE NOT NULL,"
                      "body TEXT NOT NULL)")
        subprocess.run([sys.executable, __file__, directory, str(int(lose_ack))], check=True)
        with sqlite3.connect(root / "task.db") as c:
            key, body, state, number = c.execute("SELECT * FROM task").fetchone()
        with sqlite3.connect(db) as c:
            before = c.execute("SELECT count(*) FROM tickets").fetchone()[0]
        print(state, number, "remote before recovery:", before)
        assert state == "UNKNOWN" and number is None and before == int(lose_ack)
        # Exercise the target's UNIQUE constraint even when two senders overlap.
        with ThreadPoolExecutor(max_workers=2) as pool:
            ids = list(pool.map(recover, [root, root]))
            repeats = list(pool.map(lambda _: put(db, key, body), range(2)))
        assert ids == repeats == [1, 1] and recover(root) == 1
        try:
            put(db, key, "different draft")
        except ValueError as e:
            assert str(e) == "key_conflict"
        else:
            raise AssertionError("same key with different data accepted")
        with sqlite3.connect(db) as c:
            rows = c.execute("SELECT * FROM tickets").fetchall()
        assert rows == [(1, key, body)]
        print("DONE", ids, "remote after recovery:", len(rows))


if __name__ == "__main__":
    if len(sys.argv) == 1:
        exercise(False)
        exercise(True)
    else:
        dispatch(Path(sys.argv[1]), bool(int(sys.argv[2])))
