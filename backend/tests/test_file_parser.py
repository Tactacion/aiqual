"""Unit tests for app/utils/file_parser.py and app/services/text_processor.py."""
import subprocess
import sys
import textwrap

import pytest

from conftest import FILE_PARSER


# --- FileParser.extract_text ------------------------------------------------------

@pytest.mark.parametrize("name", ["notes.txt", "notes.md", "NOTES.MARKDOWN"])
def test_extracts_utf8_text_files(file_parser, tmp_path, name):
    """Plain-text formats are read as-is, and the suffix check ignores case."""
    p = tmp_path / name
    p.write_text("第一段 hello\nline 2", encoding="utf-8")
    assert file_parser.FileParser.extract_text(str(p)) == "第一段 hello\nline 2"


def test_non_utf8_file_is_decoded_not_rejected(file_parser, tmp_path):
    """A Latin-1 file is not valid UTF-8; the encoding fallback must still return text."""
    p = tmp_path / "legacy.txt"
    p.write_bytes("café au lait, naïve résumé".encode("latin-1"))
    out = file_parser.FileParser.extract_text(str(p))
    assert out.startswith("caf") and "lait" in out


def test_unsupported_suffix_raises_value_error(file_parser, tmp_path):
    p = tmp_path / "sheet.csv"
    p.write_text("a,b")
    with pytest.raises(ValueError):
        file_parser.FileParser.extract_text(str(p))


def test_missing_file_raises_file_not_found(file_parser, tmp_path):
    with pytest.raises(FileNotFoundError):
        file_parser.FileParser.extract_text(str(tmp_path / "nope.txt"))


def test_extract_from_multiple_labels_each_document_and_keeps_going(file_parser, tmp_path):
    """Each file gets a numbered header; a bad file is reported inline, not raised."""
    a = tmp_path / "a.txt"; a.write_text("alpha")
    b = tmp_path / "b.md"; b.write_text("beta")
    out = file_parser.FileParser.extract_from_multiple([str(a), str(tmp_path / "gone.txt"), str(b)])
    parts = out.split("\n\n")
    assert parts[0] == "=== 文档 1: a.txt ===\nalpha"
    assert parts[1].startswith("=== 文档 2: ") and "gone.txt" in parts[1] and "提取失败" in parts[1]
    assert parts[2] == "=== 文档 3: b.md ===\nbeta"


# --- split_text_into_chunks ---------------------------------------------------------

def test_short_text_is_one_chunk_and_blank_text_is_none(file_parser):
    assert file_parser.split_text_into_chunks("hello", 500, 50) == ["hello"]
    assert file_parser.split_text_into_chunks("   ", 500, 50) == []
    assert file_parser.split_text_into_chunks("", 500, 50) == []


def test_chunks_respect_size_and_cover_the_text(file_parser):
    text = " ".join(f"w{i}" for i in range(400))
    chunks = file_parser.split_text_into_chunks(text, chunk_size=100, overlap=20)
    assert all(len(c) <= 100 for c in chunks)
    assert all(c in text for c in chunks)
    assert chunks[0].startswith("w0") and chunks[-1].endswith("w399")


def test_consecutive_chunks_overlap(file_parser):
    """With no sentence breaks, each chunk starts `overlap` chars before the previous end."""
    text = "abcdefghij" * 10
    chunks = file_parser.split_text_into_chunks(text, chunk_size=30, overlap=10)
    for prev, nxt in zip(chunks, chunks[1:]):
        assert prev[-10:] == nxt[:10]


def test_splits_at_sentence_boundary(file_parser):
    """A sentence end past 30% of the chunk is preferred over a hard cut."""
    text = "A" * 50 + ". " + "B" * 100
    chunks = file_parser.split_text_into_chunks(text, chunk_size=80, overlap=0)
    assert chunks[0] == "A" * 50 + "."


def test_chinese_full_stop_is_a_boundary(file_parser):
    text = "甲" * 40 + "。" + "乙" * 60
    chunks = file_parser.split_text_into_chunks(text, chunk_size=60, overlap=0)
    assert chunks[0] == "甲" * 40 + "。"


@pytest.mark.xfail(strict=True, reason="BUG: with overlap >= chunk_size and no sentence break, "
                   "`start = end - overlap` never advances, so the loop never ends")
def test_overlap_not_smaller_than_chunk_size_terminates(file_parser):
    """Run in a subprocess with a timeout so the hang cannot stall the suite."""
    code = textwrap.dedent(f"""
        import importlib.util
        spec = importlib.util.spec_from_file_location("fp", {str(FILE_PARSER)!r})
        fp = importlib.util.module_from_spec(spec); spec.loader.exec_module(fp)
        fp.split_text_into_chunks("x" * 25, chunk_size=10, overlap=10)
    """)
    try:
        subprocess.run([sys.executable, "-c", code], timeout=5, check=True)
    except subprocess.TimeoutExpired:
        pytest.fail("split_text_into_chunks did not return within 5 s")


# --- TextProcessor ---------------------------------------------------------------------

def test_preprocess_normalises_newlines_and_whitespace(text_processor):
    raw = "  line one  \r\nline two\r\r\n\n\n\nline three  "
    assert text_processor.TextProcessor.preprocess_text(raw) == "line one\nline two\n\nline three"


def test_text_stats(text_processor):
    assert text_processor.TextProcessor.get_text_stats("a b\nc") == dict(total_chars=5, total_lines=2, total_words=3)
