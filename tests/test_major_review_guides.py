"""Check the maintained entry points in new major-release governance records."""
import fnmatch
import re
from pathlib import Path
import subprocess
import sys
import unittest


ROOT = Path(__file__).resolve().parents[1]


class MajorReviewGuideTests(unittest.TestCase):
    def test_governance_controls_route_to_the_maintainer_named_by_codeowners(self):
        entries = []
        for line in (ROOT / '.github/CODEOWNERS').read_text().splitlines():
            if line.strip() and not line.lstrip().startswith('#'):
                pattern, *owners = line.split()
                entries.append((pattern.removeprefix('/'), owners))

        def owners_for(path):
            match = []
            for pattern, owners in entries:
                if (pattern.endswith('/') and path.startswith(pattern)) or fnmatch.fnmatchcase(path, pattern):
                    match = owners
            return match

        maintainer = owners_for('.github/CODEOWNERS')
        self.assertTrue(maintainer and all(name.startswith('@') for name in maintainer))
        paths = ('CONSTITUTION.md', 'docs/graph-governance-constitution.md', 'docs/graph-governance-review.json',
                 '.github/workflows/reference-guard.yml', 'tools/major_release.py', 'tools/graph_governance.py',
                 'library/panel-design/governance.json', '.gitignore')
        for path in paths:
            with self.subTest(path=path):
                self.assertTrue((ROOT / path).is_file())
                self.assertEqual(owners_for(path), maintainer)
        self.assertIn('.github/CODEOWNERS', (ROOT / 'docs/maintenance-verification.md').read_text())

    def test_development_guide_options_resolve_in_the_installed_cli(self):
        text = (ROOT / 'docs/development-changes.md').read_text()
        commands = re.findall(r'^python3 -B tools/development_changes.py (.+)$', text, re.M)
        self.assertTrue(commands)
        options = {word for command in commands for word in command.split() if word.startswith('--')}
        self.assertLessEqual({'--base', '--inventory', '--json', '--panel-tools'}, options)
        help_text = subprocess.check_output([sys.executable, '-B', 'tools/development_changes.py', '--help'],
                                            cwd=ROOT, text=True)
        for option in options:
            self.assertIn(option, help_text)
