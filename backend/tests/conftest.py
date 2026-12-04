"""Load the modules under test without importing the ``app`` package.

Importing ``app`` runs the Flask factory module, ``config`` (load_dotenv) and
``app.utils`` (which pulls in the LLM client), and ``app.utils.logger`` creates
``backend/logs/`` with a log file at import time. To keep these unit tests free
of those side effects, each module is loaded from its file into a throwaway
package ``_aq`` with a stub ``logger`` module. No application code is changed.
"""
import importlib.util
import logging
import sys
import types
from pathlib import Path

import pytest

APP = Path(__file__).resolve().parents[1] / "app"


def _package(name):
    mod = types.ModuleType(name)
    mod.__path__ = []
    sys.modules[name] = mod
    return mod


def _load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


_package("_aq")
_package("_aq.utils")
_package("_aq.services")
_logger_stub = types.ModuleType("_aq.utils.logger")
_logger_stub.get_logger = logging.getLogger
sys.modules["_aq.utils.logger"] = _logger_stub

FILE_PARSER = APP / "utils" / "file_parser.py"


@pytest.fixture(scope="session")
def file_parser():
    return _load("_aq.utils.file_parser", FILE_PARSER)


@pytest.fixture(scope="session")
def retry():
    return _load("_aq.utils.retry", APP / "utils" / "retry.py")


@pytest.fixture(scope="session")
def text_processor(file_parser):
    return _load("_aq.services.text_processor", APP / "services" / "text_processor.py")
