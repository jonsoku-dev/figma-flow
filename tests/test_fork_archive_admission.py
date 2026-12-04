"""Refuse an unaligned fork archive even when the major-version gate does not apply."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

TOOL = Path(__file__).resolve().parents[1] / 'tools/major_release.py'


class ForkArchiveAdmission(unittest.TestCase):
    def test_fork_cannot_package_version_ahead_of_original(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            project = root/'fork'
            official = root/'official'
            for checkout, version in ((official,'0.9.1'),(project,'0.9.2')):
                checkout.mkdir()
                (checkout/'.codex-plugin').mkdir()
                for filename in ('plugin.json','.codex-plugin/plugin.json'):
                    (checkout/filename).write_text(json.dumps({'name':'figma-flow','version':version}))
                git = ['git','-c','user.name=Fixture','-c','user.email=test@example.invalid','-C',str(checkout)]
                for args in (['init','-q'],['add','.'],['commit','-qm','fixture'],['tag','v'+version]):
                    subprocess.run(git + args, check=True)
            subprocess.run(['git','-C',str(project),'remote','add','origin','https://github.com/jonsoku-dev/figma-flow.git'],check=True)
            archive = root/'forbidden.zip'
            # The publishing repository is a fork even if its local remote was changed.
            env = {**os.environ, 'GITHUB_ACTIONS':'true', 'GITHUB_REPOSITORY':'fixture/organization',
                   'GIT_ALLOW_PROTOCOL':'file','GIT_CONFIG_COUNT':'1',
                   'GIT_CONFIG_KEY_0':'url.'+official.as_uri()+'.insteadOf',
                   'GIT_CONFIG_VALUE_0':'https://github.com/jonsoku-dev/figma-flow.git'}
            result = subprocess.run([sys.executable,'-B',str(TOOL),'--repo',str(project),
                                     '--if-major','--archive',str(archive)],env=env,capture_output=True,text=True)
            self.assertNotEqual(result.returncode,0,'unaligned fork must not publish an archive')
            self.assertIn('upstream-version-mismatch',result.stdout)
            self.assertFalse(archive.exists())
