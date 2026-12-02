"""Replay bounded recovery safety, its negative control and the optional pure proof."""
import argparse
import hashlib
from pathlib import Path
import shutil
import subprocess
import tempfile

TLC_SHA256 = '936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88'
MODEL = 'ReverseSyncRecovery.tla'


def run(command, directory):
    result = subprocess.run(command, cwd=directory, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, text=True, check=False)
    print(result.stdout, end='', flush=True)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--jar', type=Path, required=True, help='Official TLA+ Tools v1.7.4 JAR')
    parser.add_argument('--java', default='java')
    parser.add_argument('--lean', help='Path to Lean 4.36.0 for the pure digest proof')
    args = parser.parse_args()
    if hashlib.sha256(args.jar.read_bytes()).hexdigest() != TLC_SHA256:
        parser.error('TLC JAR hash does not match TLA+ Tools v1.7.4')
    source = Path(__file__).resolve().parent
    tlc = [args.java, '-XX:+UseParallelGC', '-cp', str(args.jar.resolve()),
           'tlc2.TLC', '-workers', '1', '-deadlock']
    with tempfile.TemporaryDirectory(prefix='figma-flow-recovery-') as directory:
        scratch = Path(directory)
        shutil.copyfile(source / MODEL, scratch / MODEL)
        for config, exit_code, outcome in (
            ('legacy-recovery.cfg', 12, 'Invariant NoStaleRecoveryStart is violated.'),
            ('unguarded-swap.cfg', 12, 'Invariant NoRecoveryOverwrite is violated.'),
            ('recovery.cfg', 0, 'Model checking completed. No error has been found.'),
        ):
            shutil.copyfile(source / config, scratch / config)
            result = run([*tlc, '-config', config, MODEL], scratch)
            if result.returncode != exit_code or outcome not in result.stdout:
                raise SystemExit(f'{config} did not produce the expected TLC result')
        if args.lean:
            version = run([args.lean, '--version'], scratch)
            if version.returncode or 'version 4.36.0' not in version.stdout:
                raise SystemExit('The digest proof uses Lean 4.36.0')
            proof = scratch / 'RecoveryRule.lean'
            shutil.copyfile(source / proof.name, proof)
            result = run([args.lean, '-DwarningAsError=true', proof.name], scratch)
            theorems = ('staleGraphPreserved', 'unknownWebPreserved', 'recoveryIsIdempotent')
            if result.returncode or any(
                f"'{theorem}' does not depend on any axioms" not in result.stdout for theorem in theorems
            ):
                raise SystemExit('The digest proof did not establish all three theorems without axioms')


if __name__ == '__main__':
    main()
