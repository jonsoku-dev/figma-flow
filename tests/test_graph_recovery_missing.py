import hashlib
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tests import test_graph_sync as graph_tests


class MissingProjectionTests(unittest.TestCase):
    def test_removed_projection_is_rejected_before_graph_publication(self):
        fixture = graph_tests.GraphSyncTests()
        fixture.setUp()
        self.addCleanup(fixture.doCleanups)
        graph_tests.emit_web_module(fixture.path, fixture.web)
        before = fixture.path.read_bytes()
        expected_web = hashlib.sha256(fixture.web.read_bytes()).hexdigest()
        output = fixture.directory / "missing-projection"

        def remove_before_publishing(*args, **kwargs):
            if kwargs.get("web_module") == fixture.web:
                fixture.web.unlink()
            return graph_tests.update_graph_values(*args, **kwargs)

        refusal = None
        with patch("graph_sync.update_graph_values", side_effect=remove_before_publishing):
            try:
                graph_tests.import_values(fixture.path, fixture.pairing,
                                          fixture.changed("b/size/button", 24), fixture.web, output, True,
                                          expected_web_sha256=expected_web)
            except (RuntimeError, ValueError) as error:
                refusal = error
        self.assertEqual(fixture.path.read_bytes(), before)
        self.assertFalse(fixture.web.exists())
        self.assertIsInstance(refusal, ValueError, "removed projection must be a stale input, not a recovery failure")
        self.assertIn("stale web projection", str(refusal))


if __name__ == "__main__":
    case = MissingProjectionTests("test_removed_projection_is_rejected_before_graph_publication")
    try:
        case.test_removed_projection_is_rejected_before_graph_publication()
    finally:
        case.doCleanups()
