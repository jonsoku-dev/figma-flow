import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

from tools import snapshot_provenance as provenance


class SignedSnapshot(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.work = Path(tmp.name)
        self.root = self.work / "final"
        self.root.mkdir()
        self.archive = self.work / "original.zip"
        self.canonical = self.work / "canonical"
        self.version = "1.7.0"
        self.commit = "a" * 40
        self.org = "git.example.invalid/team/package"
        (self.root / ".codex-plugin").mkdir()
        for name in provenance.PLUGIN_MANIFESTS:
            (self.root / name).write_text('{"name":"figma-flow","version":"1.7.0"}')
        (self.root / "tool").write_text("original")
        with zipfile.ZipFile(self.archive, "w") as archive:
            archive.comment = self.commit.encode()
            for path in self.root.rglob("*"):
                archive.write(path, "figma-flow-plugin/" + path.relative_to(self.root).as_posix())
        trust = self.work / "allowed_signers"
        for role, identity in (("canonical", "canonical"), ("organization", provenance.principal(self.org))):
            key = self.work / (role + ".key")
            subprocess.run(["ssh-keygen", "-q", "-t", "ed25519", "-N", "", "-f", str(key)], check=True)
            with trust.open("a") as dest:
                dest.write(f'{identity} namespaces="figma-flow-{role}-v1" {key.with_suffix(".key.pub").read_text()}')
        env = patch.dict(os.environ, FIGMA_FLOW_SNAPSHOT_SIGNERS=str(trust))
        env.start()
        self.addCleanup(env.stop)
        self.command("canonical", "--out", self.canonical)

    def command(self, role, *args, key=None, ok=True):
        result = subprocess.run([sys.executable, "-B", provenance.__file__, role, "--zip", self.archive,
                                 "--version", self.version, "--canonical-commit", self.commit,
                                 "--key", key or self.work / (role + ".key"), *args], capture_output=True)
        self.assertEqual(result.returncode == 0, ok, result.stderr)

    def organization(self, **options):
        approved = provenance.digest(provenance.encoded(provenance.tree_inventory(self.root)))
        self.command("organization", "--approved-tree-sha256", approved, "--canonical", self.canonical, "--root", self.root,
                     "--organization", self.org, **options)

    def verify(self, version=None):
        return provenance.verify_candidate(self.root, version or self.version, self.commit, self.org)

    def test_final_files_modes_and_evidence_are_bound(self):
        (self.root / "tool").unlink()
        new = self.root / "corporate"
        new.write_text("approved")
        new.chmod(0o755)
        self.organization()
        self.assertEqual(self.verify()["provenanceMode"], "signed-snapshot")
        with self.assertRaises(ValueError):
            self.verify("2.0.0")
        for tamper in ("content", "mode", "addition", "deletion", "symlink", "metadata"):
            with self.subTest(tamper=tamper):
                if tamper == "content":
                    new.write_text("different")
                elif tamper == "mode":
                    new.chmod(0o644)
                elif tamper == "addition":
                    (self.root / "unapproved").touch()
                elif tamper == "deletion":
                    new.unlink()
                elif tamper == "symlink":
                    (self.root / "unapproved").symlink_to(new)
                else:
                    (self.root / provenance.META / "extra").touch()
                with self.assertRaises(ValueError):
                    self.verify()
                (self.root / "unapproved").unlink(missing_ok=True)
                new.write_text("approved")
                new.chmod(0o755)

    def test_rejects_wrong_organization_key_and_repacked_archive(self):
        self.organization(key=self.work / "canonical.key", ok=False)
        with self.archive.open("ab") as stream:
            stream.write(b"extra input bytes")
        self.organization(ok=False)
        self.assertFalse((self.root / provenance.META).exists())

    def test_rejects_replaced_signature_and_candidate_supplied_trust(self):
        self.organization()
        evidence = self.root / provenance.META
        (evidence / "canonical.json.sig").write_bytes((evidence / "organization.json.sig").read_bytes())
        with self.assertRaises(ValueError):
            self.verify()
        trust = self.root / "trust"
        trust.write_bytes((self.work / "allowed_signers").read_bytes())
        with patch.dict(os.environ, FIGMA_FLOW_SNAPSHOT_SIGNERS=str(trust)), self.assertRaises(ValueError):
            self.verify()

    def test_signer_checks_reviewed_tree_and_receipt(self):
        plan_args = ["--canonical", self.canonical, "--root", self.root, "--version", self.version,
                     "--canonical-commit", self.commit, "--zip", self.archive]
        result = subprocess.check_output([sys.executable, "-B", provenance.__file__, "plan", *plan_args])
        plan = json.loads(result)
        self.assertEqual(plan["added"], [])
        (self.root / "tool").write_text("unreviewed edit")
        self.command("organization", "--approved-tree-sha256", plan["candidateTreeSha256"],
                     "--canonical", self.canonical, "--root", self.root, "--organization", self.org, ok=False)
        self.organization()
        receipt = self.root / ".figma-flow-source.json"
        receipt.write_bytes(b"source")
        def verify_receipt():
            return provenance.verify_candidate(self.root, self.version, self.commit, self.org, source_receipt=b"source")
        self.assertEqual(verify_receipt()["provenanceMode"], "signed-snapshot")
        receipt.chmod(0o755)
        with self.assertRaises(ValueError):
            verify_receipt()
        receipt.chmod(0o644)
        receipt.write_bytes(b"malformed")
        with self.assertRaises(ValueError):
            verify_receipt()

    def test_zip_commit_and_secondary_manifest_identity(self):
        with zipfile.ZipFile(self.archive, "a") as archive:
            archive.comment = b"b" * 40
        self.command("canonical", "--out", self.work / "wrong-commit", ok=False)
        with zipfile.ZipFile(self.archive, "a") as archive:
            archive.comment = self.commit.encode()
        (self.root / ".codex-plugin/plugin.json").write_text('{"name":"other","version":"1.7.0"}')
        self.organization(ok=False)

    def test_portable_permissions_preserve_git_executable_flag(self):
        self.organization()
        tool = self.root / "tool"
        for mode in (0o600, 0o644, 0o664):
            tool.chmod(mode)
            self.verify()
        tool.chmod(0o755)
        with self.assertRaises(ValueError):
            self.verify()

    def test_checked_host_git_directory_only(self):
        self.organization()
        metadata = self.root / ".git"
        metadata.mkdir()
        with self.assertRaises(ValueError):
            self.verify()
        args = (self.root, self.version, self.commit, self.org)
        provenance.verify_candidate(*args, git_metadata=True)
        metadata.rmdir()
        metadata.symlink_to(self.work)
        with self.assertRaises(ValueError):
            provenance.verify_candidate(*args, git_metadata=True)

    def test_organization_can_approve_consistent_rename(self):
        for name in provenance.PLUGIN_MANIFESTS:
            (self.root / name).write_text('{"name":"team-flow","version":"1.7.0"}')
        self.organization()
        self.assertEqual(self.verify()["provenanceMode"], "signed-snapshot")
