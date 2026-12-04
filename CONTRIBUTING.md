# 개발과 릴리스

## Figma 작업을 변경할 때

Figma Desktop의 진입점은 비공개 작업공간의 고정 `manifest.json`입니다. Codex 플러그인 소스에는 생성기와 패널 템플릿을 두고, 프로젝트 데이터·채팅 연결 키·실행 결과는 작업공간에 둡니다.

| 변경 대상 | 소유 코드 | 검증할 경계 |
|---|---|---|
| 작업 준비와 갱신 | [figma_workspace.py](tools/figma_workspace.py) | 허용된 생성기와 원본 선택·파일 핀, 변경 전 리비전, 중단 후 같은 매니페스트로 복구 |
| 목록과 작업 전환 | [workspace_host.js](figma-bridge/workspace_host.js) | 지정 파일에서만 열기, 실행 중 이동 차단, 이전 패널의 응답 격리 |
| 실제 디자인 작업 | `figma_bridge.py`, `figma_draft.py`, `graph_sync.py`와 [네이티브 실행기](figma-bridge/) | 작업의 실제 Figma 읽기 결과, 적용 범위, 저장 JSON 계약 |
| 테마와 패널 | [React 공통 컴포넌트](panel-ui/src/components.jsx), [CSS 계층](panel-ui/src/styles/index.css), [오프라인 렌더러](tools/plugin_panel.py) | 실제 생성 HTML의 밝은·어두운 테마, 좁은 폭, 키보드, 진행·실패·복구 상태 |
| 채팅 전달 | [workspace_chat.js](figma-bridge/workspace_chat.js), [로컬 연결](tools/workspace_chat.py) | 현재 작업의 채팅·리비전에만 전달, 미리보기와 본문 일치, 중복 전송 방지 |

작업 종류를 추가하려면 원래 생성기의 입력 검증을 먼저 통과시키고 작업 목록에서 같은 등록으로 열어 봅니다. Figma 호스트 객체의 불변 속성, 플러그인 ID별 데이터 소유권, 실제 글꼴·바인딩 동작은 브라우저나 가짜 호스트와 다를 수 있습니다. 패널 표시와 실제 네이티브 작업을 각각 확인하고, 예시 JSON과 운영 증거를 구별해 기록합니다. [사용자 절차](docs/guide.md)

React 패널을 수정할 때는 [프런트엔드 빌드와 상태 소유권](panel-ui/README.md)을 따릅니다. 전체 통합 UI는 공통 React 셸과 Lucide React 아이콘을 사용합니다.

## 변경 검증

변경된 파일의 소유 영역과 검사 후보는 [개발 변경 분석](docs/development-changes.md)에서 확인합니다. Biome·Oxlint·Knip 실행 결과는 패널 범위에 표시됩니다.

Node는 `.nvmrc`에 고정된 LTS를 사용합니다. 회사 npm 레지스트리는 사용자가 제공한 실제 URL·적용 범위를 확인해 프로젝트 `.npmrc`에 설정합니다. 인증값은 저장소에 넣지 않습니다. npm·pnpm·Yarn·Bun lockfile은 GitHub에 올리지 않으며, `.gitignore`와 실제 추적 파일을 모두 확인합니다. 루트에는 `package.json`이 없으므로 `npm install`/`npm ci` 대신 아래 기존 검사 명령을 사용합니다. [환경 설정과 추적 해제 절차](docs/guide.md#environment)

저장소 밖의 가상환경에 `requirements-optional.txt`를 설치합니다. Python 3.13, Node.js 26, Codex CLI 0.165.0을 사용한 검사 명령입니다. 코드 실행 격리 테스트는 실제 `codex sandbox` 실행 파일을 필요로 합니다. 공개 CI는 macOS에서 공식 Codex 네이티브 바이너리의 SHA-256을 확인하고 읽기 전용 OS 샌드박스를 실행합니다. Ubuntu hosted runner에서는 bubblewrap의 루프백 설정이 거부됐습니다.

```sh
python -B tools/test_env.py python -B -m unittest discover -s tests
python -B tools/test_env.py node --test tests/*.cjs
python -B tools/test_env.py python -B -m unittest discover -s examples/native-direction-review -p test_demo.py
```

표준 테스트 실행기 `tools/test_env.py`는 명령마다 권한 0700인 임시 XDG 설정 경로를 만들고 자식 프로세스에 전달합니다. 정상 종료와 실패 뒤에 임시 경로를 정리합니다. 로컬 재현과 별도 프로브도 같은 실행기를 사용하세요. 영구 등록을 시험할 때는 그 안에서 만든 합성 workspace와 레지스트리를 사용합니다. `maintenance.py verify`, `major_release.py`의 고정 증인 및 `graph_governance.py verify`의 명명된 Node 계약 검사와 `test-other-suites`는 직접 실행해도 자신의 테스트 자식에 매번 별도 임시 설정 경로를 제공합니다.

검사 명령을 파이프로 연결하면 마지막 명령의 종료 코드만 보일 수 있습니다. 명령별 종료 코드와 skip 사유를 확인하세요. 깨끗한 클론에는 외부 캠페인의 회귀 레이아웃과 운영자가 제공하는 네이티브 읽기 자료가 없습니다. `FIGMA_DRAFT_LIVE_MANIFEST`와 `FIGMA_DRAFT_LIVE_READBACK`에 제공 권한이 있는 실제 시안 자료를 지정해 선택적 검사를 실행할 수 있습니다. 증거·실행 출력은 저장소 바깥에 둡니다.

로컬 참고 ZIP·압축 해제 폴더·임시 증거·비공개 인용 목록은 저장소나 공유 배포에 넣지 마세요. [배포 가드](tools/reference_distribution_guard.py)는 `--reference-zip`과 `--reference-literals` 없이 실행하면 금지 경로와 임시 증거만 확인(`paths-only`, `status: paths_only_clear`)하며, 커밋·배포 전에는 오프라인에서 로컬 참고 ZIP(`--reference-zip`)과 비공개 1줄 인용 목록(`--reference-literals`)을 지정해 원본·이름 변경·CRLF/LF 변환·문서/테스트 내 고유 인용을 대조하세요. 원문이나 개인 경로는 출력하지 않고 경로·SHA-256·규칙 ID·건수만 보고합니다.

```sh
python -B tools/reference_distribution_guard.py --ref HEAD --format text
python -B tools/reference_distribution_guard.py --worktree --reference-zip /path/to/reference.zip --reference-literals /path/to/literals.json --format text
```

## 검증 근거

[유지보수 검증 절차](docs/maintenance-verification.md)의 프로필에서 변경을 직접 실행하고 기록을 남깁니다. PR 설명은 실행 결과와 근거 링크부터 작성합니다. 릴리스 워크플로는 그래프 변이 검사를 자동으로 실행합니다.

패널과 그 계약의 변경은 [패널 Graph 집계 검사](docs/maintenance-verification.md#figma-패널-graph-검증)로 기준 커밋과 대조합니다. 검사·예외·생성 설정을 수정하는 PR은 코드 소유자가 검토할 변경과 실패를 재현한 구체적인 사례를 표시합니다.

검증기의 임시 로그·캡처·아카이브·백업을 판정 직후 정리하고 Git에는 재실행에 필요한 짧은 근거를 남깁니다. 사용자가 요청한 릴리스 ZIP 등 최종 산출물은 산출물 계약으로 관리합니다. [검증 산출물 정리](docs/maintenance-verification.md#검증-산출물-정리)

<a id="organization-release-lineage"></a>

## 조직 배포를 정본 안정 릴리스에 맞추기

정본 `https://github.com/jonsoku-dev/figma-flow.git`의 최신 공개 안정 릴리스가 기준 버전입니다. 사내 마켓플레이스는 설치와 갱신 출처입니다. 두 역할과 예외는 [제품 헌법](CONSTITUTION.md#canonical-release-lineage)에 따릅니다.

Git 이력을 보존한 포크에는 다음 절차를 사용합니다. 독립된 조직 저장소로 파일을 가져온 경우에는 [키 없는 스냅샷 절차](#keyless-snapshot-distribution)를 사용합니다.

1. 정본의 최신 공개 안정 릴리스에서 정확한 태그와 정본 태그 커밋을 확인합니다. 관리자용 전용 클론에서 조직 작업 브랜치에 그 커밋을 통합합니다. 조직의 추가 변경을 보존하되, 히스토리 없는 ZIP 복제, squash, cherry-pick만으로는 정본 커밋을 포함했다는 증거가 생기지 않습니다.
2. `CANONICAL_COMMIT`을 정본 태그에서 해석한 커밋 SHA로 지정합니다. 릴리스 후보에서는 `git merge-base --is-ancestor "$CANONICAL_COMMIT" HEAD`가 종료 코드 0이어야 합니다. 태그를 마련한 뒤에는 `git merge-base --is-ancestor "$CANONICAL_COMMIT" "$ORG_TAG^{commit}"`으로 실제 배포할 커밋을 대조합니다. 두 plugin manifest와 배포 패키지 버전은 정본의 안정 버전과 일치해야 합니다.
3. 전체 이력을 받는 조직 CI에서 `python3 -B tools/fork_release_policy.py --checkout . --ref HEAD`를 실행합니다. 제품이 저장소 하위에 있으면 `--package-path RELATIVE_DIR`을 추가합니다. `status: aligned`와 종료 코드 0을 확인한 뒤 같은 커밋에 조직 태그를 연결하고, 그 태그에서 매니페스트, 실행 코드, 동봉 문서 및 ZIP을 다시 빌드합니다. 기존 릴리스 검사도 실행합니다. 정본이 그 사이 새 안정판을 공개했으면 최신 태그부터 다시 확인합니다. 조직 배포는 검증된 태그와 바이트를 등록된 조직 마켓플레이스로 제공해야 합니다.
4. 조직 소스에서 설치한 실제 `installedPath`로 시작 검사를 실행합니다. Figma의 연결 및 실행 조회가 허용된 시험 작업공간에서 `python3 -B "$PLUGIN_ROOT/tools/plugin_startup.py" require --figma-access allowed --workspace "$WORKSPACE"` 통과를 확인합니다. 실제 디자인 읽기와 기존 작업공간 교체 검증은 [이전 설치 정리와 실제 실행본 확인](docs/guide.md#install-replacement)에 따릅니다.
5. 구버전에서 이 검사를 실행할 수 없는 조직은 관리되는 초기 교체로 새 스킬과 실행 파일을 배포합니다. 기존 ID·작업공간·복구 사본을 보존하고 이전 복제본의 활성 상태를 정리합니다.

정본 저장소 자체의 미공개 버전 후보는 정본 태그가 아직 발행되지 않았으므로 후보 커밋과 버전을 고정해 격리된 검증 절차를 적용합니다. 발행 뒤에는 같은 일반 시작 계약을 적용합니다. 조직 배포에는 이 미공개 후보 예외를 적용하지 않습니다.

<a id="major-ssot"></a>

## 메이저 배포 전 그래프·하드코딩 검사

메이저 검사는 후보의 테스트를 다시 실행합니다. 프로젝트가 지정한 Node(`.nvmrc`), Chromium, Docker Compose CLI, PostgreSQL 서버 도구, 읽기 전용 OS 샌드박스를 지원하는 Codex CLI를 사용합니다. 격리된 Python 환경에 `requirements-optional.txt`, `library/figma-rest/requirements.txt`와 `apps/little-hands/requirements.lock`의 의존성을 설치합니다. API 검사용 TypeScript 버전은 `library/figma-api/package.json`의 고정값을 사용합니다. CI에서 실행하는 설치·환경 변수 설정은 [배포 워크플로](.github/workflows/reference-guard.yml)에 있습니다.


`plugin.json`에서 버전과 공통 메타데이터를 편집한 뒤 `python3 -B tools/plugin_manifest.py --write`로 Codex 매니페스트를 생성합니다. 마켓플레이스 이름과 독립 패키지의 버전은 각 소유자가 관리합니다.

패널 프로젝트 의존성은 위의 로컬 빌드 절차로 설치합니다. 검사는 별도 임시 폴더에서 후보 소스만으로 패널을 재생성해 ZIP의 산출물과 바이트 단위로 대조합니다. 아래 명령은 현재 커밋의 실제 ZIP 구성으로 다음 메이저 후보를 점검합니다. 제품 버전 변경이나 게시를 수행하지 않습니다. 종료 코드 1이면 `findings`의 파일·식별자와 `surfaces`의 파일 목록을 확인합니다.

```sh
python3 -B tools/major_release.py --ref HEAD --candidate 1.0.0 > major-readiness.json
```

[소유권 그래프](release/authority.json)는 Git 아카이브 파일을 가장 구체적인 경로로 한 번씩 분류합니다. `owned-by`는 영역의 출발점입니다. `review` 영역을 닫으려면 현 소스·소유 원본의 fingerprint에 묶인 `release/reviews/<영역 ID>.json`에 모든 파일의 구체적인 필드 소유자와 행동 검증을 연결합니다. 예를 들어 특정 색·역할을 바꿨을 때 실제 파생 결과가 함께 바뀌는지 검증합니다. 동일 색을 검색한 횟수로는 이 조건을 충족하지 못합니다.

GitHub 작업의 실행 순서는 `library/delivery/*.yml.in`에, 공통 액션 SHA·도구 버전 참조는 `library/delivery/graph.json`에 둡니다. `python3 -B tools/delivery_config.py --write`가 GitHub용 workflow를 생성하고 로컬 마켓플레이스 항목의 제품 이름·분류를 매니페스트와 맞춥니다. 인자 없이 실행하면 배포 파일을 수정하지 않고 차이를 검사합니다. 마켓플레이스 이름과 설치 정책은 기존 설정을 유지합니다.

검토 파일 스키마는 `figma-flow-major-review-v1`입니다. `surface`, `fingerprint`, `openFindings`, `bindings`를 기록합니다. 각 binding의 `files`는 해당 영역의 실제 파일, `authority`는 소유권 그래프가 가리키는 JSON 문서와 JSON Pointer 또는 규범 Markdown의 고유한 제목(`문서.md#/sections/제목`, 슬래시는 `~1`), `reason`은 소유 범위, `witnesses`는 검증 결과 JSON의 저장소 상대 `path`와 `sha256`입니다. 검증 결과에는 같은 `surfaceFingerprint`, `status: passed`, 각 binding의 필드(`authority`)·파일(`covers`)·구체적 단언(`assertion`)·관측값(`observed`)을 담은 `checks`가 필요합니다. 각 check에 저장소 안의 `test` 파일, `testSha256`과 `case`를 지정합니다. 검사기는 후보 소스에서 해당 unittest 메서드 또는 Node 테스트 이름을 재실행합니다. 검토자가 작성한 JSON만으로는 통과할 수 없습니다. 빈 보고서, 빠진 파일, 변경된 원본, 독립적으로 관리되는 중복 선언은 차단 사유입니다. 실제 제품 시나리오와 관측의 의미는 패치 검수에서 대조합니다. 고정된 프로토콜 키·외부 SDK 원문과 독립 테스트의 기대값은 역할을 별도로 기록합니다.

## 버전과 GitHub Release

1. 호환되는 수정·문서는 패치, 호환되는 기능 추가는 마이너 버전을 올립니다. 호환성을 깨는 변경은 릴리스 노트에 영향과 이행 방법을 명시합니다. 범용 매니페스트와 Codex 파생본, README 설치 태그, CHANGELOG 릴리스 번호를 함께 확인합니다.
2. 변경을 커밋하고 최종 트리에서 위 검사를 실행합니다. 처음 설치하는 경로는 깨끗한 클론에서 워크숍 예제를 만들어 Figma용 `manifest.json`까지 검증합니다. 원격의 대상 브랜치와 공개할 Git 사용자 이메일을 확인합니다.
3. 통과한 `main` 커밋에 `vX.Y.Z`로 주석 태그를 만듭니다. `CHANGELOG.md`의 해당 항목을 Release 본문에 쓰고 테스트 범위와 남은 제한을 덧붙입니다. 기존 공개 태그와 파일은 보존하고 변경본에는 새 버전을 부여합니다.
4. 릴리스 ZIP과 체크섬은 저장소 밖에서 만듭니다. 패키징 도구는 ZIP의 항목 시각을 UTC로 기록합니다. 같은 Git 커밋과 도구로 만든 ZIP은 빌드 시간대가 달라도 SHA-256이 같습니다. 다음은 태그가 `v0.18.2`인 예입니다.

```sh
TAG=v0.18.2
ASSET="figma-flow-plugin-${TAG#v}.zip"
python3 -B tools/major_release.py --if-major --ref "$TAG" --archive "../$ASSET"
(cd .. && shasum -a 256 "$ASSET" > "$ASSET.sha256")
python -B tools/reference_distribution_guard.py --ref "$TAG" --target-zip "../$ASSET" --reference-zip /path/to/reference.zip --reference-literals /path/to/literals.json
```

5. 대상 `main`과 태그만 푸시하고 GitHub Actions 결과를 확인합니다. GitHub Release에 ZIP과 체크섬을 첨부하고 다시 다운로드해 `shasum -a 256 -c 파일명.zip.sha256`으로 확인합니다. Linux에서는 `sha256sum -c`도 사용할 수 있습니다. 받은 ZIP을 풀면 코드와 매니페스트가 `figma-flow-plugin/` 아래에 있습니다.

## 이슈·PR

실패한 단계, 사용한 버전, 실행 명령, 종료 코드, 기대값과 관찰값을 함께 적어 주세요. Figma 화면은 등록, 가져오기, 읽기, 검증 중 어느 단계인지 표시해 주세요. 계정 정보, 실제 파일 키, 초대 링크, 원본 대화·선택 기록을 공개 이슈에 첨부하지 마세요.

조직 관리자는 원본의 검증 커밋에 고정한 재사용 워크플로 `jonsoku-dev/figma-flow/.github/workflows/fork-release-lineage.yml@<검토한 원본 커밋 SHA>`를 조직의 필수 검사로 등록합니다. 검사는 읽기 전용 권한으로 후보의 전체 Git 이력을 가져오고 원본 저장소에서 읽은 검사기를 실행합니다. 포크가 관리하는 워크플로만으로는 포크 관리자의 검사 삭제를 막을 수 없습니다. 조직의 릴리스 브랜치와 태그에는 직접 이동·삭제와 검사 우회를 제한하는 보호 규칙을 함께 적용합니다.

<a id="signed-snapshot-distribution"></a>

<a id="keyless-snapshot-distribution"></a>

## 독립된 조직 저장소에서 키 없는 스냅샷 배포하기

검사기는 정본의 최신 공개 안정 태그와 커밋을 조회하고, 공식 릴리스 API에 게시된 ZIP의 SHA-256을 내려받은 바이트와 대조합니다. ZIP 주석의 커밋과 파일별 경로·실행 여부·SHA-256을 확인합니다. 조직의 승인 근거는 등록된 저장소의 보호된 승인 태그입니다. 조직은 기존 CI 게시 권한을 사용하며 별도 서명 키와 설치 호스트 신뢰 파일을 발급할 필요가 없습니다. 조직 패치는 조직 저장소 안에 보관합니다.

### 승인 계획과 배포

1. 최신 공개 안정 릴리스의 공식 ZIP을 `ZIP`에 내려받습니다. ZIP의 `figma-flow-plugin/` 아래 파일을 깨끗한 디렉터리 `PACKAGE`에 추출하고 조직 변경을 적용합니다. 배포할 파일과 실행 비트만 유지하세요. `VERSION`은 접두사 없는 버전이고 `COMMIT`은 정본 태그가 가리키는 전체 커밋 SHA입니다. `VERIFIER`는 조직이 검토한 정본 검사기 체크아웃입니다.
2. 아래 계획의 추가·변경·삭제 파일과 최종 트리 SHA-256을 검토합니다. 검토한 최종 다이제스트를 승인 기록에 보존하고, 승인 단계에서 그 값을 `APPROVED_TREE_SHA256`으로 사용합니다.

```sh
python3 -B "$VERIFIER/tools/snapshot_provenance.py" plan \
  --root "$PACKAGE" --version "$VERSION" --canonical-commit "$COMMIT" --zip "$ZIP"
```

3. 보호된 조직 CI에서 아래 명령을 실행합니다. `ORG_URI`는 조직 플러그인 릴리스와 승인 태그를 게시하는 저장소의 정규화된 URL입니다. GitHub.com 조직 예시는 `https://github.com/acme/figma-flow`입니다.

```sh
python3 -B "$VERIFIER/tools/snapshot_provenance.py" prepare \
  --root "$PACKAGE" --version "$VERSION" --canonical-commit "$COMMIT" --zip "$ZIP" \
  --organization "$ORG_URI" --approved-tree-sha256 "$APPROVED_TREE_SHA256"
```

4. 생성된 `.figma-flow-provenance/snapshot.json`을 조직 릴리스 커밋에 포함합니다. 조직 CI는 동일한 파일 바이트를 루트의 일반 파일 `snapshot.json`으로 담은 커밋을 만들고, 등록된 조직 저장소의 `refs/tags/figma-flow-approvals/v<VERSION>` 태그가 그 커밋을 가리키게 합니다. 승인 태그의 생성은 승인 CI로 제한하고 태그 수정·삭제를 금지하세요. 승인 워크플로를 관리하는 브랜치에도 필수 검토와 직접 변경 제한을 적용합니다.

   조직 CI의 기존 Git 게시 계정으로 승인 태그를 처음 만들 때는 아래와 같이 영수증 한 파일만 담은 커밋을 게시할 수 있습니다. `ORG_REMOTE`는 등록된 조직 원격입니다.

   ```sh
   blob=$(git hash-object -w -- "$PACKAGE/.figma-flow-provenance/snapshot.json")
   tree=$(printf '100644 blob %s\tsnapshot.json\n' "$blob" | git mktree)
   approval=$(git commit-tree "$tree" -m "Approve Figma Flow $VERSION")
   git push "$ORG_REMOTE" "$approval:refs/tags/figma-flow-approvals/v$VERSION"
   ```

5. 승인 태그가 원격에 올라온 뒤 `python3 -B "$VERIFIER/tools/fork_release_policy.py" --checkout . --ref HEAD`로 조직 커밋을 검사합니다. 하위 패키지는 `--package-path`를 지정합니다. 루트 플러그인 ZIP은 `tools/major_release.py --if-major --ref "$ORG_TAG" --archive "$OUT_ZIP"`로 생성합니다. 승인된 조직 태그에서 배포하고 실제 설치본의 시작 검사를 실행합니다.

시작 검사·조직 CI·ZIP 패키징은 정본 릴리스와 조직 승인 태그를 조회합니다. 승인 기록이 누락되거나 맞지 않는 경우, 승인 후 파일을 추가·삭제하거나 내용·실행 비트를 바꾼 경우에는 차단됩니다. Git 포크는 기존 계보 검사를 사용합니다.

<a id="separate-git-catalog"></a>

### 카탈로그와 플러그인을 별도 Git 저장소에서 배포하기

예를 들어 Codex에는 사내 카탈로그 `vibe-ops`를 등록하고, 릴리스 태그와 승인 태그는 사내 플러그인 저장소에 게시합니다. 카탈로그의 `.agents/plugins/marketplace.json`에서 `plugins` 배열의 항목을 다음과 같이 작성합니다.

```json
{
  "name": "figma-flow",
  "version": "1.8.0",
  "source": {
    "source": "url",
    "url": "https://git.example.org/design/figma-flow.git",
    "ref": "v1.8.0",
    "sha": "<조직 플러그인 릴리스 커밋의 전체 SHA>"
  },
  "policy": {"installation": "AVAILABLE", "authentication": "ON_INSTALL"},
  "category": "Productivity"
}
```

`sha`에는 플러그인 저장소에서 `git rev-parse 'v1.8.0^{commit}'`으로 확인한 값을 넣습니다. 버전과 태그는 배포할 안정 릴리스에 맞게 바꾸세요. 키 없는 스냅샷의 `--organization`과 승인 태그 `refs/tags/figma-flow-approvals/v1.8.0`은 모두 이 플러그인 저장소에 속합니다. 카탈로그 자체에는 제품 릴리스 태그가 필요 없습니다.

저장소 루트가 패키지이면 위 예시처럼 `url`을 씁니다. 하위 디렉터리가 패키지이면 `source.source`를 `git-subdir`로 바꾸고 `"path": "./plugins/figma-flow"`를 추가하세요. 두 형식 모두 전체 커밋 SHA가 필수입니다. `version`과 안정 태그 `ref` 중 하나로 버전을 지정할 수 있으며 둘 다 제공하면 같은 릴리스를 가리켜야 합니다.

사용자는 등록된 사내 카탈로그에서 `codex plugin add figma-flow@vibe-ops`로 설치합니다. 시작 검사는 등록된 카탈로그 항목, 플러그인 태그가 가리키는 커밋, 설치 파일을 대조합니다. 카탈로그 갱신이 늦었거나 승인이 누락되면 사내 배포를 바로잡은 뒤 같은 설치 출처에서 다시 검사하세요. 공개 릴리스는 버전과 출처 검증에만 사용합니다.
