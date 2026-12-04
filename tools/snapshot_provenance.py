"""Create and check signed release ZIP and organization snapshot inventories."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import tempfile
import zipfile

META = ".figma-flow-provenance"
CANON = {"canonical.json", "canonical.json.sig"}
EVIDENCE = CANON | {"organization.json", "organization.json.sig"}
PLUGIN_MANIFESTS = ("plugin.json", ".codex-plugin/plugin.json")


def encoded(value):
    return json.dumps(value, ensure_ascii=True, sort_keys=True, separators=(",", ":")).encode()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def file_digest(stream):
    h = hashlib.sha256()
    for block in iter(lambda: stream.read(1024 * 1024), b""):
        h.update(block)
    return h.hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def valid_path(name):
    parts = name.split("/")
    require(all(p not in ("", ".", "..") and p.casefold() != ".git" for p in parts)
            and parts[0].casefold() != META and not re.search(r"[\\:\x00-\x1f\x7f]", name),
            "Invalid package path")


def record(mode, checksum):
    require(not mode & 0o7000, "Special permission bits are not valid on package files")
    return {"mode": "100755" if mode & 0o111 else "100644", "sha256": checksum}


def header(version, commit):
    require(re.fullmatch(r"(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}", version)
            and re.fullmatch(r"[0-9a-f]{40}", commit), "Invalid stable version or commit")
    return {"version": version, "canonicalCommit": commit}


def check_plugin_manifests(payloads, version, expected_name=None):
    for data in payloads:
        manifest = json.loads(data)
        require(isinstance(manifest, dict) and manifest.get("version") == version, "Plugin version mismatch")
        name = manifest.get("name")
        require(isinstance(name, str) and re.fullmatch(r"[a-z0-9][a-z0-9-]{0,127}", name)
                and (expected_name is None or name == expected_name), "Plugin name mismatch")
        expected_name = name


def archive_manifest(archive, version, commit):
    fields = header(version, commit)
    files = {}
    with Path(archive).open("rb") as stream:
        archive_hash = file_digest(stream)
        with zipfile.ZipFile(stream) as z:
            require(z.comment == commit.encode("ascii"), "Release ZIP commit differs from canonical tag")
            names = set()
            prefix = "figma-flow-plugin/"
            for info in z.infolist():
                name = info.orig_filename
                require(name.startswith(prefix) and name not in names, "Invalid or duplicate ZIP entry")
                names.add(name)
                rel = name[len(prefix):].removesuffix("/")
                mode = info.external_attr >> 16
                if rel or name != prefix:
                    valid_path(rel)
                if info.is_dir():
                    require(stat.S_IFMT(mode) in (0, stat.S_IFDIR), "Invalid ZIP directory")
                    continue
                require(stat.S_IFMT(mode) in (0, stat.S_IFREG), "Invalid ZIP file type")
                with z.open(info) as data:
                    files[rel] = record(mode or 0o644, file_digest(data))
            require(all(name in files for name in PLUGIN_MANIFESTS), "Missing release ZIP plugin manifest")
            check_plugin_manifests((z.read(prefix + name) for name in PLUGIN_MANIFESTS), version, "figma-flow")
    return {**fields, "schema": 1, "archiveSha256": archive_hash, "files": files}


def tree_inventory(root, source_receipt=None, *, git_metadata=False):
    receipt = root / ".figma-flow-source.json"
    if source_receipt is not None:
        mode = receipt.lstat().st_mode
        require(stat.S_ISREG(mode) and not mode & 0o7111 and receipt.read_bytes() == source_receipt,
                "Unexpected host source receipt")
    files = {}

    def visit(folder):
        for entry in folder.iterdir():
            name = entry.relative_to(root).as_posix()
            if name == META or (entry == receipt and source_receipt is not None):
                continue
            if name == ".git" and git_metadata:
                mode = entry.lstat().st_mode
                if isinstance(git_metadata, bytes):
                    require(stat.S_ISREG(mode) and not mode & 0o7111 and entry.read_bytes() == git_metadata,
                            "Invalid registered Git worktree pointer")
                else:
                    require(git_metadata is True and stat.S_ISDIR(mode), "Invalid host Git metadata directory")
                continue
            valid_path(name)
            mode = entry.lstat().st_mode
            if stat.S_ISDIR(mode):
                visit(entry)
            else:
                require(stat.S_ISREG(mode), "Unexpected package file type")
                with entry.open("rb") as data:
                    files[name] = record(mode, file_digest(data))

    visit(root)
    return files


def exact_dir(path, names):
    require(not path.is_symlink() and path.is_dir() and {p.name for p in path.iterdir()} == names,
            "Unexpected or missing provenance evidence")
    for name in names:
        mode = (path / name).lstat().st_mode
        require(stat.S_ISREG(mode) and not mode & 0o7111, "Invalid provenance file type or permissions")


def signers(root):
    path = Path(os.environ.get("FIGMA_FLOW_SNAPSHOT_SIGNERS", ""))
    require(path.is_absolute() and path.is_file() and not path.resolve().is_relative_to(root.resolve()),
            "An external absolute FIGMA_FLOW_SNAPSHOT_SIGNERS file is required")
    return str(path.resolve())


def principal(organization):
    return "org-" + digest(organization.encode())


def ssh(role, options, payload):
    result = subprocess.run(["ssh-keygen", "-Y", *options, "-n", "figma-flow-" + role + "-v1"],
                            input=payload, capture_output=True)
    require(result.returncode == 0, role + " SSH signature operation failed")
    return result.stdout


def verified(folder, role, identity, trust):
    name = folder / (role + ".json")
    payload = name.read_bytes()
    ssh(role, ["verify", "-f", trust, "-I", identity, "-s", str(name) + ".sig"], payload)
    value = json.loads(payload)
    require(isinstance(value, dict) and value.get("schema") == 1, "Invalid provenance document")
    return value, digest(payload)


def org_statement(version, commit, organization, base_hash, files):
    require(bool(organization), "Missing registered organization identity")
    return {**header(version, commit), "schema": 1, "organization": organization,
            "canonicalManifestSha256": base_hash, "candidateTreeSha256": digest(encoded(files))}


def verify_candidate(root, version, canonical_commit, organization, *, source_receipt=None, git_metadata=False):
    root = Path(root)
    try:
        evidence = root / META
        exact_dir(evidence, EVIDENCE)
        trust = signers(root)
        base, base_hash = verified(evidence, "canonical", "canonical", trust)
        require(base.keys() == {"version", "schema", "canonicalCommit", "archiveSha256", "files"}
                and all(base.get(k) == v for k, v in header(version, canonical_commit).items())
                and isinstance(base["files"], dict) and all(p in base["files"] for p in PLUGIN_MANIFESTS)
                and re.fullmatch("[0-9a-f]{64}", base["archiveSha256"]), "Canonical release mismatch")
        for name, item in base["files"].items():
            valid_path(name)
            require(isinstance(item, dict) and item.keys() == {"mode", "sha256"}
                    and item["mode"] in ("100644", "100755") and re.fullmatch("[0-9a-f]{64}", item["sha256"]),
                    "Invalid canonical inventory entry")
        statement, _ = verified(evidence, "organization", principal(organization), trust)
        files = tree_inventory(root, source_receipt, git_metadata=git_metadata)
        expected = org_statement(version, canonical_commit, organization, base_hash, files)
        require(statement == expected, "Organization snapshot mismatch")
        check_plugin_manifests(((root / name).read_bytes() for name in PLUGIN_MANIFESTS), version)
        return {**expected, "provenanceMode": "signed-snapshot"}
    except (OSError, UnicodeError, RecursionError, KeyError, TypeError) as exc:
        raise ValueError("Invalid snapshot evidence") from exc


def write_signed(folder, role, value, key):
    data = encoded(value)
    sig = ssh(role, ["sign", "-f", str(key)], data)
    for suffix, content in ((".json", data), (".json.sig", sig)):
        with (folder / (role + suffix)).open("xb") as dest:
            dest.write(content)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest="role", required=True)
    canonical = subs.add_parser("canonical")
    canonical.add_argument("--out", type=Path, required=True)
    org = subs.add_parser("organization")
    plan = subs.add_parser("plan")
    for sub in (org, plan):
        sub.add_argument("--canonical", type=Path, required=True)
        sub.add_argument("--root", type=Path, required=True)
    org.add_argument("--approved-tree-sha256", required=True)
    org.add_argument("--organization", required=True)
    for sub in (canonical, org, plan):
        sub.add_argument("--zip", type=Path, required=True)
        sub.add_argument("--version", required=True)
        sub.add_argument("--canonical-commit", required=True)
    for sub in (canonical, org):
        sub.add_argument("--key", type=Path, required=True)
    args = parser.parse_args()
    try:
        manifest = archive_manifest(args.zip, args.version, args.canonical_commit)
        if args.role == "canonical":
            args.out.mkdir(exist_ok=True)
            write_signed(args.out, "canonical", manifest, args.key)
            return
        root = args.root.resolve()
        trust = signers(root)
        exact_dir(args.canonical, CANON)
        base, base_hash = verified(args.canonical, "canonical", "canonical", trust)
        require(base == manifest, "Signed release does not match input ZIP")
        require(not os.path.lexists(root / META), "Evidence directory already exists")
        files = tree_inventory(root)
        check_plugin_manifests(((root / name).read_bytes() for name in PLUGIN_MANIFESTS), args.version)
        tree_hash = digest(encoded(files))
        if args.role == "plan":
            initial = manifest["files"]
            print(json.dumps({**header(args.version, args.canonical_commit), "candidateTreeSha256": tree_hash,
                              "canonicalManifestSha256": base_hash, "added": sorted(files.keys() - initial.keys()),
                              "deleted": sorted(initial.keys() - files.keys()),
                              "changed": sorted(name for name in files.keys() & initial if files[name] != initial[name])}))
            return
        require(not args.key.resolve().is_relative_to(root), "Signing key must be outside the package")
        require(args.approved_tree_sha256 == tree_hash, "Approved tree digest does not match final tree")
        statement = org_statement(args.version, args.canonical_commit, args.organization, base_hash, files)
        with tempfile.TemporaryDirectory(dir=root.parent) as tmp:
            stage = Path(tmp) / META
            stage.mkdir()
            for name in CANON:
                (stage / name).write_bytes((args.canonical / name).read_bytes())
            require(verified(stage, "canonical", "canonical", trust) == (base, base_hash), "Canonical evidence changed")
            write_signed(stage, "organization", statement, args.key)
            verified(stage, "organization", principal(args.organization), trust)
            stage.rename(root / META)
    except (ValueError, OSError, KeyError, TypeError, AttributeError, zipfile.BadZipFile) as exc:
        parser.exit(1, str(exc) + "\n")


if __name__ == "__main__":
    main()
