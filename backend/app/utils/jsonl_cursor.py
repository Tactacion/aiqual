"""Incremental reads of append-only UTF-8 JSON Lines logs.

Offsets are byte offsets. An incomplete tail is not consumed until its newline
arrives. Invalid *complete* records are surfaced as None, so a caller can
advance past them without replaying preceding actions.
"""
import json
from typing import Iterator, Optional, Tuple


def iter_complete_records(path: str, offset: int = 0) -> Iterator[Tuple[int, Optional[dict]]]:
    if offset < 0:
        raise ValueError("offset must be nonnegative")
    with open(path, "rb") as stream:
        stream.seek(offset)
        while True:
            raw = stream.readline()
            if not raw or not raw.endswith(b"\n"):
                return
            try:
                data = json.loads(raw.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                data = None
            yield stream.tell(), data if isinstance(data, dict) else None
