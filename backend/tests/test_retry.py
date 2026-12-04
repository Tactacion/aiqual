"""Unit tests for app/utils/retry.py. time.sleep / asyncio.sleep are recorded, not slept."""
import asyncio

import pytest


@pytest.fixture
def sleeps(retry, monkeypatch):
    rec = []
    monkeypatch.setattr(retry.time, "sleep", rec.append)

    async def fake(s):
        rec.append(s)
    monkeypatch.setattr(asyncio, "sleep", fake)
    return rec


def flaky(fails, exc=ConnectionError):
    """A callable that raises `exc` `fails` times, then returns 'ok'."""
    state = {"calls": 0}

    def f(*args, **kwargs):
        state["calls"] += 1
        if state["calls"] <= fails:
            raise exc(f"fail {state['calls']}")
        return ("ok", args, kwargs)
    f.state = state
    return f


# --- retry_with_backoff -----------------------------------------------------------

def test_success_needs_no_retry(retry, sleeps):
    f = flaky(0)
    assert retry.retry_with_backoff()(f)(1, k=2) == ("ok", (1,), {"k": 2})
    assert sleeps == []


def test_exponential_backoff_without_jitter(retry, sleeps):
    """Delays 1, 2, 4 ... (factor 2), capped at max_delay."""
    f = flaky(4)
    wrapped = retry.retry_with_backoff(max_retries=4, initial_delay=1, max_delay=3, jitter=False)(f)
    assert wrapped()[0] == "ok"
    assert sleeps == [1, 2, 3, 3]


def test_jitter_scales_delay_between_half_and_one_and_a_half(retry, sleeps, monkeypatch):
    monkeypatch.setattr(retry.random, "random", lambda: 0.0)
    retry.retry_with_backoff(max_retries=1, initial_delay=2)(flaky(1))()
    monkeypatch.setattr(retry.random, "random", lambda: 0.999)
    retry.retry_with_backoff(max_retries=1, initial_delay=2)(flaky(1))()
    assert sleeps[0] == pytest.approx(1.0) and sleeps[1] == pytest.approx(2.998)


def test_gives_up_after_max_retries_and_reraises(retry, sleeps):
    """max_retries=2 means 3 calls in total; the last exception propagates."""
    f = flaky(10)
    with pytest.raises(ConnectionError, match="fail 3"):
        retry.retry_with_backoff(max_retries=2, jitter=False)(f)()
    assert f.state["calls"] == 3 and len(sleeps) == 2


def test_only_listed_exceptions_are_retried(retry, sleeps):
    f = flaky(1, exc=KeyError)
    with pytest.raises(KeyError):
        retry.retry_with_backoff(exceptions=(ConnectionError,))(f)()
    assert f.state["calls"] == 1 and sleeps == []


def test_on_retry_callback_gets_exception_and_attempt_number(retry, sleeps):
    seen = []
    retry.retry_with_backoff(max_retries=3, on_retry=lambda e, n: seen.append((str(e), n)))(flaky(2))()
    assert seen == [("fail 1", 1), ("fail 2", 2)]


def test_wrapper_keeps_function_name(retry):
    def call_llm():
        pass
    assert retry.retry_with_backoff()(call_llm).__name__ == "call_llm"


# --- retry_with_backoff_async ---------------------------------------------------------

def test_async_retries_then_succeeds(retry, sleeps):
    state = {"n": 0}

    @retry.retry_with_backoff_async(max_retries=3, initial_delay=0.5, jitter=False)
    async def go():
        state["n"] += 1
        if state["n"] < 3:
            raise TimeoutError
        return state["n"]
    assert asyncio.run(go()) == 3
    assert sleeps == [0.5, 1.0]


def test_async_gives_up(retry, sleeps):
    @retry.retry_with_backoff_async(max_retries=1, jitter=False)
    async def go():
        raise TimeoutError("down")
    with pytest.raises(TimeoutError, match="down"):
        asyncio.run(go())


# --- RetryableAPIClient -----------------------------------------------------------------

def test_client_call_with_retry_passes_arguments(retry, sleeps, monkeypatch):
    monkeypatch.setattr(retry.random, "random", lambda: 0.5)  # jitter factor 1.0
    client = retry.RetryableAPIClient(max_retries=2, initial_delay=1, backoff_factor=3)
    assert client.call_with_retry(flaky(2), "x", y=1) == ("ok", ("x",), {"y": 1})
    assert sleeps == [1, 3]


def test_batch_collects_failures_and_continues(retry, sleeps):
    client = retry.RetryableAPIClient(max_retries=1)

    def process(item):
        if item == "bad":
            raise ValueError("nope")
        return item.upper()
    results, failures = client.call_batch_with_retry(["a", "bad", "c"], process)
    assert results == ["A", "C"]
    assert failures == [{"index": 1, "item": "bad", "error": "nope"}]


def test_batch_can_stop_on_first_failure(retry, sleeps):
    client = retry.RetryableAPIClient(max_retries=0)
    with pytest.raises(ValueError):
        client.call_batch_with_retry(["bad", "a"], lambda i: (_ for _ in ()).throw(ValueError(i)),
                                     continue_on_failure=False)
