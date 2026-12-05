"""No network, models or third-party packages needed."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

MODULE = Path(__file__).resolve().parents[1] / "app/utils/jsonl_cursor.py"
spec = importlib.util.spec_from_file_location("jsonl_cursor", MODULE)
assert spec and spec.loader
cursor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cursor)


class CursorTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / "actions.jsonl"
        self.path.touch()

    def append(self, raw):
        with self.path.open("ab") as stream:
            stream.write(raw)

    def read(self, offset=0):
        return list(cursor.iter_complete_records(str(self.path), offset))

    def test_partial_record_replayed_exactly_once(self):
        self.append(b'{"agent_id":1}\n{"agent_')
        first = self.read()
        self.assertEqual(first, [(15, {"agent_id": 1})])
        self.assertEqual(self.read(first[-1][0]), [])
        self.append(b'id":2}\n')
        second = self.read(first[-1][0])
        self.assertEqual(second, [(30, {"agent_id": 2})])
        self.assertEqual(self.read(second[-1][0]), [])

    def test_split_utf8_character(self):
        raw = json.dumps({"text": "猫"}, ensure_ascii=False).encode() + b"\n"
        cut = raw.index("猫".encode()) + 1
        self.append(raw[:cut])
        self.assertEqual(self.read(), [])
        self.append(raw[cut:])
        self.assertEqual(self.read(), [(len(raw), {"text": "猫"})])

    def test_valid_json_without_newline_waits(self):
        self.append(b'{"a":1}')
        self.assertEqual(self.read(), [])
        self.append(b'\n')
        self.assertEqual(self.read(), [(8, {"a": 1})])

    def test_bad_complete_records_advance(self):
        self.append(b'\xff\nnot json\nnull\n[]\n\n{"a":1}\n')
        rows = self.read()
        self.assertEqual([r for _, r in rows], [None] * 5 + [{"a": 1}])
        self.assertEqual(rows[-1][0], self.path.stat().st_size)

    def test_crlf(self):
        self.append(b'{}\r\n{}\r\n')
        self.assertEqual(self.read(), [(4, {}), (8, {})])

    def test_empty(self):
        self.assertEqual(self.read(), [])

    def test_negative_cursor(self):
        with self.assertRaises(ValueError):
            self.read(-1)

    def test_multiple_batches(self):
        offset = 0
        seen = []
        for i in range(20):
            self.append(json.dumps({"round": i}).encode() + b"\n")
            for offset, record in self.read(offset):
                seen.append(record["round"])
        self.assertEqual(seen, list(range(20)))


if __name__ == "__main__":
    unittest.main()
