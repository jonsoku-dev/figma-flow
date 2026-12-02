from datetime import datetime, timedelta, timezone
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from metrics.collector import chart, connect, prepare_db, purge


class FeedbackCollectorIntervalTests(unittest.TestCase):
    def test_fractional_bounds_are_accepted_and_ordered_numerically(self):
        result = chart([{'count': 20, 'sum': 125.0,
                         'cumulative_buckets': {'10.5': 20, '2.5': 10, '+Inf': 20}}])[0]
        self.assertEqual(result['percentiles'], {'p50_upper_ms': 2.5, 'p95_upper_ms': 10.5})

    def test_expiry_removes_stored_report_and_its_intake_tally(self):
        now = datetime.now(timezone.utc)
        old = now - timedelta(days=31)
        with tempfile.TemporaryDirectory() as folder:
            path = prepare_db(Path(folder) / 'reports.db')
            with connect(path) as db:
                db.execute('INSERT INTO reports VALUES (?, ?, ?, ?, ?, ?, ?)',
                           ('project', 'plugin', 'id', b'{}', 'start', 'end', old.isoformat()))
                db.execute('INSERT INTO intake VALUES (?, ?, ?, ?, ?)',
                           ('project', 'plugin', old.date().isoformat(), 'stored', 1))
                purge(db, now, 30)
                self.assertEqual(db.execute('SELECT count(*) FROM reports').fetchone()[0], 0)
                self.assertEqual(db.execute('SELECT count(*) FROM intake').fetchone()[0], 0)
