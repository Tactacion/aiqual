# Running the tests

```bash
cd backend
pip install pytest charset-normalizer
python -m pytest tests
```

`conftest.py` loads each module straight from its file, with a stub logger. Importing the `app` package would run
`load_dotenv`, pull in the LLM client and create `backend/logs/` at import time.

**Covered:** `utils/file_parser.py` (text/markdown extraction, encoding fallback, unsupported and missing files, multi-file
merge, `split_text_into_chunks` sizes, overlap and sentence boundaries), `services/text_processor.py` (preprocessing,
stats), `utils/retry.py` (sync and async backoff, jitter range, exception filtering, `on_retry`, `RetryableAPIClient` batch).

**Known bug, pinned as strict `xfail`:** `split_text_into_chunks` never returns when `overlap >= chunk_size` and the text has
no sentence break (the test runs it in a subprocess with a 5 s timeout).

**Not covered:** PDF extraction (needs PyMuPDF), `utils/zep_paging.py` (needs `zep_cloud`), the LLM client, Flask routes and
the simulation services.
