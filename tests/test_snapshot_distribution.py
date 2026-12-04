"""Exercise signed snapshot distribution across checkout, ZIP and startup gates."""
import hashlib
import json
import os
import shutil
import stat
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
from zipfile import ZipFile

from tests.test_plugin_startup import package, startup

TOOLS = Path(startup.__file__).parent
PROVENANCE = '.figma-flow-provenance'
CANONICAL = 'https://github.com/jonsoku-dev/figma-flow.git'
ORGANIZATION = 'https://github.com/fixture-company/figma-flow'
VERSION = '1.7.0'


class SnapshotDistributionTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.canonical = self.root / 'canonical'
        self.organization = self.root / 'organization'
        self.canonical_uri = self.canonical.as_uri()
        self.trace = self.root / 'git-trace.jsonl'
        environment = patch.dict(os.environ, {
            'GITHUB_ACTIONS': 'false',
            'GIT_ALLOW_PROTOCOL': 'file',
            'GIT_CONFIG_GLOBAL': os.devnull,
            'GIT_CONFIG_NOSYSTEM': '1',
            'GIT_CONFIG_COUNT': '2',
            'GIT_CONFIG_KEY_0': f'url.{self.canonical_uri}.insteadOf',
            'GIT_CONFIG_VALUE_0': CANONICAL,
            'GIT_CONFIG_KEY_1': f'url.{self.organization.as_uri()}.insteadOf',
            'GIT_CONFIG_VALUE_1': ORGANIZATION,
            'GIT_TRACE2_EVENT': str(self.trace),
        })
        environment.start()
        self.addCleanup(environment.stop)
        package(self.canonical, VERSION)
        self.git(self.canonical, 'init', '-q')
        self.commit(self.canonical, 'Canonical release')
        self.git(self.canonical, 'tag', '-am', 'Canonical release', 'v' + VERSION)
        self.canonical_commit = self.git(self.canonical, 'rev-parse', 'HEAD')
        self.zip = self.root / 'canonical.zip'
        self.git(self.canonical, 'archive', '--format=zip', '--prefix=figma-flow-plugin/',
                 '--output', str(self.zip), 'HEAD')

        package(self.organization, '1.6.0')
        self.git(self.organization, 'init', '-q')
        self.git(self.organization, 'remote', 'add', 'origin', ORGANIZATION)
        self.commit(self.organization, 'Unrelated organization baseline')
        self.git(self.organization, 'tag', 'v1.6.0')
        package(self.organization, VERSION)
        self.host = startup.HostAdapter(installed_root=self.organization)
        self.addCleanup(self.host.discard)
        self.inventory = dict(authority=ORGANIZATION, version=VERSION,
                              marketplace='company-private', source_type='git')

    def run_command(self, *args, cwd=None, check=True):
        result = subprocess.run(args, cwd=cwd, capture_output=True, timeout=120)
        if check:
            self.assertEqual(result.returncode, 0, result.stderr.decode(errors='replace'))
        return result

    def git(self, repo, *args):
        result = self.run_command('git', '-c', 'user.name=Snapshot fixture',
                                  '-c', 'user.email=fixture@example.invalid',
                                  '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false',
                                  *args, cwd=repo)
        return result.stdout.decode().strip()

    def commit(self, repo, message):
        self.git(repo, 'add', '-A')
        self.git(repo, 'commit', '-qm', message)

    def release_org(self):
        self.commit(self.organization, 'Organization candidate')
        self.git(self.organization, 'tag', '-f', 'v' + VERSION)

    def cli(self, script, *args, expect=0):
        result = self.run_command(sys.executable, '-B', str(TOOLS / script), *args, check=False)
        self.assertEqual(result.returncode, expect, result.stdout.decode() + result.stderr.decode())
        return json.loads(result.stdout)

    def sign_candidate(self):
        canonical_key = self.root / 'canonical-key'
        organization_key = self.root / 'organization-key'
        for key in (canonical_key, organization_key):
            self.run_command('ssh-keygen', '-q', '-t', 'ed25519', '-N', '', '-f', str(key))
        trust = self.root / 'allowed_signers'
        organization_principal = 'org-' + hashlib.sha256(ORGANIZATION.encode()).hexdigest()
        trust.write_text(
            'canonical ' + canonical_key.with_suffix('.pub').read_text() +
            organization_principal + ' ' + organization_key.with_suffix('.pub').read_text()
        )
        environment = patch.dict(os.environ, {'FIGMA_FLOW_SNAPSHOT_SIGNERS': str(trust)})
        environment.start()
        self.addCleanup(environment.stop)
        evidence = self.root / 'signed-canonical'
        staged = self.root / 'staged'
        shutil.copytree(self.organization, staged, ignore=shutil.ignore_patterns('.git'))
        shared = ('--zip', str(self.zip), '--version', VERSION,
                  '--canonical-commit', self.canonical_commit)
        tool = str(TOOLS / 'snapshot_provenance.py')
        self.run_command(sys.executable, '-B', tool, 'canonical', *shared, '--key',
                         str(canonical_key), '--out', str(evidence))
        source = ('--canonical', str(evidence), '--root', str(staged))
        plan = self.cli('snapshot_provenance.py', 'plan', *shared, *source)
        self.run_command(sys.executable, '-B', tool, 'organization', *shared, *source,
                         '--key', str(organization_key), '--organization', ORGANIZATION,
                         '--approved-tree-sha256', plan['candidateTreeSha256'])
        shutil.copytree(staged / PROVENANCE, self.organization / PROVENANCE)

    def checkout(self, expect=0):
        return self.cli('fork_release_policy.py', '--checkout', str(self.organization),
                        '--ref', 'v' + VERSION, expect=expect)

    def package_zip(self, expect=0):
        self.distribution = self.root / 'distributed.zip'
        return self.cli('major_release.py', '--repo', str(self.organization), '--ref',
                        'v' + VERSION, '--if-major', '--archive', str(self.distribution), expect=expect)

    def align(self):
        candidate = self.host.candidate(None, self.inventory)
        return self.host.verify_upstream(candidate)

    def assert_canonical_object_absent(self, repo=None):
        result = self.run_command('git', 'cat-file', '-e', self.canonical_commit + '^{commit}',
                                  cwd=repo or self.organization, check=False)
        self.assertNotEqual(result.returncode, 0, 'The canonical commit object was imported.')

    def test_no_marker_still_requires_git_ancestry(self):
        self.release_org()
        self.assert_canonical_object_absent()
        self.assertEqual(self.checkout(expect=1)['reason'], 'upstream-ancestry-unverified')
        with self.assertRaisesRegex(startup.ExceptionStatus, 'upstream-ancestry-unverified'):
            self.align()
        calls = [json.loads(row).get('argv', []) for row in self.trace.read_text().splitlines()]
        self.assertTrue(any('fetch' in call and CANONICAL in call for call in calls))
        self.assert_canonical_object_absent()

    def assert_snapshot_alignment(self):
        self.assert_canonical_object_absent()
        proof = self.checkout()
        self.assertEqual(proof['provenanceMode'], 'signed-snapshot')
        self.assertEqual(proof['canonicalCommit'], self.canonical_commit)
        self.assertEqual(proof['organization'], ORGANIZATION)
        self.assertEqual(proof['version'], VERSION)
        self.assertEqual(proof['candidate_commit'], self.git(self.organization, 'rev-parse', 'HEAD'))
        report = self.package_zip()
        self.assertEqual(report['status'], 'not-applicable')
        startup_proof = self.align()
        self.assertEqual(report['upstream'], proof)
        self.assertEqual(startup_proof, proof)
        with ZipFile(self.distribution) as archive:
            prefix = 'figma-flow-plugin/'
            for name in ('canonical.json', 'canonical.json.sig', 'organization.json', 'organization.json.sig'):
                path = PROVENANCE + '/' + name
                self.assertEqual(archive.read(prefix + path), (self.organization / path).read_bytes())
        self.assert_canonical_object_absent()
        self.assert_canonical_object_absent(self.host.temporary / 'repo')
        self.assert_no_canonical_fetch()

    def assert_no_canonical_fetch(self):
        calls = [json.loads(row).get('argv', []) for row in self.trace.read_text().splitlines()]
        canonical_sources = {CANONICAL, CANONICAL.removesuffix('.git'), self.canonical_uri}
        self.assertFalse(any('fetch' in call and canonical_sources.intersection(call) for call in calls))

    def test_signed_snapshot_with_unrelated_history(self):
        self.sign_candidate()
        self.release_org()
        self.assert_snapshot_alignment()

    def test_post_signing_mutations_fail_closed(self):
        self.sign_candidate()
        runtime = self.organization / 'runtime.py'
        before = runtime.read_bytes()
        for mutation in ('modified', 'added', 'deleted', 'changed-manifest'):
            with self.subTest(mutation=mutation):
                if mutation == 'modified':
                    runtime.write_bytes(b'tampered')
                elif mutation == 'added':
                    (self.organization / 'extra.py').write_bytes(b'unlisted')
                elif mutation == 'deleted':
                    runtime.unlink()
                else:
                    manifest = self.organization / '.codex-plugin/plugin.json'
                    original = manifest.read_bytes()
                    manifest.write_bytes(original.replace(VERSION.encode(), b'1.8.0'))
                self.release_org()
                self.assert_canonical_object_absent()
                failure = self.checkout(expect=1)
                self.assertEqual(failure['status'], 'blocked')
                self.assertEqual(self.package_zip(expect=1)['status'], 'blocked')
                self.assertFalse(self.distribution.exists())
                with self.assertRaises(startup.ExceptionStatus):
                    self.align()
                self.host.discard()
                self.assert_canonical_object_absent()
                if mutation == 'changed-manifest':
                    manifest.write_bytes(original)
                runtime.write_bytes(before)
                (self.organization / 'extra.py').unlink(missing_ok=True)
        self.assert_no_canonical_fetch()

    def test_valid_snapshot_with_old_canonical_version_is_rejected(self):
        self.sign_candidate()
        self.release_org()
        package(self.canonical, '1.8.0')
        self.commit(self.canonical, 'New canonical release')
        self.git(self.canonical, 'tag', 'v1.8.0')
        self.assert_canonical_object_absent()
        self.assertEqual(self.checkout(expect=1)['reason'], 'upstream-version-mismatch')
        self.assertEqual(self.package_zip(expect=1)['error'], 'upstream-version-mismatch')
        self.assertFalse(self.distribution.exists())
        with self.assertRaisesRegex(startup.ExceptionStatus, 'upstream-version-mismatch'):
            self.align()
        self.assert_canonical_object_absent()
        self.assert_no_canonical_fetch()

    def test_public_release_archive(self):
        public_archive = os.environ.get('FIGMA_FLOW_TEST_PUBLIC_RELEASE_ZIP')
        if not public_archive:
            self.skipTest('Set FIGMA_FLOW_TEST_PUBLIC_RELEASE_ZIP to the downloaded v1.7.0 ZIP.')
        self.zip = Path(public_archive)
        receipt = self.zip.with_name(self.zip.name + '.sha256').read_text().split()
        self.assertEqual(hashlib.sha256(self.zip.read_bytes()).hexdigest(), receipt[0])
        with ZipFile(self.zip) as archive:
            self.canonical_commit = archive.comment.decode()
            self.assertRegex(self.canonical_commit, r'^[0-9a-f]{40}$')
            for installed in self.organization.iterdir():
                if installed.name == '.git':
                    continue
                if installed.is_dir():
                    shutil.rmtree(installed)
                else:
                    installed.unlink()
            for info in archive.infolist():
                name = info.filename.removeprefix('figma-flow-plugin/')
                if not name or info.is_dir():
                    continue
                target = self.organization / name
                self.assertTrue(target.resolve().is_relative_to(self.organization))
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(archive.read(info))
                target.chmod(stat.S_IMODE(info.external_attr >> 16) or 0o644)
        # Serve the real canonical tag, but import it only into the canonical fixture.
        tag = 'refs/tags/v' + VERSION
        self.git(self.canonical, 'fetch', '--depth=1', TOOLS.parent.as_uri(), '+' + tag + ':' + tag)
        self.assertEqual(self.git(self.canonical, 'rev-parse', tag + '^{commit}'), self.canonical_commit)
        descriptor = json.loads((self.organization / '.agents/plugins/marketplace.json').read_text())
        self.inventory['marketplace'] = descriptor['name']
        (self.organization / 'organization-note.txt').write_text('Organization customization\n')
        self.sign_candidate()
        self.release_org()
        self.assert_snapshot_alignment()
