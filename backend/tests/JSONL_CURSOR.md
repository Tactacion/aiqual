# Action log integrity

The live reader follows append-only UTF-8 JSON Lines files by **byte offset**.
A record is complete only when its newline is present. An unfinished record is
retained for the next poll, including a split multibyte UTF-8 character. Invalid
complete records are skipped with a warning containing the platform and byte
offset, never their payload. Successfully handled records advance the cursor;
a failed best-effort Zep graph update is logged and does not replay local actions.
The graph update is not retried or guaranteed to be delivered. The history query
uses the legacy combined file only when neither per-platform file exists, not
when the current filters happen to select zero actions.

Run from the repository root:

```sh
python3 -m unittest discover -s backend/tests -p 'test_jsonl_cursor.py' -v
python3 -m unittest discover -s backend/tests -p 'test_runner_log_contract.py' -v
```

The second suite executes selected methods from the actual runner source in
isolation with fake state and graph dependencies. These tests need no API keys,
LLM calls, or simulator. This is not an end-to-end OASIS run or a validation of
social simulation predictions. The reader assumes append-only logs, not rotation
or truncation while a process is running; offsets are not persisted across
process restarts. A writer must terminate records with a newline. Existing
reference scripts under `mirofish-ref` are not changed; the active backend is
missing its launch scripts at the reviewed revision.
