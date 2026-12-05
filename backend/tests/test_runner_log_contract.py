"""Exercise the actual runner methods in isolation (no Flask, Zep or OASIS)."""
import ast
import json
from datetime import datetime
from pathlib import Path
import os
import tempfile
from types import SimpleNamespace
from typing import Optional, List
import unittest
from unittest.mock import Mock
from test_jsonl_cursor import cursor

RUNNER = Path(__file__).resolve().parents[1] / 'app/services/simulation_runner.py'


def load_runner():
    source = ast.parse(RUNNER.read_text(encoding='utf-8'))
    cls = next(n for n in source.body if isinstance(n, ast.ClassDef) and n.name == 'SimulationRunner')
    cls.body = [n for n in cls.body if isinstance(n, ast.FunctionDef) and n.name in ('_read_action_log', 'get_all_actions')]
    module = ast.fix_missing_locations(ast.Module(body=[cls], type_ignores=[]))
    env = dict(os=os, json=json, datetime=datetime, SimulationRunState=SimpleNamespace, Optional=Optional, List=List, AgentAction=SimpleNamespace,
               logger=Mock(), ZepGraphMemoryManager=Mock(), RunnerStatus=SimpleNamespace(COMPLETED='completed'),
               iter_complete_records=cursor.iter_complete_records)
    exec(compile(module, str(RUNNER), 'exec'), env)
    return env['SimulationRunner'], env


class RunnerContract(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.runner, self.env = load_runner()
        self.runner.RUN_STATE_DIR = str(self.root)
        self.runner._graph_memory_enabled = {}
        self.runner._check_all_platforms_completed = lambda state: False
        self.actions = []
        self.state = SimpleNamespace(simulation_id='test', current_round=0, add_action=self.actions.append)
        self.path = self.root / 'actions.jsonl'

    def test_incomplete_tail_not_lost(self):
        first = b'{"agent_id":1,"round":1}\n'
        second = b'{"agent_id":2,"round":2}\n'
        self.path.write_bytes(first + second[:10])
        offset = self.runner._read_action_log(str(self.path), 0, self.state, 'twitter')
        self.assertEqual(offset, len(first))
        with self.path.open('ab') as stream:
            stream.write(second[10:])
        offset = self.runner._read_action_log(str(self.path), offset, self.state, 'twitter')
        self.assertEqual(offset, len(first + second))
        self.assertEqual([a.agent_id for a in self.actions], [1, 2])

    def test_invalid_records_do_not_replay_valid_prefix(self):
        self.path.write_bytes(b'{"agent_id":1}\nnull\n{"agent_id":2}\n')
        offset = self.runner._read_action_log(str(self.path), 0, self.state, 'twitter')
        self.assertEqual(offset, self.path.stat().st_size)
        self.runner._read_action_log(str(self.path), offset, self.state, 'twitter')
        self.assertEqual([a.agent_id for a in self.actions], [1, 2])

    def test_external_update_failure_does_not_duplicate_local_action(self):
        self.path.write_bytes(b'{"agent_id":1}\n{"agent_id":2}\n')
        self.runner._graph_memory_enabled['test'] = True
        updater = self.env['ZepGraphMemoryManager'].get_updater.return_value
        updater.add_activity_from_dict.side_effect = RuntimeError('offline')
        offset = self.runner._read_action_log(str(self.path), 0, self.state, 'twitter')
        self.assertEqual(offset, self.path.stat().st_size)
        self.assertEqual([a.agent_id for a in self.actions], [1, 2])
        self.assertEqual(updater.add_activity_from_dict.call_count, 2)

    def test_empty_filtered_new_logs_do_not_fall_back(self):
        folder = self.root / 'test' / 'twitter'
        folder.mkdir(parents=True)
        (folder / 'actions.jsonl').touch()
        (folder.parent / 'actions.jsonl').touch()
        self.runner._read_actions_from_file = Mock(return_value=[])
        self.assertEqual(self.runner.get_all_actions('test', platform='twitter', agent_id=99), [])
        self.assertEqual(self.runner._read_actions_from_file.call_count, 1)

    def test_legacy_only_history_still_available(self):
        self.runner._read_actions_from_file = Mock(return_value=[])
        self.runner.get_all_actions('test', platform='twitter')
        self.assertEqual(self.runner._read_actions_from_file.call_count, 2)
        self.assertEqual(Path(self.runner._read_actions_from_file.call_args.args[0]).parent.name, 'test')
