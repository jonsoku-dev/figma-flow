#!/usr/bin/env python3
"""Verify a Figma Flow fork release against the canonical stable tag."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import tempfile


CANONICAL_SLUG = 'jonsoku-dev/figma-flow'
CANONICAL_AUTHORITY = 'https://github.com/' + CANONICAL_SLUG + '.git'
TAG = re.compile(r'([a-f0-9]{40}|[a-f0-9]{64})\s+refs/tags/(v?(\d+)\.(\d+)\.(\d+))(\^\{\})?')


class PolicyError(ValueError):
    pass


def latest_stable(refs):
    objects = {}
    commits = {}
    versions = {}
    for line in refs.splitlines():
        match = TAG.fullmatch(line)
        if match:
            name = match[2]
            target = commits if match[6] else objects
            if target.setdefault(name, match[1]) != match[1]:
                raise PolicyError('ambiguous-release-tags')
            versions[name] = tuple(int(match[i]) for i in (3, 4, 5))
    if not objects:
        raise PolicyError('no-stable-release')
    version = max(versions[tag] for tag in objects)
    names = sorted(tag for tag in objects if versions[tag] == version)
    if len({commits.get(tag, objects[tag]) for tag in names}) != 1:
        raise PolicyError('ambiguous-release-tags')
    tag = names[-1]
    return {'version':'.'.join(map(str, version)), 'tag':tag, 'sha':commits.get(tag, objects[tag]),
            'tag_object':objects[tag]}


def git(repo, *args, reason):
    try:
        result = subprocess.run(['git','--no-replace-objects','-C',str(repo),*args],
                                stdin=subprocess.DEVNULL, capture_output=True, timeout=120, check=True)
        return result.stdout.decode().strip()
    except (OSError, subprocess.SubprocessError, UnicodeError):
        raise PolicyError(reason) from None


def manifest_version(repo, commit, package_path):
    path = Path(package_path)
    if path.is_absolute() or '..' in path.parts:
        raise PolicyError('invalid-package-path')
    manifests = []
    for filename in ('plugin.json','.codex-plugin/plugin.json'):
        data = git(repo,'show',commit+':'+(path/filename).as_posix(),reason='release-manifest-unverified')
        try:
            item = json.loads(data)
            name, version = item['name'], item['version']
        except (TypeError, KeyError, ValueError):
            raise PolicyError('release-manifest-unverified') from None
        if not isinstance(name,str) or not name or not isinstance(version,str) or not re.fullmatch(r'\d+\.\d+\.\d+', version):
            raise PolicyError('release-manifest-unverified')
        manifests.append((name,version))
    if manifests[0] != manifests[1]:
        raise PolicyError('release-manifest-mismatch')
    return manifests[0][1]


def upstream_release(repo, version):
    refs = git(repo,'ls-remote','--tags',CANONICAL_AUTHORITY,reason='canonical-release-unavailable')
    release = latest_stable(refs)
    if release['version'] != version:
        raise PolicyError('upstream-version-mismatch')
    git(repo,'fetch','--no-tags','--depth=1',CANONICAL_AUTHORITY,'refs/tags/'+release['tag'],
        reason='canonical-release-unavailable')
    check_fetch(repo, release)
    if manifest_version(repo,release['sha'],'.') != version:
        raise PolicyError('upstream-manifest-mismatch')
    return release


def check_fetch(repo, release):
    objects = git(repo,'rev-parse','FETCH_HEAD','FETCH_HEAD^{commit}',reason='release-changed-during-check')
    if objects.splitlines() != [release['tag_object'],release['sha']]:
        raise PolicyError('release-changed-during-check')


def proof(repo, release, candidate_commit):
    if release['sha'] != candidate_commit:
        git(repo,'merge-base','--is-ancestor',release['sha'],candidate_commit,reason='upstream-ancestry-unverified')
    return {'status':'aligned','authority':CANONICAL_AUTHORITY,'version':release['version'],
            'tag':release['tag'],'commit':release['sha'],'candidate_commit':candidate_commit}


def verify_tagged(repo, candidate):
    check_fetch(repo,candidate)
    upstream = upstream_release(repo,candidate['version'])
    if upstream['sha'] == candidate['sha']:
        return proof(repo,upstream,candidate['sha'])
    # Most customized tags need only their recent parents. Deeper forks need complete ancestry.
    for depth in ('--deepen=32', '--unshallow'):
        git(repo,'fetch','--no-tags',depth,'--filter=tree:0',candidate['authority'],
            'refs/tags/'+candidate['tag'],reason='upstream-ancestry-unverified')
        check_fetch(repo,candidate)
        try:
            return proof(repo,upstream,candidate['sha'])
        except PolicyError:
            if depth == '--unshallow' or git(repo,'rev-parse','--is-shallow-repository',
                                             reason='upstream-ancestry-unverified') != 'true':
                raise


def verify_checkout(checkout, ref='HEAD', package_path='.'):
    checkout = Path(checkout).resolve()
    commit = git(checkout,'rev-parse','--verify','--end-of-options',ref+'^{commit}',reason='candidate-ref-unverified')
    version = manifest_version(checkout,commit,package_path)
    name = git(checkout,'rev-parse','--symbolic-full-name','--verify','--end-of-options',ref,
               reason='candidate-ref-unverified')
    if name.startswith('refs/tags/') and name.removeprefix('refs/tags/').removeprefix('v') != version:
        raise PolicyError('fork-tag-version-mismatch')
    with tempfile.TemporaryDirectory(prefix='figma-flow-lineage-') as tmp:
        git(tmp,'init','--bare','.',reason='lineage-check-unavailable')
        upstream = upstream_release(tmp,version)
        if commit != upstream['sha']:
            git(tmp,'fetch','--no-tags',checkout.as_uri(),commit,reason='candidate-history-unavailable')
        return proof(tmp,upstream,commit)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--checkout', default='.')
    parser.add_argument('--package-path', default='.')
    parser.add_argument('--ref', default='HEAD')
    args = parser.parse_args(argv)
    try:
        result = verify_checkout(args.checkout,args.ref,args.package_path)
    except (OSError, ValueError) as error:
        print(json.dumps({'status':'blocked','reason':str(error) if isinstance(error,PolicyError) else 'lineage-check-unavailable'}))
        return 1
    print(json.dumps(result))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
