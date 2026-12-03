# 버전과 전체 Git 기록 대조

0.27.1 최초 catalog의 소스 기준은 `aa8b7191405b160d1119c403510152a12e0ae801`이었다. 최신 기준 커밋·수량은 [현재 catalog](catalog.json)에 기록한다. 당시 도달 가능한 canonical 커밋 222개와 별도 보존 계보 39개(저장 head 19개)를 기록한다. 별도 39개 patch와 19개 head는 2026-11-13 원본 Git 객체로 대조했다. 기본 verify의 structural 검사와 source-Git 대조는 별도 근거다. 0.27.0은 기존 태그와 프리릴리스 영수증을 보존하고, 0.27.1의 최종 발행·설치는 해당 절의 실제 결과를 따른다. 제품 소스 뒤 Wiki/CHANGELOG 전용 발행 커밋은 코드 변경과 구분한다.

## 대조 방법

각 버전 절은 명시한 소스·기록 시점의 설명을 보존한다. 과거의 미검증·pending 문구는 그 시점의 상태이며, 최신 발행·설치 결과는 가장 최근 버전의 실제 영수증으로 확인한다.

`catalog.json`과 `patch_knowledge.py inventory`가 실제 커밋·부모·파일·diff 해시·태그·매니페스트를 제공한다. 아래 목록은 본문을 보존하는 사람이 읽는 연결이다. 태그 없는 버전, 겹친 버전, CHANGELOG에만 남은 버전을 명시한다. 과거 테스트 코드의 존재를 당시 성공 실행으로 세지 않는다.

<a id="v1.5.3"></a>

## v1.5.3

기준 v1.5.2는 `e736bc75a413f3ce5658e5a867a57b9037d36b80`, 제품 검증 소스는 `2c352d6d5606aa393d2e5915bdaa3caae997cb45`이다. [기존 역동기화 복구](#unreleased-reverse-sync-recovery) 위에 라이브 이벤트 재연결과 수락된 가져오기 보고서의 복구를 연결했다. 제품 버전은 1.5.3이다. [변경 기록](../../CHANGELOG.md)

- **재연결.** 수신 기록 만료, 제어 서버 다시 시작, 네이티브 세션 교체를 서로 다른 공백으로 확인한다. 자동 로컬 반영은 Figma 읽기가 증언한 범위·커서, 변경 묶음 및 나중 저널 표본이 일치할 때 진행한다. 이벤트를 새로 읽는 시점 이후의 편집은 별도 변경이다. [라이브 이벤트 결함 기준](patches/924a445179da7909a05071b1a5001fd1270300ec.md) · [제품 수정](patches/e8a5b58f11251e705ad6f37e37bf7752cdeb1d02.md)
- **승인 보고서.** 그래프 잠금에서 원래 입력을 수락한 증거를 기록하고, 중단된 웹 발행을 복구한 뒤 정확히 같은 적용 보고서를 복원한다. 다른 읽기·보고서·경로는 거절한다. 감시자 재시작 때 등록된 원래 읽기를 재사용하며, 사용자 웹 편집은 충돌로 남긴다. 실제 Figma 적용은 기존 서명 작업과 승인 경로를 사용한다. [보고서 기준](patches/eeeafb0f20a064404dc2b77f7febdf0dcd087271.md) · [보고서 수정](patches/6eb9d4b13085d0805d5c094986f2d71154b0f85c.md) · [두 변경 통합](patches/e2b166b2c9ee7d1f9be10fa9ee68681011f1eeed.md)
- **틀린 조건을 확인하는 검사.** Git에서 고정한 실제 테스트로 원래 보고서가 재사용되지 않는 오류, 변경이 0건일 때 오래된 웹 결과를 정상 미리보기로 분류하는 오류, 감시자가 이전 적용을 복구하지 못하는 오류를 재현했다. 세 TLA+ 정상 설정이 통과했고 보호 조건을 하나씩 제거한 설정 열두 개가 각각 예상한 위반을 냈다. 기존 Lean 정리 세 개도 다시 검증했다. [검사 실행과 모델 범위](../../specs/live-change-sync/formal/README.md)
- **전체 검사에서 발견한 캐시 회귀.** 첫 전체 실행에서 범위가 바뀐 뒤 새 이벤트까지 최신 목록에서 누락됐다. 이전 관측값은 비우고 새 이벤트는 읽기 필요 상태로 남기도록 수정했다. 실제 값은 같은 세션의 파일·페이지 읽기만 사용한다. 기존 검사를 유지하고 세션 검사를 추가해 수정 전 실패와 수정 후 통과를 확인했다. [캐시 회귀 기준](patches/e3f69e75cb617d790df03be523ab1fb4ee808770.md) · [캐시 수정](patches/0bfcd72078dfeada207c36ec3dc5226086f075ae.md)
- **실제 Design 확인.** 설치 경로가 고정된 검수용 Design 파일에서 후보 1.5.3의 빌드 내용과 실행 버전·구현·generation을 확인했다. 같은 패널을 열어 둔 채 격리 제어 서버를 다시 시작해 `connection_restarted` 공백을 확인했다. 패널을 다시 실행했을 때는 `session_rollover`가 기록됐다. 두 경우 모두 실제 노드 38개를 읽고 서명된 응답의 네이티브 커서를 저널과 대조했다. 검수 패널을 닫은 뒤 보존 대상 일곱 파일의 해시가 원래와 일치했다. [실제 실행본 확인 절차](../guide.md#install-replacement)

Figma 문서의 실제 쓰기는 이 Desktop 읽기 검수에 포함하지 않았다. 바인딩 수정 계획의 복구는 로컬 진입점에서 실행했다. 이 검증은 그래프와 웹의 로컬 발행 경계와 Figma의 읽기 표본에 해당하며 기기의 전원 손실이나 분산 원자성을 보장하지 않는다.

<a id="unreleased-reverse-sync-recovery"></a>

## 미출시 · 역동기화 복구 형식 검증

기준 v1.5.2는 `e736bc75a413f3ce5658e5a867a57b9037d36b80`이다. 복구 코드는 `2bce7a2bfdf656d5b01b4cc28e9ec326f87ed544`, 오래된 준비 입력의 거절은 `c7981e417239062bef48de92420c9e56b8aaf58b`에 기록했다. 이 변경은 그래프의 현재 해시와 기존 웹 내용을 함께 비교한다. 외부 저장이 비교와 교환 사이에 들어오면 밀려난 파일을 별도 소유자 전용 위치에 남긴다. 복구 위치를 문제 응답에 포함하고 pairing은 유지한다. [변경 기록](../../CHANGELOG.md)

- **반례와 실제 회귀.** 이미 수정된 웹 파일의 덮어쓰기와 마지막 상태 확인 직후의 저장을 실제로 재현했다. Carbon이 재현한 웹 파일 삭제와 무변경 가져오기 준비 중의 그래프 변경도 각각 오래된 입력으로 분류하도록 고쳤다. 고정 검사는 수정 전 지정 assertion으로 실패했고 수정 후 통과했다. macOS 관련 검사 62건과 Linux 회귀 8건에서 실제 파일을 확인했다. [이전 웹 보존](patches/a3067673192883bd91ad61ccd511ff97a206abe3.md) · [마지막 순간 저장](patches/ab5b15831ba433dd173137f908cdb8021fa05b04.md) · [오래된 입력](patches/c7981e417239062bef48de92420c9e56b8aaf58b.md)
- **형식 확인.** 토큰 세 개, 작성자 두 명의 정상 모델은 고유 상태 35,457개를 검사했다. 웹 상태 선행 검사를 제거한 설정은 `NoStaleRecoveryStart`, 밀려난 파일 보존을 제거한 설정은 `NoRecoveryOverwrite`를 깨뜨렸다. Lean에서 그래프 불일치·알 수 없는 웹 상태의 보존, 반복 요청의 멱등성을 확인했다. 세 정리 모두 공리 의존성이 없었다. [실행과 모델 경계](../../specs/live-change-sync/formal/README.md)
- **측정.** 원시 토큰 302개인 동일한 합성 그래프에서 45회씩 교대로 측정했다. 첫 성공 복구의 중앙값은 3.019 → 1.799ms, 반복 복구는 2.958 → 0.916ms였다. 두 버전에서 Graph와 웹 생성물의 SHA-256, 응답과 pairing 보존을 대조했다. 이 값은 로컬 복구 함수의 실행 시간이다.
- **재사용.** [스킬](../../skills/verify-change-invariants/SKILL.md)을 별도 Git 저장소에 복사해 예제 정상 실행, 중복 커밋 반례 및 Python 재현을 확인했다.

복구의 파일 교환은 로컬 임시 파일에서 검증했다. 이미 열려 있던 디스크립터의 후속 쓰기와 시스템 전원 장애, Figma Desktop의 전체 사용자 흐름은 별도 검수 범위다. 독립 검토에서 찾은 라이브 이벤트 공백·재연결과 중단된 가져오기 영수증의 후속 바인딩 승인도 이 웹 발행 복구 모델과 별도로 남긴다.

## v1.5.2

기준 v1.5.1은 `9d370ab2a1375880282413f2aae23c74abbc3b9b`이고 제품과 검증 소스는 `14b32c5001479086455ed8126adfbd9a4ac14fd3`이다. Knip이 JSON 보고서를 만들기 전에 실패하면 원래 오류를 표시한다. 공유 CI 설치 단계는 npm 완료 직후 Knip을 로드해 네이티브 의존성을 확인한다. [변경 기록](../../CHANGELOG.md)

- **오류 재현.** Node 26.13.0과 Knip 6.48.0을 사용해 파서와 리졸버의 네이티브 바인딩을 하나씩 뺐다. 두 경우 모두 수정 전에는 보고서 파일 오류가 원인을 가렸다. 수정 후에는 Knip의 바인딩 진단이 표시됐고, CI 설치 검사는 누락된 바인딩을 발견한 단계에서 실패했다. 두 바인딩이 있으면 검사와 설치 단계가 통과했다. [진단 수정](patches/d91c9975187ada2a21a743a7bf6126be4dfba473.md) · [설치 검사](patches/9c987ca93d3e5edc779322388688f6001f8c48d4.md)
- **회귀 검사.** 보고서 없는 오류와 바인딩 누락을 재현한 검사 코드를 기준 커밋에 먼저 고정했다. 프로젝트의 일반 Node 검사와 배포 설정 검사가 두 회귀를 실행한다. [검증 연결](patches/14b32c5001479086455ed8126adfbd9a4ac14fd3.md)
- **실제 Figma.** 검수용 Design 파일에서 후보 1.5.2의 실행 지문을 확인하고, 선택한 노드의 서명된 읽기 한 건을 완료했다. 검수 패널과 선택을 되돌렸고 보호 대상 파일 일곱 개의 해시가 원래와 일치했다. [실행본 확인 절차](../guide.md#install-replacement)

태그의 CI와 공개 ZIP 및 SHA-256에서 최종 배포본을 확인할 수 있다.

## v1.5.1

기준 v1.5.0은 `5626dd93bba188dff5ef84423113a1b622169a6c`다. 제품과 배포 검토 소스는 `699c49f2dbb787d1da37f7b9a4f3a2168b2c67d2`다. 호출할 때마다 오류를 내던 폐기 GUI probe와 릴레이의 구형 메시지 해석을 제거했다. 등록한 호스트와 패널은 기존처럼 같은 세대로 발행한다. 이전 문서, 작업 기록과 복구 시 원래 세대를 읽는 경로를 유지한다. [변경 기록](../../CHANGELOG.md)

- **실제 Figma.** 검수용 Design 파일에서 설치 후보 패널과 제어 서버의 정확한 일치 세대를 확인했다. 선택한 프레임의 현재 읽기가 성공했다. 내보내기 두 항목 중 한 항목의 실패가 작업 결과에 표시된 모습을 실제 패널에서 확인했다. 연결 오류가 작업 결과 문구로 이동하지 않는 회귀는 별도의 Chromium 검사에서 재현하고 검증했다. 검수 패널과 선택을 되돌렸고 보호 파일 7개의 해시가 일치했다.
- **업데이트.** 작업공간의 APFS 복사본에서 이전 1.2.2 세대의 서명된 작업을 변경한 후보로 모두 재생성했다. 현재 도구의 정해진 Python·Node 의존성을 사용했다. 기존 등록을 재사용하는 절차와 과거 결과 복구는 설치 안내에 있다. [기존 등록 교체](../guide.md#install-replacement)
- **배포.** 고정된 두 검사를 사용해 각각 이전 실패와 수정 후 통과를 확인했다. 잠금 환경과 격리 MySQL로 다음 메이저를 가정한 검사를 실행했고, 배포 파일 2984개에서 차단은 0건이었다. 제품 소스와 실행 가능한 검사 증인을 함께 대조했다. 태그의 CI와 해당 공개 ZIP·체크섬에서 배포본을 확인할 수 있다. [배포 조건](../../CONTRIBUTING.md#major-ssot)

## v1.5.0

기준 v1.4.0은 `116b1ba5c6879e87d79acf32fcccf3983f8533f4`다. 기능과 배포 근거를 묶은 소스는 `087324885234cb82aabb4143907c83d20f0f43d9`다. 기존 작업공간, 작업 키와 영수증을 유지하는 기능 추가로 1.5.0을 선택했다. [변경 기록](../../CHANGELOG.md)

- **첫 읽기.** 깨끗한 격리 작업공간의 등록 안내, 서버 연결, 서명된 읽기 작업과 같은 Figma Flow 등록의 재실행을 확인했다. 실제 Design의 단일 프레임에 대해 `first-read` 5회가 성공했다. 프로세스 시작부터 확인된 JSON까지 중앙값 441.65ms, 범위 433.93~449.71ms였다. 기준판과 입력·명령이 다른 검수에서 나온 절대 시간이다. [사용 안내](../guide.md#quickstart-lifecycle)
- **개발 인계.** 권리가 정리된 Idea Notes 예제에서 브라우저로 메모를 저장하고 목록 렌더링을 확인했다. 그 목록 화면을 새 검수용 Design 페이지에 옮겼다. 서명된 실제 프레임 읽기와 `app/app.js#render`를 연결해 보고서가 완료로 바뀌고, 같은 코드에 한 바이트를 추가하자 오래된 근거로 표시됐다. 연결·읽기의 누락과 서명 변경은 격리 회귀에서 확인했다. [인계 절차](../guide.md#traceable-handoff)
- **업데이트와 복구.** 별도 Codex 설치 경로에서 1.4.0에서 1.5.0으로 바꿨다. 같은 등록 ID를 확인했고 작업 2건을 보존했다. 새 실행본으로 이전 읽기 영수증을 확인한 뒤 이전 패키지와 작업공간 파일 43개를 바이트 단위로 복원했다. 실제 Figma의 이전 세대가 열린 동안에는 쓰기 요청을 큐에 넣기 전에 차단했다. 최종 소스의 실제 실행 지문이 로컬 릴레이와 일치했고, 기준 테스트 레이어의 서명된 읽기 5회가 모두 성공했다. 이 읽기의 중앙값은 460.87ms다. 검수용 페이지를 제거하고 보호 대상 파일 7개를 원상복구했다. [복구 절차](../guide.md#updates)
- **메이저 배포 검토.** `python3 -B tools/major_release.py --ref REV --candidate 2.0.0`으로 버전 변경 없는 준비 검사를 재실행했다. 1.4.0의 차단 10건을 해결했고, 현재 소스에서 배포 파일 2968개와 차단 0건을 확인했다. 소유 관계와 이름을 고정한 검사 사례를 재검토했다. MySQL 8.4.11의 실제 앱 시험은 격리해서 실행했다. 오프라인 에셋 미리보기와 명세 감사 CLI는 고정된 수정 전후 검사를 통과했다. [메이저 배포 조건](../../CONTRIBUTING.md#major-ssot)

웹의 실제 입력과 Figma의 현재 값, CLI의 계약 확인은 각각 해당 검수 장면에 한정한다. 이어지는 배포 단계에서는 같은 Git 소스의 CI와 공개 ZIP·체크섬을 확인한다.

## v1.4.0

기준 v1.3.0은 `f82583c514b6ca6ff03c47a88bfde4f2fdd76588`이다. 버전까지 확정한 제품 소스는 `ef64abc20d9e6962be4e365369b76d8eff66db20`이다. 한국어·일본어·영어 선택, 알려진 오류의 현지화와 설계 검토·사양 생성물의 다국어 출력을 포함한다. 형식과 기존 서명 유지 및 세부 검증 근거는 아래 두 절에 있다. [변경 기록](../../CHANGELOG.md)

1.4.0 후보를 실제 Figma Desktop의 검수용 파일에 기존 개발 등록 ID로 열었다. 제품 실행본의 관측 세대 `18ea2b51352a44728ab5022e880b1f18`와 구현 지문 `27bd6029aaaffa06f7680db3023ae5f97e0c7de9f88fe64a293dd6463dbc2002`이 후보와 일치했다. 검수용 로컬 릴레이를 종료한 뒤 일본어를 선택하고 연결 복구 문구와 프로필의 미설정 표시를 확인했다. 방향키로 한 차례 재시도했으며 화면의 자동 언어를 복원하고 테스트 창을 닫았다. 보호 파일 일곱 개의 해시가 일치했다.

같은 후보의 서명된 읽기 전용 SVG 요청도 실행했다. 영수증 `91b8235dd3a5345f3ce73483b95a68b3`에서 항목 한 건이 성공했고 없는 노드 한 건은 실패했다. 실제 패널은 한국어로 일부 실패 수를 표시했다. 검수 서버와 패널을 닫고 보호 파일 일곱 개를 다시 대조했다.

정본 생성기로 가져오기 레시피 인덱스의 원본 해시를 동기화했고 실행 레시피 바이트가 그대로임을 확인했다. 공유 런타임 조립 검사는 정본 카탈로그의 채팅 프리앰블도 바이트 단위로 확인한다.

최종 배포 검사는 태그의 CI와 공개 ZIP, 체크섬에서 확인한다. 운영 사용자 문서에 대한 검토 보드 작성과 운영 채팅 전송은 이번 Desktop 단계에서 실행하지 않았다.

<a id="unreleased-native-copy-completion"></a>

### 다국어 안내와 디자인 생성물

기준은 `01da068547ce8bb440bf93b4faa3e0de68696f30`이며 마지막 제품 커밋은 `3d44fde714f8b795b6c88f78fa96054b6297d70d`이다. [확인한 현지화 범위](../guide.md#plugin-display-language)

릴레이의 오류·프로필, 작업공간 오류와 채팅 요청, 가져오기·동기화, 그래프 진단의 안내를 한국어·일본어·영어로 확인했다. 화면의 안내는 오류 문장의 언어를 추측하지 않고 코드를 사용한다. 채팅 미리보기의 언어와 승인한 전송 바이트를 고정하고, Figma의 원본 레이어 문구와 기계용 증거는 별도로 보존한다. 방향 검토와 사양 보드, 안내 파일 및 새 검토 HTML은 원본 사양 언어를 사용한다. 이전에 서명된 검토 HTML은 버전이 비어 있는 경우 원래 렌더러의 결과를 바이트 단위로 재현한다.

기준 `9316383a6db5e580d09b5ab7d9230decafea74d9`에서 채팅의 한국어 고정을 재현했다. 해당 오라클, Node 76건, Python 패널·가져오기·사양 검사 79건, 생성기 검사 73건(선택형 실제 환경 검사 1건 건너뜀), 마지막 릴레이 검사 26건을 확인했다. 이전 영어·일본어 그래프의 서명 선택 기록 2건과 이전 HTML 바이트를 대조했고, 새 영어·일본어 검토 패키지를 실제 로컬 CLI에서 생성했다.

Figma Desktop에 지정된 합성 파일에서 후보 세대 `333c5c654ea74536a54ba32c2762ccd3`을 확인하고 검수용 릴레이만 종료했다. 로컬 서버에 연결하지 않아도 일본어로 바꿀 수 있었고, 일본어 복구 안내와 프로필의 미설정 표시를 확인했다. 방향키 입력으로 전환을 재시도한 뒤 처음 상태인 자동 언어로 복원하고 패널을 닫았다. 보호 파일 일곱 개의 해시를 비교했다. 방향 검토, 사양 보드와 그래프 생성물은 자동화 및 로컬 패키지 검사로 확인했다.

<a id="unreleased-plugin-display-language"></a>

### Figma 패널 표시 언어

기준 v1.3.0 `f82583c514b6ca6ff03c47a88bfde4f2fdd76588`에서 분기했고, 제품 커밋은 `758fcc69b3557b8c54563abbfe737305be9ee222`이다. 등록 패널의 하단 언어 메뉴에서 한국어, 일본어, 영어와 자동을 선택할 수 있다. 세션과 iframe의 요청 ID, 파일을 확인한 뒤 파일별 기기 저장소에 선택을 기록한다. 그래프 진단의 UI와 Markdown도 언어가 바뀌지만 JSON의 스키마·값은 유지한다. [사용 안내](../guide.md#plugin-display-language)

기준 `4ab971e76e18e1b31c55f5857b3d1b197c65376b`에서 브라우저에 언어 메뉴가 나타나지 않는 것을 재현했다. 같은 검사에서 오프라인 전환, 자동의 영어 대체, 파일 이름 보존과 만료한 요청의 거절을 확인했다. Node 71건, Python 33건, 패널 그래프, 유지보수 검사를 통과했다. API 기준선 갱신의 diff에는 변경된 세 소스의 해시만 있다.

실제 Figma Desktop의 합성 Design 파일에서 후보 세대 `7fe36226d6574c678a1160ded0b897be`을 확인했다. 일본어, 한국어, 영어를 차례로 골랐고 같은 파일에서 플러그인을 다시 열어 영어가 복원되는 것을 확인했다. 처음의 자동 선택으로 되돌렸고 재실행 후에도 자동이 유지됐다. 처음에는 키보드 Home만으로 자동을 선택하지 못해 방향키로 다시 실행했다. 검수 패널과 서버를 닫은 뒤 보호 파일 일곱 개의 해시를 비교했다. 그래프 진단은 자동화 검사로 확인했다.

## v1.3.0

기준 v1.2.2는 `8ec39c76e6915e48a05a084bded4fb3429e93364`이며 마지막 제품 소스는 `eaf4f3b7823465c34a558640a540d4b451aa91c0`이다. 전체 문서 이력은 이 기록을 포함한 Git 태그에서 확인한다. 범용·Codex 매니페스트가 1.3.0이다. 웹 문서 전체 이관, 릴레이 응답과 수동 보고서를 개선하고 기본 로컬 메트릭, 목적지 설정과 재작업 진단을 추가했다. [변경 기록](../../CHANGELOG.md)

작업공간의 소유자 전용 저널에 파일·페이지 ID와 수락된 화면·레이어의 문구·치수를 제한된 크기로 남긴다. 자격 증명 형식과 제어 토큰을 기록 전에 가린다. 기존 중지 설정을 존중하며 Slack·REST 보고서에는 집계 결과만 넣는다. 기준 `2628667bb35a6062c564a716e1a757b2698f8dcc`에서 signed result의 문맥 누락을 재현했고 같은 테스트가 제품 소스에서 통과했다. 자격 증명 형식 및 로컬 문맥 집중 검사 64개도 통과했다. [메트릭 계약](../../specs/metrics-export/spec.md) · [사용 안내](../guide.md#재작업-후보-찾기와-공유)

실제 Figma Desktop에서 개발 등록 한 개와 1.3.0 구현 지문 `7f99e1ba73af44d55833eb4d9b872262b44642204f9a303435600dd1eafae61f`을 확인했다. 테스트 전용 파일에서 텍스트 레이어를 선택해 읽기 영수증 `d716fd40a74b4a5592118a9eaeb8eabc`를 받았다. 관측 문구 한 건과 범위 ID가 별도 설정 없이 `0600` 저널에 남았고 집계 보고서에서는 제외됐다. 테스트 전 선택과 패널 상태를 되돌리고 보호 파일 7개의 해시를 확인했다. 실제 Slack·REST 운영 전송과 재작업 감소는 미측정이다.

동시 설정 변경 검사에서 구형 비활성 기본값을 직접 기대하는 두 단언이 실패했다. 별도 프로세스의 잠금 대기를 직접 확인하고 새 설정 형식과 로컬·외부 기본값을 검사하도록 보강했다. 재실행한 거래 검사 네 건이 모두 통과했다. 별도 보안 검수에서 인증값 처리가 상태 조회를 지연시키는 경로를 확인했다. 정리 작업을 두 잠금 밖으로 이동하고 입력 범위를 제한해 합성 동시성 회귀를 통과했다. 기존 싱크 설정의 CLI 출력에서도 인증값을 가린다. Pillow, FontTools, CPython Brotli의 선택형 버전 하한을 올렸고 npm 및 PyPI에서 최종적으로 선택한 패키지의 알려진 보안 공지는 0건이었다. 이전 커밋 `e95fac4ea4dfeae88c114cbae05172c7dccc2c5d`의 공개 태그를 만든 적은 없다.

Python 오프라인 설치 검사는 현재 CPython 조건을 적용해 새 하한을 선택했고, 오래된 대표 wheel만 남기면 각 의존성에서 실패했다. 로컬 전체 검사에서 에셋 테스트의 임시 디렉터리 삭제와 메트릭 기록기의 경합이 확인됐다. fixture에 기록기 종료를 추가하고 같은 에셋 흐름을 열 번 실행해 상태가 남지 않는 것을 확인했다. 제품 실행 지문은 동일하다. 최종 배포 검사는 GitHub Actions와 공개 릴리스의 ZIP·SHA-256에서 확인한다. 과거 후보의 웹 이관과 릴레이·보고서 증거는 다음 절에 보존한다.

<a id="local-metrics-diagnostics"></a>

## 미출시 · 로컬 메트릭과 재작업 진단

앞선 웹 이관과 수동 진단 기록을 보존한 `50fc768404385f3d8ccb98aac69c9e23baea2a6a`에서 시작했으며 제품 기준은 `496d6096c3e6c4e38d09eb77ac87507e2c9d5d99`이다. 작업·품질 카운트와 경과 시간을 소유자 전용 작업공간에 순환 저장한다. 메트릭 설정이 없을 때도 로컬 기록이 남고 과거의 명시적 비활성은 적용된다. 이름으로 저장한 Slack은 검토한 집계 요약을 보내고, REST는 정본 리포트와 동일한 전송 키를 사용한다. [CLI 안내](../guide.md#재작업-후보-찾기와-공유) · [메트릭 인수 graph](../../specs/metrics-export/graph.json)

격리 CLI에서 수락된 작업 결과를 재전달한 경우 중복 집계가 생기지 않았다. 별개의 두 부분 결과가 반복된 누락 후보 두 개를 만들었고, 확인되지 않은 쓰기와 재사용 프레임 두 건은 미확인으로 분리했다. 루프백 HTTP 수신기에서 실제 보고서 바이트와 재시도 키를 비교했다. Slack은 모의 응답으로 집계·전송 형식을 검증했다. 운영 Slack·REST에서 전송하지 않았다. 영향받는 Python 검사 123개, 저장소 Chromium 합성 검사 8개, 패치 기록 검사 41개 및 유지보수 검사를 통과했다. 가이드 검사 26개도 통과했다. 개선 게이트는 동일한 `tests/test_metrics_retouch.py`로 기준 `f546e73d29e1ff1be52f92abb2ab3d78a2f3de1d`에서 집계 부재가 실패하고 제품 기준에서 통과함을 재실행했다. 첫 게이트는 여러 실패 중 마지막 단언을 선택하는 규칙과 기대 문구가 맞지 않아 거절됐으며, 기대 문구만 바로잡아 같은 테스트로 재실행했다.

실제 Figma Desktop의 합성 파일에서 동일 등록 ID로 후보만 열었다. 실행 지문은 `c706b2d6e44de4d438315344fe5d294ae2a05613954c921e1c8f0b7169b196fa`다. 읽기 영수증 `906c55456ac5bb48aae9a9a2a63c47fe`로 두 에셋 중 하나를 읽었고, 패널에 연결 상태와 한 항목 실패가 함께 보였다. 설정 파일 없이 `0600` 저널에 읽기 1건과 경과 시간 등 총 5개 이벤트를 확인했다. 읽기에 대한 재작업 신호는 없었다. 본 검수의 패널을 닫고 보호 파일 7개를 복원 대조했다. 실제 Figma 쓰기와 후속 리터치 감소는 이 검수에서 측정하지 않았다.

## 미출시 · 웹 이관, 릴레이, 수동 진단

공개 v1.2.2 `8ec39c76`를 기준으로 웹 이관과 로컬 제어를 개선했다. 검수할 릴레이 제품 커밋은 `a8ea03a`이고, `6a70efa`에서 정적 API 근거를 갱신했다. 후보는 미출시 상태다. [변경 기록](../../CHANGELOG.md)

- **웹 이관.** 기준 Chromium 캡처에서 뷰포트 아래 본문과 방향별 테두리가 누락되고, 아이콘 순서, SVG PNG, 플레이스홀더 스타일과 표시 대소문자가 바뀌는 것을 재현했다. 실제 Figma Design의 이관 전용 페이지에서 2,287px 문서와 1,616px·2,416px 탭을 만들고 세 프레임의 마지막 본문을 확인했다. 실제 PNG 채우기와 아이콘 순서 및 12px/#C8C8C8 플레이스홀더를 대조했다. 이어진 독립 Chromium 검사에서 타일·클립 SVG, 겹친 미디어와 내부 스크롤 문제가 재현돼 변환·누락 판정을 고쳤다. 검수 페이지와 임시 등록 설정을 정리했다. [웹 이관 계약](../web-design-capture.md) · [복잡한 화면의 경계](patches/fd2475c746a809d6cdff874107014cccbc3f7a7e.md)
- **릴레이.** 실제 Figma에서 같은 인스턴스의 `selection-info`를 기준·후보 12건씩 비교했다. 큐 중앙값은 774.35→20.17ms, 전체 중앙값은 800.98→39.06ms였다. 후보 패널의 재연결에서 `session_rollover` 공백이 기록됐고, 기존 cursor 이후 새 관측에서 중복은 0건이었다. 같은 선택을 다시 읽었다. 별도 시뮬레이션은 동일 높이·단일 poll·유휴 호출 수를 검증했다. [변경 감지 계약](../../specs/live-change-sync/spec.md)
- **진단.** 후보 실행 중 얻은 12건을 수동 리포트로 생성했다. CLI 미리보기는 파일과 바이트가 같았다. 같은 보고서를 두 번 보냈을 때 201과 200을 받고 SQLite 주간 집계에는 리포트 1건, 작업 12건이 남았다. 합성 테스트에서는 서버 재시작·범위 분리·동일 ID 충돌을 따로 확인했다. [보고서](../../specs/metrics-export/spec.md) · [로컬 수집](../../specs/feedback-collection/spec.md)

고정 브라우저와 릴레이 검사는 같은 blob으로 기준에서 예상 assertion에 실패하고 후보 `6a70efa`에서 통과했다. 통합 Python 검사 1,772건은 첫 실행에서 3건을 건너뛰었고 테스트 호스트 종료의 시간 초과 2건을 기록했다. `2164951`에서 테스트가 보유한 대기 요청만 정리하도록 수정해 같은 단언을 재검사했다. 전체 Node 검사는 513건 중 512건 통과, 1건 건너뜀이다. 제품 코드와 실제 Desktop 근거는 동일하다.

## v1.2.2

두 플러그인 매니페스트는 1.2.2이다. 기준은 `472d00c772e5d2bba2ae7787c1292992b0d74916`(v1.2.1)이고, 구현 커밋은 `17c3db7d7c583992ca6a344941bb54c8e20205f0`, 이 Wiki 직전의 최종 제품 기준은 `2edaaa371ca0f15c95289f5856116848f42aae8f`이다. 이후 커밋은 이 기록만 바꾼다. `v1.2.2` 태그, hosted CI, 공개 ZIP, 배포 설치본은 이 기록 시점에 미검증이다. [계약 커밋](patches/17c3db7d7c583992ca6a344941bb54c8e20205f0.md) · [Git 카탈로그](catalog.json)

문서·워크플로 릴리스다. 실행 코드와 검사 파일은 바뀌지 않았다. 설치·업데이트·후보 검수·릴리스 검증마다 [이전 설치 정리와 실제 실행본 확인](../guide.md#install-replacement)을 따른다. 이전 Figma Flow 설치와 이 작업공간·대상 파일의 중복 개발 등록을 확인해 정확한 항목만 해제하고, 검증할 후보나 새 빌드 하나만 남긴다. 고정 ID·manifest 경로, 이전 빌드·백업, 공유 사용자 데이터, 진행 중인 작업, 다른 ID로 만든 문서를 다루는 독립 standalone 등록은 보존한다. 진행 전에 후보 설치에서 실행 중인 서버, readiness의 `observed_native == expected_native`(version·implementation·generation), 대상 파일의 `context`, 실제 읽기 하나를 확인한다. `AGENTS.md`와 `figma-plugin-setup` 스킬이 이 절을 가리킨다.

후보 검수 중 두 문서 수정이 더해졌다. `codex plugin list --json`에는 `installedPath`가 없어 설치 경로를 `plugin add --json`이나 startup `ensure`의 `updated` 결과에서 읽게 했다. 독립 리뷰에 따라 단일 실행본의 범위, 서버 프로세스 경로, readback 파일 비교를 구체화했다. [설치 경로 출처](patches/c1cb4a2fa7bffe34607679d3571df21c041e9c31.md) · [범위·검사 문구](patches/2edaaa371ca0f15c95289f5856116848f42aae8f.md)

`17c3db7`로 준비한 실행본을 실제 Figma Desktop에서 검수했다. 개발 목록의 Figma Flow 항목은 하나였고 바뀌지 않았다. 등록 뷰어는 version `1.2.2`, implementation `e57660ad06db984daf63ddf047a8b3ad5d9fdea464c10f335c09b3573b5064e0`, generation `1a12fd6ada1149919832b8cd619f1dbe`를 보고했다. implementation은 1.2.1 최종 검수와 같다. 읽기 전용 일부 실패 작업 `9c215830752a4e40a303fb6e4f958ec9`(2개 중 1개 `ok`, `outcome: partial`)와 성공 작업 `dd8b76025f97c074f0b0073602cf246f`(1개 `ok`, `outcome: complete`)를 실행했다. 로컬 Ridge SVG 해시는 `dae37dc719705380fd7c5da299706889943aa4cce74312a4f166356fe223a28c`로 이전 검수와 같았고 문서 쓰기는 0건이었다. 검수 뒤 원래 등록 manifest와 보호 파일 7개를 복원했다. 이 검수는 개발자 하네스가 Computer Use로 조작했으며, Computer Use를 끈 사용자 경로는 따로 관찰하지 않았다. 이후 두 커밋은 `docs/guide.md`만 바꿨으므로 실행본 식별값은 같다.

`2edaaa3`의 깨끗한 임시 워크트리에서 `tools/maintenance.py verify --profile release`가 통과했다(guard, graph-properties, journal-properties, artifact-retention). 안내·요구사항·편집기 범위·유지보수 검사 51개, 매니페스트·시작·메이저 릴리스 검사 44개, `tools/maintenance.py check`도 통과했다. 기록과 계약 작성은 Claude Opus 5.5(`claude-opus-5-5`)가 맡았다.

## v1.2.1

두 플러그인 매니페스트는 1.2.1이며, 이 Wiki의 최종 제품 기준은 `3f270536aa6f8a64a2890d7835796456df5a2505`이다. 이후 커밋은 문서와 이 기록만 바꾼다. 처음 기록한 기준 `d11f03820c9d71bf3974bbe32fac5ed380d83f3f`와 두 번째 기준 `ec4eb36a89cf19af988b0d5b812b3a804bf61a41`는 아래 두 번의 main CI 실패로 대체됐다. `v1.2.1` 태그, 공개 ZIP, 배포 설치본은 이 기록 시점에 미검증이다. [버전 준비](patches/5db2f02288fbe4d577b4c9cdc60ba694906a6d6e.md) · [Git 카탈로그](catalog.json)

1.2.0 후속 검토에서 찾은 결함을 고쳤다. 호스트가 응답하지 않으면 뷰어는 마지막 파일·페이지·선택을 지우지 않고 응답 끊김과 마지막 확인 시각을 표시한다. 결과를 확인하지 못한 작업은 다시 실행하기 전에 Codex에서 확인하라고 안내한다. 인증·요청 거절, 크기 한도, 서버 미연결, 중계 중 문맥 변경을 서로 다른 사유와 문구로 구분한다. 마지막 작업 결과는 연결 상태와 따로 보이고, 일부 실패한 에셋 결과의 실패 수는 이후 폴링과 연결 오류 뒤에도 남는다. 에셋 교환은 한 카드만 다시 내보내도 그 카드를 선택해 적용할 수 있고, 대상마다 실행 전후 해시와 충돌 원인, 모든 명령에 집계와 `outcome`을 반환한다. [호스트 수정](patches/a3f73316d7783b6bf69354149fc9cf5f7fdb47d5.md) · [호스트·뷰어 보정](patches/b770844ecb1fefef5b5053436ae0b973c69e7576.md) · [뷰어 수정](patches/362900b623e750646c73493393b84cb08be53b04.md) · [에셋 수정](patches/0c1abb0b18cc0ab859c62ac05b7f20fce96ca961.md) · [중계 계약](../../specs/codex-relay/spec.md#연결-실패와-마지막-결과)

각 결함은 수정 전에 재현 검사로 고정했다. 다섯 재현 검사(`tests/relay_host_followup_oracle.cjs`, `tests/relay_host_quiet_oracle.cjs`, `tests/relay_presentation_oracle.mjs`, `tests/relay_result_detail_oracle.mjs`, `tests/asset_exchange_subset_oracle.py`)가 수정 직전 커밋에서 실패하고 수정 커밋에서 통과함을 기록 작업 중 임시 워크트리에서 다시 확인했다. 각 검사는 codex-relay graph의 인수 조건에 `checked by`로 직접 연결된다.

고정한 `d11f038`의 Git 아카이브로 실제 Figma Desktop을 검수했다. 등록 뷰어는 준비한 1.2.1 런타임(`361def6ebc1535a85125fa7186f4c96e6d7fdf4d2a5e93d8f92b1eb26db9a28a`)을 보고했다. 읽기 전용 내보내기 작업은 `applied: false`였고 실제 노드의 SVG는 저장했으며, 없는 노드는 target 단계 오류였다. 한국어 패널은 폴링이 이어진 뒤에도 `연결됨`과 `마지막 작업 일부 실패 · 2개 중 1개 항목 실패`를 함께 표시했다. 따로 실행하는 가져오기·방향 검토·그래프 패널 세 개를 실제 Figma에서 열었고, 각각 `디자인 가져오기`, `검토할 방향 2개`, `컴포넌트 동기화` 제목을 보였다. 이 검수에서 쓰기와 패널 버튼 조작은 없었다. 네 번의 임시 등록 복원마다 보호한 파일 7개의 해시를 확인하고 실행한 서버를 종료했다. 이전 HTML 패널의 머리글은 Chromium 렌더로만 확인했다.

첫 기록 커밋 `b58981d`의 main CI [Test Figma Flow 46402439305](https://github.com/jonsoku-dev/figma-flow/actions/runs/46402439305)는 실패했다. Python 1,751개 중 1개 실패, 6개 건너뜀이다. `macos-15-arm64` hosted Chrome에서 `tests/relay_presentation_oracle.mjs`의 `an empty result region must not leave a gap`가 결과 줄 높이를 0 대신 14로 측정했다. 이 값은 `[data-result]` 알림 스타일의 위·아래 여백과 같다. 같은 커밋의 Patch knowledge와 Reference distribution guard는 성공했다. [첫 CI 실패 기록](patches/b58981df7f5dc4795a5b9a01f2ccc8bcb4499cda.md)

작성 작업자는 로컬 Chrome 135~159에서 원래 실패가 재현되지 않는다고 보고했다. 그래서 빈 결과 줄에 알림 스타일을 직접 남기는 재현 검사 `tests/relay_empty_result_oracle.mjs`를 추가하고 `AC-RELAY-RESULT-OUTCOME`에 `checked by`로 직접 연결했다. 기존 oracle은 바꾸지 않았다. 수정 커밋은 여백을 메시지가 있을 때만 렌더되는 자식으로 옮긴다. 이 Wiki 작성 중 Git 아카이브와 로컬 Chrome 158.0.8127.37로 같은 검사를 실행했다. 재현 커밋 `b817f98`에서는 높이 14, 첫 문맥 행 22px 밀림으로 실패했고, `ec4eb36`에서는 통과했다. `ec4eb36`에서 `tests.test_relay_publication` 4개도 통과했다. 이 수정의 hosted main CI는 이 기록 시점에 실행되지 않았다. [재현 검사](patches/b817f98446303a4cc5af16e2930aa12130935a1d.md) · [결과 줄 수정](patches/ec4eb36a89cf19af988b0d5b812b3a804bf61a41.md)

`ec4eb36`의 Git 아카이브로 실제 Figma Desktop을 다시 검수했다. 등록 뷰어는 준비한 런타임(`054e77e014fcc9be4453d54d146e417daf5ff67b116f981945b71b78fb35670b`, generation `2e31b4d374aa441db1be285d6bc357ec`)을 보고했다. 같은 런타임에서 읽기 전용 작업 두 개를 실행했다. 일부 실패 작업 `3c737947763967a972d53b7a6c9fd52d`는 2개 중 1개 `ok`, 없는 노드 1개 target 오류였다. 이어 실행한 성공 작업 `e17b3c08c7821b50cfd2e741b5990fa7`는 1개 `ok`, `outcome: complete`였다. 실제 화면은 먼저 `연결됨`과 `마지막 작업 일부 실패 · 2개 중 1개 항목 실패`를 함께 보였다. 성공 뒤에는 결과 줄이 비고 `현재 파일` 행이 빈 공간 없이 위로 올라왔다. 두 작업의 Ridge SVG 해시는 `dae37dc719705380fd7c5da299706889943aa4cce74312a4f166356fe223a28c`로 같았다. 두 작업 모두 결과 조회가 읽기 전용이었고 완료 뒤 폴링이 이어졌다. 검수 뒤 선택 `3:25`를 복원했다. 안정 매니페스트와 보호 파일 7개의 해시를 확인했고, 임시 등록과 실행한 서버를 정리했다.

두 번째 기록 커밋 `7e7338d`의 main CI [Test Figma Flow 46409700194](https://github.com/jonsoku-dev/figma-flow/actions/runs/46409700194)도 실패했다. 같은 단계에서 Python 1,752개(6개 건너뜀)와 `finalize_*.py` 75개는 통과했다. 이어서 실행한 나머지 Node 제품군 504개 중 `tests/test_workspace_host.cjs:126`의 1개가 `ReferenceError: workspaceRelayResultDetail is not defined`로 실패했다. 이 테스트는 `workspace_host.js`만 불러오는데, [호스트·뷰어 보정](patches/b770844ecb1fefef5b5053436ae0b973c69e7576.md)이 `workspace_control.js`에서 선언하는 변수를 직접 읽게 했다. 첫 CI에서는 Python 실패로 같은 단계가 먼저 끝나 Node 제품군이 실행되지 않았다. 실제 플러그인 런타임은 제어 계층을 호스트보다 먼저 합치므로 설치된 패널의 동작은 바뀌지 않았다. 같은 커밋의 Patch knowledge와 Reference distribution guard는 성공했다. [두 번째 CI 실패 기록](patches/7e7338d22633e5012102ecc1d16a4e4d65270419.md)

수정 커밋 `3f27053`은 테스트를 바꾸지 않고 호스트가 이 변수를 인접한 제어 계층 상태처럼 `typeof`로 읽게 했다. 같은 테스트 파일(blob `181119f690`)의 이름 지정 테스트는 `7e7338d`에서 실패하고 `3f27053`에서 통과했다. 이 결과를 macOS Node 26.13.0과 Linux 컨테이너에서 각각 확인했다. macOS에서는 테스트 파일 32개와 나머지 Node 제품군 504개(503개 통과, 1개 건너뜀)도 통과했다. 1.2.1 릴리스 게이트에 이 이름 지정 테스트, 테스트 파일 전체와 hosted Node 단계를 추가했다. 이 수정의 hosted main CI는 이 기록 시점에 실행되지 않았다. [호스트 단독 로드 수정](patches/3f270536aa6f8a64a2890d7835796456df5a2505.md)

`3f27053`의 Git 아카이브로 실제 Figma Desktop을 다시 검수했다. 등록 뷰어는 준비한 런타임(`e57660ad06db984daf63ddf047a8b3ad5d9fdea464c10f335c09b3573b5064e0`, generation `b6dc5234a4dd4c49bfeb932dc9bb28d1`)을 보고했다. 같은 고정 파일에서 읽기 전용 일부 실패 작업 `150bda637542f6814756ea12dd21a6b8`(2개 중 1개 `ok`, `outcome: partial`)와 성공 작업 `118e376b800b8e4fa855556303477c44`(1개 `ok`, `outcome: complete`)를 실행했다. 새 화면 캡처에서 실패 수가 먼저 보였고 성공 뒤 사라졌다. 두 작업의 Ridge SVG 해시는 `dae37dc719705380fd7c5da299706889943aa4cce74312a4f166356fe223a28c`로 이전 검수와 같았다. 선택한 Checkboxes는 유지됐고 캔버스 편집은 없었다. 보호 파일 7개의 해시를 복원했고 실행한 서버를 종료했다.

## v1.2.0

두 플러그인 매니페스트는 1.2.0이며, 이 Wiki의 최종 제품 기준은 `3e581266d47877719fd1d32b1caa7a4594c0cb11`이다. `v1.2.0` 태그, 공개 ZIP, 배포 설치본은 미검증이다. [버전 준비](patches/d0055f6d1040d294835c30913e49e75adf9a4aa2.md) · [Git 카탈로그](catalog.json)

등록된 Design 작업의 에셋 교환은 지정 노드의 네 형식 내보내기, 게시 컴포넌트와 로컬 파일 배치, 선택한 로컬 파일의 검토·갱신을 제공한다. 실제 Desktop에서 최종 1.2.0 패널을 열었을 때 Figma 창 제목에 제품명이 한 번만 보였고, 본문에는 요청 대기와 연결 상태가 표시됐다. 고정한 빌드에서 같은 인스턴스를 Error selected로 교체하고 포커스 표시를 끈 뒤 BOOLEAN 값과 새 SVG의 색·체크 모양을 읽었다. 두 카드가 45초 안에 SVG를 반환했고 로컬 브라우저에서 연 두 SVG의 SHA-256은 각 영수증과 일치했다. [이전 Desktop 왕복](patches/94dabdfc3f349e0e9a89a9d3066cc1516b7bd207.md) · [최종 Desktop 관찰](../asset-exchange.md)

최초 main CI는 정적 API 참조 기준선이 오래되어 실패했다. 공식 TypeScript 5.9.3으로 재생성한 뒤 1,382개 선언 감사가 통과했다. 수신자를 확정할 수 없는 이름 참조로 바뀐 정적 분류는 정확히 17개이며 구현 및 런타임 인수 판정 승격은 0건이다. [최종 소스 패치](patches/3e581266d47877719fd1d32b1caa7a4594c0cb11.md)

## v1.1.2

1.1.1을 게시할 때 같은 커밋으로 만든 로컬 ZIP과 CI ZIP의 파일 내용과 권한은 일치했지만 항목의 DOS 시각이 달라 SHA-256이 달랐다. 1.1.2에서는 패키징 도구가 Git 아카이브 자식 프로세스의 시간대를 UTC로 지정한다. [배포 절차](../../CONTRIBUTING.md#버전과-github-release)와 [UTC·일본 시간대 회귀 검사](../../tests/test_major_release.py)에서 재현할 수 있다.

## v1.1.1

macOS 호스트에서 로컬 제어 서버를 시작할 때 시스템 역방향 DNS 조회가 지연되면 기존 20초 준비 검사가 실패했다. 호스트는 이제 주소를 숫자 루프백에 바인딩하고 준비 요청에 현재 구현 지문을 반환한다. 인증 방식과 접속 주소는 같다. [macOS 재현](https://github.com/jonsoku-dev/figma-flow/actions/runs/46141545656) · [회귀 검사](../../tests/test_control_loopback_startup.py)

## v1.1.0

태그는 `3a58cac5e37bfbf647c494515e62a1069b22bc51`에 보존했다. macOS 제품 검사의 준비 시간 초과로 이 버전의 GitHub Release는 초안에 두고 1.1.1에서 원인을 수정했다.

최종 RC3는 [release 프로필의 독립 패키지 import](patches/150aeeb1fc28b14fec5af09af0b6351f1b709f74.md)를 복구했다.

[명명된 Node 계약 검사](patches/319ccb58a5ecd7725a855d4e579513f35624025a.md)를 포함해 네 직접 경로의 새 설정·정리를 확인했다.

RC3에는 [세 직접 검증 진입점의 설정 격리](patches/0e01fe1ded1cdcd3623a5bcba905027d9c953b1b.md)도 포함된다.

세 번째 로컬 후보는 [PC 영구 등록·기본값 선택과 테스트 격리](patches/a49dd1d1b5794a295aa7e71a3983c5777adc5dc5.md)를 반영한다.

최종 RC2는 [RC1의 누락된 활성 요청 인계](patches/44ffbe810f042ed5b2b0cc31a88a2732df2b6883.md)와 기존 슬롯 검사의 직접 인수 간선을 포함한다.

두 번째 로컬 후보는 [다중 파일 큐의 용량·영수증·관측 상태](patches/d2035bc66468b51fef14f8e1c7902391cc0a41fa.md)를 보강했다.

로컬 후보에 [설정과 등록의 동시 쓰기 보존](patches/e34a0b87f2c9b44a6d6f90a79fea37c362731ba3.md) 및 [고정 TypeScript의 API 정적 결과](patches/97f1e29baba2695995705b8001115f774d31214a.md)를 포함한다.

로컬 RC는 중복 요청·오래된 revision·불확실한 쓰기를 구분해 복구 절차를 안내한다. [실제 후보 검수와 수정](patches/38305137a3623b70efc287b6d9c1fdc3d6197751.md).

릴리스 준비 기준 커밋은 `05702e2af217bfb10a57c0f44a7462aada242c43`(`plugin.json`·`.codex-plugin/plugin.json` `1.1.0`)이며, 핵심 기능 변경은 `375988904b40854a90adf8ef9c654beb4e6faa5c`(SSoT 하드코딩 스캐너·설정 연속성·선택형 메트릭)과 `06976347ca2b75b089c99c50d40b30b153d709ff`(멀티탭 동시 연결·제어 및 패널 오프라인 진단·가이드 통합)에 포함된다. 선행 `1.0.0` 이후 패널 재검증·변경 추적 개선 커밋(`e2c2ab6071bc7513d3b22b472b607b57054e6bcb`~`3e003a5152d6a6cb3b236c3eef2cb644beeef179`)도 함께 `1.1.0`에 수록한다.

- **멀티탭 동시 제어**: `tools/figma_control.py`에 `sessions` 부명령과 `--file-key`·`--session-id` 타기팅을 도입하고, `active.json`(`by_file`/`active_for_file`) 및 `RELAY_STATES`(`sessions`/`active_by_session`), `result()`, `note_native_started()`를 파일·세션 스코프로 분리했다. `setup-status`는 `connected_session_count`와 `connected_sessions`를 보고한다.
- **패널 오프라인 원인 진단·가이드 통합**: `figma-bridge/workspace_control.js`·`workspace_host.js`·`locales/relay.json`·`panel-ui/src/RelayViewer.jsx`·`useRelaySnapshot.js`가 `missing-control-config`, `file-key-unavailable`, `stale-runtime`, `server-unreachable` 원인을 구분해 표시하며, 접기 영역 안에 `플러그인 ID · 제어 포트 · 세대`를 노출한다. `docs/guide.md`에 `#quickstart-lifecycle` 1회 설정·세션·멀티탭 통합 안내를 추가하고 `skills/figma-plugin-setup/SKILL.md`, `specs/codex-relay/spec.md`, `README.md`를 동기화했다.
- **SSoT·설정 연속성·선택형 메트릭**: `tools/ssot_scan.py`(`entries: {}`, 0건 기준선)와 공용 모듈(`local_endpoint.py`, `schema_ids.py`, `runtime_limits.py`, `private_io.py`)을 `maintenance.py check`에 통합했고, `~/.config/figma-flow/workspaces.json` 레지스트리와 `setup-status`·`enable --refresh` 중복 방지로 세션 재설정을 없앴으며, 기본 비활성(`NullRecorder`) 양방향 메트릭(`tools/metrics/`, `figma_control.py metrics`)을 추가했다.
- **릴리스 정책·검증**: `v1.0.0`의 동일 메이저 `1` 계열 마이너 릴리스이므로 `tools/major_release.py --if-major` 기준 `majorTransition` 대상에 해당하지 않는다. 기능 커밋 시점 전체 Node `tests/*.cjs` `498`건 중 `497`건 통과(`1`건 skipped, `0`건 실패), 전체 Python `unittest` `1,673`건 실행(`13`건 skipped, `0`건 실패), 매니페스트 갱신 후 `graph_governance.py verify --base origin/main` 9/9 통과, `ssot_scan.py summary`(`findings: 0`), `maintenance.py check`, 패널·가이드 계약 검사를 확인했다. 태그 `v1.1.0` 패키징·SHA-256 검증·GitHub Release 발행 및 원격 CI 실행은 이 문서 커밋 뒤 이어서 수행하며, 실제 Figma Desktop 다중 탭 수동 조작 인수는 자동 검증 범위와 구분한다.

[1.1.0 변경 기록](../../CHANGELOG.md) · [멀티탭·패널 진단 패치](patches/06976347ca2b75b089c99c50d40b30b153d709ff.md) · [SSoT·연속성·메트릭 패치](patches/375988904b40854a90adf8ef9c654beb4e6faa5c.md) · [실행 기록](verification.md)

## v1.0.0

최종 버전 태그의 소스는 `6e7b2174eac971cf8fb391edabeaee07866a83a7`이다. 배포 파일 2,573개와 영역 16개를 확인해 차단 0건이었다. ZIP SHA-256은 `d7abe3200c970b24176c7761a3af01089c6c0c891ddd26f98707941cc9250c4b`이며 GitHub 러너에서 검사한 아카이브와 모든 파일 경로 및 파일 바이트가 영역별 지문에서 일치한다. [Patch knowledge](https://github.com/jonsoku-dev/figma-flow/actions/runs/45091119582) · [Reference distribution guard](https://github.com/jonsoku-dev/figma-flow/actions/runs/45091119612) · [Test Figma Flow](https://github.com/jonsoku-dev/figma-flow/actions/runs/45091119637)

초기 후보 `233cc2a408e8e1d7699354ad684e8f08bd7109cc`는 로컬에서 파일 2,549개 및 차단 0건으로 ZIP SHA-256 `890953ba50757f03e5487e2ed65f0a94601215440801ff4b10003d7d87831512`를 생성했다. 이 후보는 GitHub 아카이브 검사에서 차단 3건을 관찰해 공개 태그를 만들지 않았다. 로컬의 임시 태그를 회수하고 원격 검증 환경을 교정했다.

Codex에서 요청·승인·프로필·작업·결과를 관리하고 Figma Design에서 검증된 로컬 중계 경로와 뷰어를 사용한다. 그래프 입력 경계, 배포 파일 소유 권한, 컴파일한 패널과 기록된 실행 증거를 검증한다. 이전 0.x 등록 작업공간은 같은 ID·준비 작업 키를 확인하고 [업그레이드 절차](../../skills/figma-plugin-setup/SKILL.md)에 따른다.

예제의 MySQL 8.4 전환은 기존 서버에서 임시 검증 스키마와 계정으로 인수했다. 애플리케이션 테스트 61건, 마지막 좌석의 확정/대기 분리, 제한 계정의 보호 접근 거절을 관찰했다. 새 MySQL 스키마의 설치를 대상으로 하며 운영 자료의 이전은 별도다.

[1.0.0 변경 기록](../../CHANGELOG.md) · [배포 절차](../../CONTRIBUTING.md#major-ssot) · [실행 기록](verification.md)

## 미출시 · 선택 한도와 메이저 검토 근거

제품 버전 0.36.0에서 1.0.0 후보를 검사했다. 배포 설정 15개와 요구사항·명세 50개의 파일 소유권과 실행 근거를 아카이브에서 대조했다. 해당 소스 시점의 필수 차단은 10건에서 8건으로 줄었다. 별도 저장소에서 버전을 실제로 1.0.0으로 바꾸고 로컬 태그에서 패키징을 실행했으며 ZIP 생성이 차단됐다. 버전 변경은 매니페스트 지문도 바꾸므로 실제 후보에는 그 지문에 맞는 재검토가 필요하다.

선택 한도를 격리된 작업공간에서 2개로 바꿔 네이티브 호스트와 Codex가 같은 기준을 적용하는지 확인했다. Chromium에서는 컴파일된 패널 여섯 화면을 합성 호스트 메시지로 구동했다. 실제 등록 플러그인의 서명된 읽기 결과는 기존 Figma Design 파일의 기준 바이트와 일치했다. 패널 고유 치수와 로컬 도메인 값, 레시피의 디자인 값, 스킬의 일부 실기 절차는 부분 검토로 남아 있다. API 선언의 소스 참조 갱신은 런타임 인수와 구분한다. [제품 패치](patches/bb486531acd4c7635b12cbd0962f3d261f96b311.md) · [패널](../../release/reviews/panel-partial.json) · [라이브러리](../../release/reviews/libraries-partial.json) · [스킬](../../release/reviews/skills-partial.json)

검증 중 첫 브라우저 실행에서 부분 읽기 요약의 번역 함수 누락을 확인해 수정했다. 별도 Python 재실행에서 테스트 공유 fixture의 경로 누락으로 9개가 실패했고, 저장소 테스트 경로로 다시 실행해 51개가 통과했다. 최종 관련 통합 검사 161개와 Node 검사 465개가 통과했고 Node 검사 1개는 건너뛰었다. 한도 2로 다시 빌드한 Chromium 화면은 세 개의 선택 항목을 받아 두 행을 표시했다.

## 미출시 · 메이저 버전의 그래프·하드코딩 조건

기능 그래프 13개를 등록 목록과 대조하고, 파일 소유 범위는 실제 Git 배포 아카이브에서 계산했다. 동일한 Git blob의 회귀 검사를 실행해 원본 정책이 누락된 경우 기준 커밋에서는 네이티브 진입을 허용하던 실패, 수정 커밋에서는 거절하며 정책이 있는 읽기는 여전히 허용하는 결과를 확인했다. 등록 뷰어와 독립 패널의 렌더러 목록을 같은 뷰 그래프에서 얻는다. 공통·릴레이 토큰은 디자인 그래프가 소유하며 임시 위치에서 생성한 JS·CSS·법적 고지를 원본 배포 바이트와 대조했다.

제품 소스 커밋의 1,892개 배포 파일은 등록 영역에 분류됐다. 격리된 테스트 저장소에서만 버전을 1.0.0으로 바꿔 태그 패키징을 실행했다. 전체 하드코딩 검토 근거가 없는 배포 설정, 실행 도구, Design 호스트, 패널 원본, 라이브러리, 스킬, 앱, 예제, 기능 명세, 가이드 등 10개 영역이 남아 종료 코드 1이었고 ZIP이 만들어지지 않았다. 기존 규약과 다른 그래프 관계 117개는 구조 누락과 별도로 참고 항목에 남았다. 0.36.0 테스트 아카이브는 기존 경로 검사도 통과했다. 같은 작업공간의 준비 작업 108개와 revision을 보존한 상태에서 실제 Figma Design의 예약 버튼을 다시 읽었다. 정본 graph 해시와 5,676바이트 읽기 결과가 기존 기준과 일치했다. 이 작업은 메이저 버전 승인 또는 원격 발행을 포함하지 않는다. [배포 절차](../../CONTRIBUTING.md#major-ssot) · [검증 조건과 한계](patches/27aaddabedd9a46d617c47b464df3a9332e6f1ea.md)

## 미출시 · Figma 직접 편집 감지와 Codex 대화 재개

검증 사본의 버튼 불투명도 100%→92%→100% 편집에서 입력 확정 후 약 0.57초와 0.56초에 변경 기록을 관찰했다. 첫 시도는 이벤트와 큐 접수 후 검증 도중 서버·CLI 소스가 바뀌어 자동 상세 읽기가 실패했다. 같은 서버와 CLI로 다시 읽어 92%를 확인했고 복원 이벤트에서는 100%를 자동으로 읽었다. 적용한 실제 사용자 원본 변경은 없다. 현재 실행 중인 대화에 큐를 넣은 결과와 유휴 검증 대화가 로컬 앱 서버를 통해 새 턴을 마쳐 확인 응답을 보낸 결과를 별도로 기록했다. 이 시간은 이번 기기에서의 관찰값이다.

두 브라우저 폭에서 뷰어 아이콘 중심과 텍스트의 시작 픽셀을 측정했다. 지정한 행끼리의 편차는 두 폭 모두 0px였다. 기본 CSS 상자 비교와 해시는 유지한다. 그래프 자동 적용은 깨끗한 매핑·파일 해시·실제 노드 변경을 충족한 경우로 제한하며 동시 로컬 편집과 수신 공백은 검토 대상으로 남긴다. [소스 및 검증](patches/35ce92863e8977aa18969133b24b715d145f405a.md)

## 미출시 · 화면 정렬 검사

Codex가 로컬 웹 화면에서 명시한 기준, 축, 가장자리와 의도한 간격을 읽고 화면 폭별 수치와 기준선 이미지를 저장한다. 전후 비교는 같은 규칙·화면 경로·브라우저·폭을 대조한다. 320px와 400px에서 등록 뷰어의 헤더·본문·표 왼쪽 편차는 수정 전 각각 1px와 2px였고 수정 후 두 폭 모두 0px였다. 표의 헤더와 각 행도 같은 선에 위치했다. 같은 회귀 검사와 브라우저 드라이버를 고정해 기준 커밋에서는 기대한 정렬 단언이 실패하고 수정 커밋에서는 통과하는 것을 재실행했다. 검토용 앱을 390px와 1280px로 실행해 제목·설명과 패키지 열의 정렬을 확인했다.

실제 Figma Design에서 예약 버튼의 기준 컴포넌트와 두 인스턴스를 기존 작업으로 읽었다. 왼쪽 편차는 두 쌍 모두 0px였으며 사용자가 선택한 노드와 기존 준비 작업 108개의 상태를 보존했다. 캔버스에 기준선 도형을 만들지 않는다. 광학적 보정은 측정 목적과 수용 기준을 정한 뒤 검토한다. [기능 및 한계](patches/a88ced28d85ff9a2483efc2db8954d6f75509a8b.md)

## 미출시 · Codex 작업과 TanStack 선택 표

기존 패널의 요청 입력, 선택 정보, 실행 옵션, 기기·서버 이력, 에셋·진단 내보내기를 Codex 경로와 대조했다. 새 복사본을 요청한 가져오기는 실제 새 페이지의 결과를 확인한다. 그래프 일부 적용에는 계획 해시와 행 ID를 함께 전달한다. 이 옵션을 지원하지 않는 작업에 일부 적용을 요청하면 제출을 거절한다. [전체 대조표](../../specs/codex-relay/parity-inventory.json) · [변경 상세](patches/33aff6692660a7c212e576a719dff3709cd9ae01.md)

실제 Figma Design 파일에서 Codex가 예약 버튼 두 인스턴스를 선택해 각각 165×48과 130×48의 치수를 읽었다. 기존 파일별 기기 이력 80행을 조회했고, 뷰어 언어를 한국어에서 일본어로 바꾼 뒤 원래 언어와 선택을 복원했다. 현재 세대에서 기존 작업 108개를 보존했다. 프로토타입 읽기 결과에 기록된 시작점을 명령으로 선택해 네이티브 노드 ID를 대조했다. 큰 페이지의 요약은 최초 45초 제한에서 불확실 상태가 되었으며, 여유 있는 제한으로 다시 실행해 20,421개 노드의 너비와 높이 범위를 확인했다. 실제 Figma 창에서 상세 표의 레이어 이름·유형·ID를 확인했고 Chromium에서는 다중 선택, 세션 필터, 세 언어 중 일본어 전환, 좁은 폭을 확인했다.

Codex 보고서가 native-edit 계획의 사양 대상과 변수 편집 값도 표시하도록 보완했다. [보고서 후속 변경](patches/42d1c1893bc3325c029ff36dedbe399b04b69bbe.md)

새 복사본과 일부 적용에서 전달한 옵션·거절 조건·읽기 결과는 자동 테스트로 검증했다. 이 변경의 실기에서는 사용자 원본에 새 페이지를 만들거나 그래프 변경분을 쓰지 않았다. Present 요청·링크 전달과 사용자의 실제 재생 경험은 구분하며, 유료 Dev Mode 실기는 별도다.

## 미출시 · Codex 중심 중계와 뷰어

등록한 Figma Flow는 열린 Design 파일에서 요청을 받아 처리하고 연결·파일·페이지·선택을 표시한다. 설정 확인, 작업 요청과 승인, 결과는 Codex에서 다룬다. 실제 Figma Desktop에서 예약 인스턴스를 선택하고 같은 플러그인을 다시 열었을 때 Codex가 같은 노드 ID·이름·유형을 읽었다. Codex가 파일별 로컬 선언을 일시적으로 View로 저장하자 읽기 허용·제작 제한이 보고됐다. 그 상태에서 예약 버튼의 크기·라벨·토큰을 다시 읽은 5,676바이트가 이전 기준과 일치했고, 선언을 원래 값으로 복원했다. 기존 준비 작업 108개의 내용과 버전을 대조했다. 마지막 실기에서 읽기 직후 한 차례 최신 폴링의 유효 시간이 지나 프로필 조회에 offline이 반환됐다. 후속 폴링으로 선언을 복원하고 같은 세대에서 읽기·복원을 다시 확인했다. 첫 실기에서는 Figma가 전달한 메시지를 뷰어가 버려 문맥이 비었고, 전달된 메시지와 현재 세션을 검증하도록 수정한 뒤 재실행했다.

Chromium은 배포용 빌드와 합성 Figma 메시지로 실제 뷰어 렌더링과 폴링을 확인했다. 그리드 예제의 생성·재적용·다른 프레임으로 이동한 뒤의 동일 ID는 로컬 테스트에서 확인했다. 새 예제 네 개의 등록은 로컬 검증 범위다. 유료 Dev/Inspect 실기와 청구 잔액은 이번 검증에 포함되지 않았다. [패치 상세](patches/c4b09947d122d1a7fc17db168812835bb857ec52.md) · [현재 사용 가이드](../guide.md#11-codex에서-대화-프로필-승인-결과-관리)

## 미출시 · Design 읽기와 인계

첫 실행에서 계정·파일의 관측값과 사용자의 플랜·좌석 선언을 분리한다. 같은 로컬 정책 그래프에서 화면과 실행기의 기능 판정을 얻는다. [환경 프로필 패치](patches/97d7bbb661578a32b6cb5b7b77a42771e59eeef5.md)

2026-11-22 실제 Figma Desktop에서는 사용자 식별 전 최초 저장이 세션 범위였고, 계정이 확인된 다음 View를 저장하자 같은 파일을 다시 열어도 복원됐다. 읽기 작업과 적용 버튼의 표시를 확인한 뒤 선언을 플랜·좌석 모두 모름으로 돌려놓았다. 준비 작업 108개를 보존한 최종 런타임에서 기존 토큰을 읽어 이전 정본과 바이트 단위로 일치하는지 확인했다. Chromium에서는 합성 호스트와 실제 React 빌드로 첫 실행과 Starter·Dev·Full 화면을 확인했다. 유료 Dev Mode 패널의 실행과 AI 잔액은 이 검증에 포함되지 않았다.

실제 Design 페이지에서 20,421개 노드를 자동으로 받아 예약 버튼을 인계했다. 같은 그래프에 연결된 두 문구와 배경 토큰을 확인했고, 인계 HTML의 제외 이미지 70개를 펼치기 전후에 320·390·1,365px 뷰포트의 가로 넘침이 없었다. 수정 전 같은 인계 사례에서는 390px 뷰포트의 본문이 594px까지 늘어났다. [제품 수정과 검증 범위](patches/58ef89f23123b09470f9e9a1da92cf5a0aadb0e2.md)

<a id="v0.36.0"></a>

## v0.36.0

[사용 안내](../guide.md) · [제품 헌법](../../CONSTITUTION.md) · [최종 인수 대조](../development-roadmap/FINAL_ACCEPTANCE.md) · [P0 인수 영수증](../next-roadmap/p0-reference-acceptance.md) · [P1 인수 영수증](../next-roadmap/p1-acceptance.md) · [P2 1차 실행 계약](../next-roadmap/p2-wave1-acceptance.md).

**통합 소스 커밋과 버전 범위.** 베이스 `261ad77e4b60527cbdd81ae422f516f184464128` 위의 [310f657](patches/310f6573b4c60a78a4da0099c0f91976430323da.md) (`plugin.json`, `.codex-plugin/plugin.json`을 `0.36.0`으로 올리고 `README.md`, `docs/guide.md`, `FINAL_ACCEPTANCE.md` 정렬)과 [20495da](patches/20495dadbee1a437cfae5d8ca2cf9c8fbe88c42c.md) (`README.md`, `docs/guide.md`, `FINAL_ACCEPTANCE.md`의 Design 프레젠테이션 범위 문구 보정)가 `main`에 FF·push됐다. 이 버전은 이미 검증된 P0, P1(NF-01·NF-03), P2 1차 성과를 하나의 `0.36.0` 후보로 묶으며, 기록 시점 `inventory --ref 20495dadbee1a437cfae5d8ca2cf9c8fbe88c42c`의 최신 태그는 아직 `v0.35.0`([2f7e901](patches/2f7e901355faf6a02f4e1b9e3300d608b024ace2.md))이다. `v0.36.0` 태그는 최종 기록 게시 후손 커밋을 가리키므로 존재하지 않는 태그 ref나 릴리스 URL을 미리 적지 않는다.

**검증·미검증 경계와 보존 한계.** 베이스 `261ad77e4b60527cbdd81ae422f516f184464128`에서는 CI 3개 워크플로(`Test Figma Flow` `43635969300`, `Patch knowledge` `43635969439`, `Reference distribution guard` `43635969323`)가 기존 비공개/선택 fixture skip 3건과 함께 통과했다. 소스 `20495dadbee1a437cfae5d8ca2cf9c8fbe88c42c`에서는 대상 Python 136건, Node 버전/패널 16건, `skill_dependencies.py --check`, `reference_distribution_guard.py --ref HEAD` 및 아카이브 ZIP dry-run이 통과했다. root의 `20495da` staged native 읽기·보존 검증에서 실제 로드 런타임 `0.36.0`(`implementation` `6680df9dedc23ef9e08ba01695497de91a6bf87f3fc5cf71398223393f2a2dad`, `generation` `a4e1da17047842a9b427be11dd520c6c`) 일치와 `--focus-page` 명시 서명 범위(`p2-owned-gates-desktop` 406노드, `p2-owned-gates-mobile` 277노드, `p2-owned-graph-review` 911노드, `p1-native-family-proof` 108노드 exact `ok`), 그리고 카탈로그 108개 작업의 key·범위·입력 무결성 보존(`stable_semantic_fields: true`)을 확인했다. 다만 CUA nativepipe 실행이 실패해 새 시각 스크린샷·reopen 주장은 하지 않으며 구현이 동일한 기존 UI 시각 근거만 유지한다. 게시된 태그 `v0.36.0` 클린 설치와 최종 CI 통과는 아직 대기 중이다. `docs/next-roadmap/backlog.graph.json`의 `p2-faq-mobile-keyboard`, `p2-complex-render-fidelity`, `p2-incremental-native-read`는 계속 `proposed` 상태로 유지한다. Design-only(`editorType: ["figma"]`) 경계는 FigJam·Slides·Buzz·Make·Weave·Sites를 제외하며 Design Dev Mode 인계와 Design 파일 내 프로토타입 프레젠테이션은 범위 안에 둔다. 기존 `0.35.0` FAQ·P0 프레젠테이션 재생 증명은 유지하되 P2에서 새 재생 주장이나 확장 범위는 추가하지 않으며, 원격 클라우드 자동 동기화·실물 물리 기기·공개 DNS/TLS·사람의 창작 품질/production admission은 계속 범위 밖이다.

<a id="p2-wave1-records"></a>

### P2 1차: 권리 정리 fixture와 fresh-read 성능 기준선

기준 태그 `v0.35.0`과 플러그인 매니페스트 버전은 바꾸지 않았다. 기록 기준은 `8a7ed888276d3bdb885d437e3b019603fe02c5c3`이다. 그래프에서 `p2-rights-cleared-fixture`와 `p2-read-performance-baseline`은 `verified`다. 후속 `p2-faq-mobile-keyboard`, `p2-complex-render-fidelity`, `p2-incremental-native-read`는 `proposed`다. 이 절은 P2 전체 완료를 뜻하지 않는다.

- **실행 계약**: 착수와 `in-progress` 불변식([b2c998d](patches/b2c998d6f58d8deb59803db42069824d663ceb34.md)), 독립 검토 정렬([1214f48](patches/1214f4848619f09cb1f625c5b3486ea71bc54aa1.md)), 권리 근거와 측정 경계([8ab0a18](patches/8ab0a18ebdec469177cd0fdf06692f5bc1560edb.md)), 선택 flag 계측 소유([888ea89](patches/888ea89862783e550d0ff5e772bef1d98ce71858.md)), full discovery 단일 workload([bb44379](patches/bb443799f1e91b44f68c4dafc430ac27fb685514.md)), dirty 소스·범위 불일치 거절([3eab9ee](patches/3eab9ee7f5e8399b852c3304ca285ca0b252c73b.md)), fixture 서빙 경계([629e985](patches/629e9852ef3a2921f052b6298f00f72a7b749c21.md)), reader blob 핀과 본문 동일 범위 분리([cc676a7](patches/cc676a77849197f90d6f7a57a9aff5e366fa5658.md)), 신규·기존 경로 소유 분리([2c7c292](patches/2c7c2928119a080d84270a3a27c635fc5ded4c99.md)). [실행 계약](../next-roadmap/p2-wave1-acceptance.md).
- **측정 구현**: NF-02 측정 부록([8e3bb31](patches/8e3bb31a9f77a4dac72124f2556c532345c6188d.md)), 선택 측정 task([10e221f](patches/10e221f8fed97c5d5aa6416539d057b1d4aaebf1.md)), 러너와 증거 경계([5d068b0](patches/5d068b010d5fb53147a15913efbd458737eb8281.md)), 진단 요구 검사([9c4e787](patches/9c4e7872c29fd70716b8f87da30f9f09aef8cd3f.md))와 수정([a5e4a09](patches/a5e4a098726872e9953e92da36065f4789f22811.md)), sandbox 전역 부재 검사([24f34f9](patches/24f34f980703e76398d8c758052adccaed92d845.md))와 `utf8JsonBytes` 수정([3b3fa8f](patches/3b3fa8f0d986ee3d2b8dae1d37b2a7e2f377965e.md)). `readNativeSemantics` 본문은 `9962afa`와 같다.
- **생성물**: static API coverage baseline을 공식 generator로 갱신했다([954f198](patches/954f1985531a0b73c80db76ecff393b73ca658eb.md), [9669bc5](patches/9669bc53007b544dc7ca49d6760e59786dd52f1a.md)). recipe helper와 fixture 변경은 생성물 diff를 만들지 않았다.
- **기준선 인수** ([ac02ac4](patches/ac02ac4a7d5b5533cc34263571fad4e35202c7d0.md)): root 실기 live-002, 소스 `3b3fa8f`, full discovery 1개 페이지·108개 노드. default 5/5, timed 5/5, 진단 1/1, content hash 1개. 기본 end-to-end median 976.19 ms(512.39–1,129.87), timed reader median 80 ms, queue median 627.55 ms(timed). 독립 검토가 저장 샘플 11건을 다시 계산했다. coverage `null`, unavailable 1,964. 관측 병목은 poll queue라서 `p2-incremental-native-read`는 시작하지 않는다.
- **fixture**: 자체 저작 MIT production workspace와 허용 목록·digest·loopback 서빙 검사([61b895d](patches/61b895d79165ea69a191b5e9fa8293cfc0539a93.md)), disclosure·rail 규칙의 그래프 계약화([13551ac](patches/13551acbd622510721c128bcfea14f5be1c78d6c.md)).
- **fixture 인수** ([8a7ed88](patches/8a7ed888276d3bdb885d437e3b019603fe02c5c3.md)): 소스 `13551ac`. 최종 브라우저 렌더 12개, 요청 8건·외부 0건·console 오류 0건. disclosure 캡처 viewport마다 3개 상태·6개 전이·7회 클릭. native 화면 6개와 클릭 연결 12개 `current`, 그래프 review 노드 19개·edge 37개 `current`. 수동 글꼴 편집 18→19→18에서 직렬화된 9개 속성 복원, `relativeTransform`은 미관측. 참고 ZIP·보존 사본·Git bundle·원격 태그 보존, 배포 가드 `clear`.
- **거절·정정 이력**: live-001은 진단 회차의 `proxy: inconsistent get` 실패를 러너가 막지 못한 거짓 양성이라 거절했다. diagnostic v2는 Figma sandbox의 `TextEncoder` 부재로 실패했다. fixture receipt의 수동 편집 속성 수는 통합 전에 10에서 9로 고쳤다. 원본은 비공개 증거로 보존한다.
- **보존**: 기존 작업 정의 101개와 P1 native component family 상태, 원본 release asset 백업 50개, release 25개의 metadata·asset이 바뀌지 않았다.
- **한계**: 로드된 편집기 상태만 관측했고 cloud 동기화는 검증하지 않았다. 속도 향상, summary 성능, 캐시 효과, 대형 문서 동작, pixel 일치, FAQ 전체 키보드, 복합 렌더 fidelity, 법률 검토를 주장하지 않는다. 공식 Figma MCP와 hook은 쓰지 않았다. 앞선 Wiki 기록 [9c183e7](patches/9c183e7eec9d6be732529a86a061fd70a378e98a.md)과 출처 정정 [9962afa](patches/9962afa5d201fa1b299340aed813968aa6d07fcf.md) 페이지도 이번에 작성했다.

<a id="p1-design-acceptance"></a>

### P1 컴포넌트 계열(NF-01) 및 원인 이력 상세(NF-03)

기준 태그 `v0.35.0`과 플러그인 매니페스트 버전은 바꾸지 않았다. 최종 제품 소스는 `e6f4fd848a11cd292d9f8d9f50dad54ccb53ea10`, 그래프·영수증 기준은 `452acf1302bdc37269a31977773a7f277e45d212`이다. 런타임 버전 문자열 대신 이 코드 SHA를 인수 기준으로 쓴다.

- **공개 인수 영수증과 상태**: [P1 인수 영수증](../next-roadmap/p1-acceptance.md) · [로드맵 그래프](../next-roadmap/backlog.graph.json) · [NF-01 설계서](../next-roadmap/NF-01-component-families.md) · [NF-03 설계서](../next-roadmap/NF-03-causal-history.md). 그래프에서 `p1-causal-review-history`와 `p1-native-component-families`가 `verified`다.
- **NF-03 원인 이력 상세**: 읽기 전용 정확-범위 상세 투영([3e7b44c](patches/3e7b44cc9903b3bfc753b77797e96c2c831dcd5b.md), [e7b1efb](patches/e7b1efbda8fcbe78bec9aa77d480daa0438c1039.md)), 브리지 범위 중계([ce1bc7d](patches/ce1bc7d2988a7247f61cbf8fd827ed0278e0964d.md)), History 패널 상세·키보드 복귀([016a777](patches/016a777e0bc582414c2062a122dfae553851eefc.md)), 설계서 정렬([4e2539e](patches/4e2539eb137242bff971a8e133a7c9325078c803.md)), 영수증([bf65bf0](patches/bf65bf084304acebeb59b5d7d8aff8383d2f31e7.md)). 실기에서 FRAME 대상 첫 시도는 캔버스 변경 없이 거절됐고, 자체 `MAIN` 컴포넌트의 같은 태스크 두 리비전(`borderRadius` `0→8→16`) diff, 선행 링크·백스택, 페이지 전환 무효화, `Enter`/`Back` 포커스 복귀, 정본 요청·영수증 `1,226`개 무변경을 확인했다. 패널 Gate C는 `cfc7fbd` 런타임 세대에서, `e6f4fd8`에서는 HTTP 프로브(`200`, `16`행, 인증 누락 `403`, `404`/`409`, 유출 0건)로 재확인했다. `e6f4fd8` 위 수동 패널 재클릭은 하지 않았다. 처음 영수증의 `401` 표기는 [fac5f7a](patches/fac5f7a4caae31e11223e3bd82e5687b23cea1bd.md)에서 `403`으로 정정했다.
- **NF-01 컴포넌트 계열**: 정본 6패밀리 컴파일러와 비교기([ad26c90](patches/ad26c908c5db034ef58d253e4c125df3e2afe469.md)), 앱 매핑과 자체 예제([13c36f8](patches/13c36f870bcca606cde9ba15a5cb238e2c3cc9b6.md), [b402782](patches/b40278221d8c023249462cd628edbdc51c0b041f.md), [baac57e](patches/baac57eb1582698d4cdfef2cbf63b2c34d3ba9fd.md)), 플러그인 속성 작성([cfc7fbd](patches/cfc7fbd1a2867d2665c29e9eaa066b4b18eac254.md)), 선택적 CAS 동기화([fd1a9d2](patches/fd1a9d28551e9101fa5f5bc1e0d42570b385aa31.md)), 시맨틱 워크벤치([709f110](patches/709f11042d3aa621dd47a064168828f6aa4f828d.md), [f9ba897](patches/f9ba8978d04dcee8164d9f8f78b4f942fcbadd3d.md)), 범위 고정 provision([8af6db4](patches/8af6db43123e03bdf6b28456944243cf487da3fd.md)), 레시피·API baseline([3f0bc4f](patches/3f0bc4f289ccc055191e57bf20b32df534506371.md), [22995b1](patches/22995b1f3658295729ddacb0c55320110a08c999.md), [a7378b8](patches/a7378b827b74e34a6a1129f4c172303242ec73ed.md)), 영수증([c208a3f](patches/c208a3f3cd8d83266f50b27b7534e9d4274ef900.md)). 첫 실기 적용은 중복 표시명 충돌로 실패해 잔여 소유 노드 0으로 롤백됐고 기존 `MAIN` radius16은 그대로였다. 수정 뒤 `6`세트·`19`변형·`8`인스턴스(`108`노드), 수동 `TEXT`/`BOOLEAN`/`INSTANCE_SWAP` 편집과 `(60, 48)` 이동이 반복 적용 뒤에도 보존됐고, 나머지 인스턴스 `7`개와 기존 컴포넌트는 바뀌지 않았다. `main` `a7378b8` 재컴파일 반복 적용과 `e6f4fd8` 실시간 읽기가 같은 결과를 냈다.
- **중복·정규화 키 수리와 공개 재현 대응**: 실패 분류([63b3555](patches/63b355586fdd2cc9df5c7324980d490d393b543c.md)), 고정 회귀 검사([578ffc3](patches/578ffc3c51ae6e9664f03c6f71ae3d1c18a922ec.md)), 수정([974b5de](patches/974b5de74bc99d645926afd5595f21f155356203.md)). 비공개 개선 gate(`437aa0485e85dd2e2dcef621f570847317759b63` → `3e3f4e42b884cb64cc32c9d9f5d9173ec8bbb550`, `NODE-REPAIR-RC` 12/12 + Python adapter를 거친 `PY-REPAIR-RC` 1/1)의 ref는 공개 clone에서 바로 checkout할 수 없다. 공개 재현은 `578ffc3` → `974b5de`로 한다. `figma-bridge/code.js`, `figma-bridge/semantic_components.js`, `tests/test_property_repair_regression.cjs`가 각각 비공개 base/target과 byte 동일함을 root가 검증했고, 고정 검사 blob은 `70d47f890d8865a8bce9d2713d91533a990e00f0`이다. 공개 재현 명령은 `node --test tests/test_property_repair_regression.cjs`이며, 이는 비공개 gate 실행이 아닌 공개 Node 회귀 재현이다.
- **Python readback 비교기와 checker pin**: 고정 언어 간 검사([f88643b](patches/f88643bcb99f060f1f9af09e618bc3491c5e8f02.md))와 비교기 수정([e6f4fd8](patches/e6f4fd848a11cd292d9f8d9f50dad54ccb53ea10.md)). 공식 gate(`f88643b` → `e6f4fd8`, scope `tools/figma_bridge.py`, `READBACK-KEY`)는 base `rc=1`(`Lists differ` 2건) → target `rc=0`(3개 통과)이며 checker는 `tools/patch_knowledge_check.py` blob `1b8ff502f08a8edd61c599afdf504943df46d9f1`이다. 앞선 시도는 디스크 부족(`No space left on device`)으로 실행 실패했고 로그를 보존한다. 이후 격리 재시도가 통과했다.
- **CI와 skip 경계**: `e6f4fd8` CI Run `43599181267` 성공([5355e61](patches/5355e61fb65f3c1a47f9cfbccdd26f71ec6a9979.md)). Python 1,320개(skip 2: 비공개 regression layout 부재, 선택 operator native 증거 미제공), `finalize_*.py` 75개, `apps/little-hands/design` 28개, `examples/native-direction-review` 2개, Node 419개 중 418 pass·1 skip(격리 checkout의 저장 프로젝트 증거 부재). P1 집중 suite는 skip 없이 실행됐다.
- **자체 예제 브라우저 근거**: `examples/owned-component-families/` 로컬 loopback 화면에서 label 포커스, checkbox, radio 형제 상태와 `ArrowUp`, 표 `Enter`·`caption`·`th` 헤더, 비활성 필드, 미선언 동작 보존을 확인했고 외부 요청·콘솔 오류는 없었다([452acf1](patches/452acf1302bdc37269a31977773a7f277e45d212.md)). 외부 사이트 범위는 주장하지 않는다.
- **한계**: 공식 Figma MCP는 쓰지 않았고 클라우드 동기화는 보장하지 않는다. API coverage(`664`/`70`/`648`, 합계 `1,382`)는 정적 출현 기록이며 `implementation`·`runtime_acceptance`는 `unverified`다. NF-01 6패밀리 워크벤치 밖의 legacy `metadata`와 별도 3패밀리 helper 경로는 범위 밖이다. P0 Wiki 기록 커밋은 [cd47893](patches/cd4789321dafb40a82277fd1185a3462318f7748.md)이다.

<a id="p0-reference-safety"></a>

### P0 기준 자료 보호·자체 입력·로드맵 그래프

기준 태그 `v0.35.0`은 변경하지 않으며, 배포 전 미배포 묶음으로 P0 기준 자료 배포 가드, 자체 웹·Design 기준 입력, 로드맵 그래프 및 API 분류, 공개 인수 영수증을 기록했다.

- **공개 인수 영수증 및 범위**: [P0 인수 영수증](../next-roadmap/p0-reference-acceptance.md) · [로드맵 그래프](../next-roadmap/backlog.graph.json) · [역량 검토](../next-roadmap/capability-review.md) · [API 우선순위](../api-priority.md) · [최종 기준 커밋 노트](patches/6c9c6e454d826347971d4f7e612abcd43b8a306b.md).
- **배포 가드 및 CI**: tracked path `1,682`개 대상 `reference_distribution_guard.py --ref HEAD`에서 `forbidden_paths=0`, `ephemeral_evidence=0`을 확인했다. CI 워크플로우 `paths-only` 게이트는 Linux 기본 브랜치(`368db1a9`) 분기 오류를 수정한 뒤 `b9495234`에서 통과를 확인했다(이전 실패는 성공으로 소급하지 않는다).
- **자체 기준 입력 및 인수 결과**: 외부 참고 아카이브 4종과 보존 사본 4종은 변동 0건을 유지한다. `examples/owned-design-baseline/` 기준 입력은 독립 Chromium `7`클릭·`3`상태·`6`전이·`10/10` 바이트 동일 PNG, `6/6` `ON_CLICK`·`6/6` Figma Present 클릭, `85/103/103` 편집 가능 노드 수(superseded `86/104/104` 초안 폐기) 및 `strict-local` 그래프 검증을 통과했다.
- **API 분류 경계**: `tools/api_priority.py` 재빌드 결과 `1,382`행(`observed_graph_member_ids=502`), 전체 미관측 `825`건, Design 후보 `12`건(`8` `design-api` + `4` `design-node`)으로 분류되며 이는 우선 검토 후보일 뿐 런타임 지원(`supported`) 선언이 아니다.

## v0.35.0

[사용 절차](../guide.md#web-disclosure-quickstart) · [FAQ 인수 조건](../../specs/interactive-web/disclosure.md) · [설계 그래프](../../specs/interactive-web/graph.json) · [배포본과 SHA-256](https://github.com/jonsoku-dev/figma-flow/releases/tag/v0.35.0).

**편집 가능한 SaaS FAQ.** 실제 SaaS 홈페이지의 다섯 질문 중 두 개를 1440×900 데스크톱에서 측정했다. 일곱 입력에서 전체 닫힘과 답변 두 개, 여섯 종류의 클릭을 관찰했다. 같은 세 프레임을 재적용하고 별도로 읽어 Figma ID 재사용과 현재 상태를 확인했고, 실제 프레젠테이션에서 여섯 방향을 모두 눌렀다. 첫 클릭은 목표를 벗어났고, 좌표를 바로잡은 뒤 검증했다. CSS 높이 애니메이션, 키보드와 동시 열림은 확인 범위 밖이다.

**독립 검수에서 발견한 결함.** 초기점과 분리된 순환을 Python CLI와 Figma 브리지가 잘못 승인했다. 검사를 먼저 커밋하고 같은 검사에서 수정 전 실패와 수정 후 통과를 재현했다. 수정본으로 원 관측을 다시 컴파일한 그래프와 계획은 Figma에서 재생한 바이트와 일치했다. 브라우저 신규 수집은 시간이 달라지므로 새 그래프 해시는 다르다. 대신 클릭 추적과 답변, 상태·입력 PNG 10장을 대조해 모두 같음을 확인했다. [고정 검사](patches/066830a97f7f053e880cdf2a6418aadb3de781ab.md) · [양쪽 구현 수정](patches/43a8b1ba64d276a79e4d6429b9b2b0a9175c5e2f.md).

<a id="g1-source-regeneration"></a>

### G1 소스 재생성

요구사항·상태의 안정 ID와 디자이너가 채택한 토큰을 보존하고, 생성 원본에서 사라진 노드·관계를 검토할 수 있도록 남긴다. REQ-006 삭제를 재현한 후 오래된 CSS 버전으로 차단하고 유효한 입력으로 재시도했다. 세 단계 모두 노드 3개와 관계 10개 전체가 일치했다. [최초 구현](patches/2a8e3adde7b0e2bb8d5baddc72ea2a1800e524f9.md) · [최종 수정 및 인수](patches/bfb5e8f95af859098921f80da3811047a2a75f4d.md). 이 변경은 v0.34.0 태그 이후의 main에 통합됐다.

## v0.34.0

[탭 계약과 실제 사용 장면](../../specs/interactive-web/tabs.md) · [정본 그래프](../../specs/interactive-web/graph.json) · [입력 형식](../web-tabs-input.md) · [사용 절차](../guide.md#web-tabs-quickstart).

1440 × 900 CSS px의 실제 Devtool 홈에서 탭 두 상태와 관찰한 클릭 두 번을 기록했다. 상태 구분은 패널 글자 해시, 전이의 출발점은 출발 화면에서 누른 탭과 같은 상자의 frame 요소다. 처음 구현은 반응을 탭 레이어에 직접 넣었다. Figma Desktop은 이 장면에서 `setReactionsAsync` 연결 시간 초과로 두 번 거절했고, 두 번 모두 새 노드를 롤백했다. 같은 장면에서 최상위 투명 프레임에 같은 반응을 넣으면 성공해, 탭 클릭도 캐러셀 드래그와 같은 최상위 hotspot 경로를 쓴다. Chrome과 Figma 프레젠테이션에서 A→B→A를 같은 클릭으로 대조했다. 그래프에 없는 탭을 누르면 프로토타입은 현재 상태에 머문다.

캐러셀과 탭의 읽기·적용은 하나의 관찰 상태 그래프 경로를 쓰고, 0.33 프레임의 플러그인 데이터 키는 바꾸지 않았다. 홈 요약은 0.33부터 누락되던 이전/다음 버튼 전이를 포함한다. 두 캡처 CLI는 같은 Chromium 파이프 모듈을 사용한다. 탭과 무관하게 바뀌는 로고 띠 같은 주변 애니메이션은 캡처 순간의 모습으로 남는다.

## v0.33.0

[캐러셀 계약과 실제 사용 장면](../../specs/interactive-web/carousel.md) · [정본 그래프](../../specs/interactive-web/graph.json) · [입력 형식](../web-carousel-input.md) · [사용 절차](../guide.md#web-carousel-quickstart).

390 × 844 CSS px의 실제 SaaS 페이지에서 카드 네 개, 입력별 전이 열두 개를 관측했다. 양 끝의 수동 정지 두 개는 Figma에서 같은 프레임으로 이동시키면 거절되므로 해당 방향의 반응을 비워 경계를 보존한다. 나머지는 드래그와 타이머로 연결한다. 마지막 타이머가 첫 카드로 돌아오는 것을 Figma 플레이어에서 직접 확인했다. 드래그는 측정된 레일의 각 절반에서 시작한다. 캡처 당시의 진행 표시와 실제 연속 스크롤 관성에는 표현 차이가 남는다.

공통 이미지는 원본 해시, 크기, 맞춤 방식, 페인트와 조상 레이아웃이 일치할 때 묶는다. 네이티브 읽기에서 이미지 인스턴스 세 개가 같은 메인을 참조했다. 홈 또는 이력에서 사용하는 동작에는 읽었던 작업 버전, 그래프, 파일, 페이지, 시작점 정보가 필요하다. 이전 그래프의 문자열 컴포넌트 키도 재생할 수 있다. 포크는 아래 커밋별 페이지에서 관찰, 재현 기준, 실제 구현과 호환성 변경을 따로 검토할 수 있다.

## v0.32.2

[브라우저·Figma 비교](../web-svg-fidelity-0322.md)와 [편집 가능한 웹 그래프](../../specs/editable-web/graph.json)에서 외부 SVG의 필터와 루트 opacity를 추적한다. 이전 Figma 출력의 로고 6개 중 5개에 남았던 색을 밝기 0 필터가 확정하는 단색 실루엣으로 가져왔다. 이번 표본에 남은 네이티브 경로는 26개다. 지원 범위를 넘어가는 SVG·래스터 필터는 원본 근거와 시각적 한계를 구분한다.

포크는 캡처·SVG 바인딩 기준 3d72453, 루트 투명도 기준 6b448d9, 네이티브 적용 ec9eb9b, 바인딩 구현 09ea462의 순서로 검토할 수 있다. [상호작용 로드맵](../next-roadmap/NF-09-interactive-web-design.md)은 제안 단계다. 현재 버전의 웹 가져오기는 모션이나 스와이퍼의 자동 변환을 제공하지 않는다.

## v0.32.1

웹 화면의 자간과 첫 이미지 미리보기에 관한 패치다. [실측 보고서](../web-fidelity-0321.md)는 브라우저 너비, 자간을 생략한 Figma 대조군, 자간을 복원한 편집 가능 레이어를 같은 입력으로 비교한다. 두 Magic UI 화면에서 본문 글꼴 대체 없이 TEXT 너비를 비교했고, 별도 버튼 표본에서 서로 다른 두 자간과 실제 메인–인스턴스 연결을 검증했다. 한 메인의 자간을 직접 바꿔 충돌을 읽은 뒤 원래 값으로 복원했다.

최초 캔버스 미리보기 비교에서는 동일 RGB 영역이 0개에서 13,500개 픽셀로 바뀌었다. 화면 전체를 두 번째 내보내기와도 대조했다. 이전 그래프는 자간 필드를 추가하지 않고 그대로 읽을 수 있다. 라스터를 포함한 새 화면만 준비 렌더가 하나 추가되며 하나의 45초 제한을 공유한다.

포크에서 검토할 순서는 [재현 기준](https://github.com/jonsoku-dev/figma-flow/commit/925aa87), [구현](https://github.com/jonsoku-dev/figma-flow/commit/abd3af8), [독립적인 네이티브 검증과 정본 그래프](https://github.com/jonsoku-dev/figma-flow/commit/1430fdf), [설치 버전](https://github.com/jonsoku-dev/figma-flow/commit/4de7542)이다. API 정적 커버리지 기준에는 소스 해시만 바뀌었다. 새 API 관측 개수를 주장하지 않는다.

## v0.32.0

최종 제품 소스는 `86b182e0f579206a65586a8ca34db0131f4d0f3a`이며 두 manifest의 버전은 0.32.0이다. [GitHub 배포 페이지와 다운로드](https://github.com/jonsoku-dev/figma-flow/releases/tag/v0.32.0)에서 태그, 설치 ZIP, SHA-256을 확인한다.

### Design 범위

프로젝트 헌법, 에이전트 규칙, 활성 라우트와 SDK 생성기를 Figma Design/default에 맞춘다. 독립 FigJam·Slides 생성 레시피와 편집기 전용 테스트를 제거했다. Figma Widget 프로젝트는 Design 파일에서만 등록한다. 이전 릴리스의 API 선언과 역사 기록은 과거 근거로 유지한다.

기존 테스트 소유 FigJam 보드 2개와 Slides 덱 3개는 정리 전에 각각 복구 자료로 저장했다. 실제 plugin-data 소유 marker와 기존 ID 명단을 기준으로 보드 객체 129개와 슬라이드 111개, 행 37개를 정리했다. 원본 파일, 백업, 고정된 과거 release는 보존했다. [정리 근거](../design-runtime-verification.md#이전-제작-경로-정리) · [제품 헌법](../../CONSTITUTION.md).

### CSS masks, filters and canvas

브라우저 CSSOM이 생략한 기본 중심을 복원해 래디얼 배경을 Figma paint로 전달한다. 선형·래디얼 alpha mask의 `intersect`는 중첩 네이티브 마스크로 가져온다. 단색 leaf에서 지원하는 색상 필터는 CSS 순서대로 계산한다. 지원하지 않는 mask operator와 이미지 필터는 limitation으로 남긴다.

| 비교 영역 | 수정 전 중앙 최대 채널 차이 | 수정 후 |
| --- | ---: | ---: |
| 래디얼·선형 mask 교차 | 119 | 2 |
| blur와 drop shadow | 167.5 | 2 |
| 필터 없는 래디얼 원본 | 167 | 1.5 |
| 단색 밝기·채도 | 0 | 0 |

수치는 각 영역 6개 표본에서 RGB 채널별 최대 차이의 중앙값이다. 단색 면 중심에서 브라우저와 Figma가 모두 `#825e3a`를 반환했다. Magic UI SaaS의 800×800 canvas PNG를 읽어 네이티브 이미지 레이어로 옮겼다. 원본 출처가 다른 canvas는 사용자가 제공한 screenshot에서 측정된 crop만 쓴다. 정적인 캔버스 이미지는 animation frame을 보존하지 않는다. [실제 브라우저·Figma 측정](../design-runtime-verification.md#복합-마스크와-필터) · [canvas 입력과 crop 규칙](../web-design-capture.md).

### Design API inspection

Design API 우선순위 row는 Design 적용 범위를 별도로 분류한다. Design review graph의 조사 queue에는 Design 호환 row만 넣고, 고정된 공식 선언 인벤토리의 편집기별 row는 분모와 과거 기록을 위해 보존한다. 0.31 baseline에서 미관측이던 1,193개 중 368개의 새 unique member ID에 관측 근거를 더해 누적 557/1,382개를 확인했고 잔여는 825개다. 중복되는 API 키는 합계에서 제외한다.

비공개 fixture 플러그인은 정확한 member ID와 소유한 receiver만 조사한다. 일반 사용자 페이지를 훑거나 원시 텍스트, 레이어 이름, path, 이미지 바이트를 내보내지 않는다. Service graph는 269개 항목을 시도해 241개 성공, 15개 값 미제공, 13개 런타임 오류를 기록했다. Scene graph는 265회 읽기 시도와 8회 복구된 write, 79개 successful member edge, 9개 deduplicated edge, 5개 attempt-only edge를 기록한다. 마지막 safe property receipt는 23회 성공, 2회 값 미제공을 기록한다.

Native value graph는 exact getter를 통해 정규화한 62개 field를 기록한다. 62는 필드 관측 수이며 62개의 새 API member를 뜻하지 않는다. scene·service graph와 겹치는 member ID는 다시 고유 키로 세지 않는다. Function-valued property는 probe에서 호출하거나 직렬화하지 않는다. 현재 비식별 [scene evidence](../../specs/design-inspection/scene-observations.json), [service evidence](../../specs/design-inspection/service-observations.json), [typed value evidence](../../specs/design-inspection/value-observations.json)에서 원본 receipt의 해시·member edge를 확인한다. [API 우선순위 안내](../api-priority.md) · [native probe 안내](../native-api-probe.md) · [value-path 절차](../design-runtime-verification.md#추가-네이티브-값-경로-실행).

### Native workspace update

Startup에서 오래된 task generator를 찾으면 `HostAdapter.native`가 서명된 workspace snapshot, 소스 revision, task 입력, dependency pin을 확인한다. 오래된 row를 함께 준비하고 generation 하나를 게시한다. Batch 중 실패하면 현재 generation과 이전 task artifact를 유지한다. 실제 79 task 실행에서는 generation 1개를 만들고 이전 generation 1,138개를 보존했다. 15.12초는 이 단일 실행의 receipt 값이며 재현 가능한 성능 비교가 아니다. 개별 task replay API는 직접 task 준비를 위해 남아 있다. [workspace replay 변경](patches/456cb515719974311b0051ac86e7e3d764aa18d4.md).

### Independent Design observations

새 Design frame의 정확한 ID가 Cloud editor에 나타났지만 Desktop에는 미동기화 안내가 남았다. 이는 해당 frame이 브라우저 파일에 도달했다는 근거이며 Desktop 변경 전체가 동기화되었다는 뜻은 아니다. 공개 Figma 예제는 1920×1080, 18.033초로 재생했다. 16.378초, 17.681초, 반복 후 0.863초 표본에서 재생 위치가 진행했다. 무료 초안은 새 source video upload를 거절했으므로 이 영수증은 공개 예제 재생만 다룬다. [Design 런타임 기록](../design-runtime-verification.md#클라우드와-프로토타입).

이 source

최종 소스에서 원본 선택 자료를 연결한 전체 로컬 Python 1,254개, Node 348개, finalize 75개, 디자인 18개, 데모 2개가 통과했다. 건너뜀과 실패는 0건이었다. 복합 CSS 마스크의 개선 전 실패와 후속 성공은 별도 커밋에 보존한 동일 검사로 재실행했다.

## v0.31.0

0.31.0의 최종 제품 소스는 `d44a2a6f2eb4051dc8dceb4f1db1bc1f8336462a`이다. 54개 화면의 근거 그래프는 `f6af842f0420301ee533ac0994f3f9b0fbe21109`에서 등록했다. 배포 ZIP과 SHA-256은 [GitHub 릴리스](https://github.com/jonsoku-dev/figma-flow/releases/tag/v0.31.0)에서 확인한다.

0.30.0의 제품 source는 `c1541b8129bdf3e175dd905cddfed39acd52bc2e`이고 `v0.30.0` tag가 가리키는 `f9453da79c5f57aa779096468cbf29286c7fb185`는 CHANGELOG·Wiki/catalog만 발행한 docs-only commit이다. 0.31.0은 그 tag나 installer의 연장이 아니라 새 candidate source다.

### Browser 경로와 화면 인수

공급 ZIP에서 20개 일반 페이지와 7개 source error path를 골라 각 경로를 390×844와 1440×900 CSS pixel에서 읽었다. 각 route/viewport를 연결한 54개 frame receipt를 보관했고, 같은 입력 재적용은 이전 frame ID와 main 연결을 유지했다.

| 템플릿 | ZIP 페이지 | 오류 경로 | Figma 프레임 | 편집 요소 | Instance |
|---|---:|---:|---:|---:|---:|
| Portfolio | 9 | 2 | 22 | 3,306 | 2 |
| Codeforge | 1 | 1 | 4 | 1,138 | 48 |
| Devtool | 5 | 2 | 14 | 1,652 | 22 |
| SaaS | 5 | 2 | 14 | 1,385 | 16 |
| **합계** | **20** | **7** | **54** | **7,481** | **88** |

Instance는 편집 요소 수에 포함되고, 1,435개의 native VECTOR descendant는 별도로 센다. 오류 경로는 4개 app의 일반 404, Portfolio dynamic 404, Devtool·SaaS의 원본 dynamic 500을 포함한다. 각 case는 browser에서 측정한 source 응답이며 성공적인 native import와 동일한 개념이 아니다.

54개의 browser/native rendering 비교에서 채널별 절대 차이 평균은 0.29–24.13 범위였다. 이 수치는 글꼴 래스터화, 줄바꿈, animation frame과 지원하지 않는 CSS를 함께 반영하므로 pixel equality로 해석하지 않는다. 별도 mask fixture의 지정 sample points는 RGB 채널별 차이 최대 1이었다.

### Native 편집과 미디어 경계

실제 readback은 ALPHA mask 72개, DROP_SHADOW 1,978개, INNER_SHADOW 4개, LAYER_BLUR 106개, image fill 155개와 VECTOR descendant 1,435개를 확인했다. 108개 origin/request URL 조합의 asset pin을 hash 기준으로 다시 대조했다. 네 영상 source는 원본과 제한된 derivative 및 첫 frame fallback을 고정했다. 현재 유료 Team Figma 파일은 native VIDEO paint를 거절했으므로 실제 적용은 hash-pinned raster fallback이다. 이 파일에서 native video playback은 확인하지 않았다.

지원 범위는 box/inset shadow, bounded blur/drop-shadow, 90°·180° linear alpha mask, text gradient와 안전하게 정규화한 내부 SVG gradient/clip reference다. 임의 filter·mask, 외부 SVG paint reference, canvas의 시간 변화는 자동 복원을 보장하지 않는다. 외부 media fetch는 redirect를 거부하고 검토한 origin·정확한 request URL·응답 bytes의 hash를 요구한다.

### API 관측

0.30.0 baseline은 1,382개 member 중 150개를 관측하고 1,232개를 미관측으로 남겼다. 네 signed native read batch는 getter 488회를 시도해 473회 success, 10회 unavailable, 5회 unsupported, 0회 blocked였다. 새 exact member 39개를 추가해 누적 189개 관측, 1,193개 미관측이다. API priority score는 조사 순서를 정하고 runtime 지원을 보증하지 않는다. `d44a2a6`은 이미 관측된 exact audit member key 1–16개를 같은 receiver의 static allowlist로 재검사하는 private selection을 추가했다. 일반 작업은 계속 미관측 ranked queue를 사용하고, recheck key가 새 관측 사실을 만들지는 않는다. [sanitized overlay](../../specs/responsive-web/api-observations.json) · [queue guide](../../docs/api-priority.md)

### 검증 상태와 잔여

최종 제품 소스에서 Python 1,231개, Node 338개, finalize 75개·디자인 18개·데모 2개가 모두 통과했다. 원본 자료를 연결한 로컬 실행에서 건너뜀은 없었다. 최종 후보를 실제 Design 파일에서 다시 열어 54개 프레임과 main 연결을 확인했다. 별도로 이전 0.30.0 SaaS 프레임이 그대로 읽혔고, 이미 관측한 멤버의 읽기 39회가 모두 성공했다. 이 39회는 신규 관측 합계에서 제외했다.

브라우저 error state와 native Figma 오류 상태는 각각의 원본 응답·receipt 기준으로 분리한다. 유료 계정이 허용하지 않은 native VIDEO, unsupported CSS·SVG, pixel equality, 1,193개 미관측 API member는 0.31.0이 지원한다고 주장하지 않는다. [screen graph](../../specs/responsive-web/graph.json) · [browser/native verification](../../docs/responsive-web-verification.md) · [screen-scope recovery](patches/9974579407d29dd6072fcb9f1cf515115c954cb6.md)

## v0.30.0

0.30.0의 최종 제품 소스는 `c1541b8129bdf3e175dd905cddfed39acd52bc2e`다. 기능·검증·설치 예제는 두 manifest에 고정한 같은 버전을 사용한다. 태그와 ZIP은 [GitHub 배포 페이지](https://github.com/jonsoku-dev/figma-flow/releases/tag/v0.30.0)에서 확인할 수 있다. `v0.30.0` 태그는 문서 전용 발행 커밋 `f9453da79c5f57aa779096468cbf29286c7fb185`를 가리킨다. 이 커밋은 CHANGELOG와 Wiki/catalog를 발행하며 제품 소스 변경은 포함하지 않는다.

기능 간 인수 관계는 [editable web graph](../../specs/editable-web/graph.json)에 있고, 사용 범위와 실제 화면·native 결과는 [editable web verification](../../docs/editable-web-verification.md)에 있다.

| 인수 조건 | 실제 결과와 경계 |
| --- | --- |
| 웹 화면 캡처 | Portfolio·Codeforge·Devtool·SaaS 네 로컬 템플릿의 브라우저 화면을 문서 크기 그래프로 기록했다. 최종 graph에는 각각 508·492·38·20 요소가 있다. Codeforge 문서 높이는 11,677px다. CSS mask·filter·shadow, 외부 media, canvas·video, 복잡한 SVG와 지원하지 않는 배경 paint는 변환 대상이 아니다. |
| Figma 편집 가능한 화면 | 최종 shipping apply/readback 결과는 각각 512·526·41·23 editable node, 합계 1,102개다. 27개는 component instance이며 VECTOR descendant는 합계에서 제외했다. Devtool의 21 GeistSans alias 요청은 실제 Geist Regular·Bold·SemiBold로 해석됐다. Receipt에는 family rename이 fallback으로 기록된다. |
| 이미지와 벡터·그라디언트 | Portfolio 사진 8개(me.png 포함)와 Devtool 썸네일 3개에 대해 byte hash·파일 서명·native IMAGE fill·decode size를 확인했다. 네 개의 최종 Figma PNG 미리보기를 browser 결과와 육안 대조했다. 이는 pixel equality 측정이 아니다. Codeforge의 native radial fill 4개를 확인했고 Portfolio의 외부 SVG 3개는 가져오지 않았다. |
| 같은 그래프 재적용과 충돌 보호 | 네 stable screen ID를 같은 graph로 재적용해 변경 없는 결과를 확인했다. SaaS signup의 실제 메인 버튼 글꼴 크기를 14에서 16으로 바꾼 상태에서 같은 graph를 다시 적용해 사용자 편집 보존을 확인했다. 값을 14로 복원한 다음 재적용은 변경이 없었다. |
| 재적용과 사용자 편집 | 네 stable graph ID를 재적용해 변경 없는 결과를 확인했다. SaaS main 버튼을 14→16으로 바꾸고 같은 graph를 재적용해 편집값 보존을 확인한 뒤 14로 복구했다. 마지막 재적용은 쓰기 없이 끝났다. 네 그래프의 shipping-reused 결과도 변경 없음이다. |
| 컴포넌트 타이포그래피 재사용 | 20·24·20px line-height의 실제 button label을 native import했다. 첫 결과에서 세 번째 값이 20px로 잘못 재사용되는 문제를 재현했다. 수정 후 20/24px 값의 두 main과 첫 main을 재사용한 한 instance를 확인했고, 반복 적용은 변경 없이 끝났다. Instance range style 불일치는 검증에서 실패하고 새 객체를 정리한다. 집중 web-native 테스트 7개가 통과했다. |
| Figma 작업 이력 | 현재 native metadata 읽기에서 활성 task 54개를 확인했다. 이전 16개 test revision은 감사 이력으로 보존했다. 이 읽기는 해당 실제 workspace의 현재 상태만 확인하며 배포 설치 인수를 뜻하지 않는다. |
| Plugin API 관측 | 10개 실제 노드에서 236회 typed probe 호출, Codeforge Vector에서 17회를 수행했다. 253 probe 호출은 50개 고유 member에 대응한다. 추가 typography 실측은 19개 exact member ID를 읽었고, 이 중 10개가 기존 140 관측에 더해졌다. 현재 관측은 150/1,382, 미관측은 1,232다. 8개 전·후 graph audit 검사가 통과했다. |
| API 조사 우선순위 | 1,382개 pinned API audit member를 전체 inventory에 유지하고 관측 그래프의 exact-key 근거만 상태에 반영한다. 현재 기준은 관측 150개와 미관측 1,232개다. 순위 점수는 조사 순서이며 runtime 지원이나 성공 증거가 아니다. [API priority contract](../../docs/api-priority.md) |
| 집중 검증 | Web subsystem의 Python 8개와 native bridge Node 4개 검사가 통과했다. |
| 안정된 local release suite | 전용 stable clone에서 Python 1,215개, Node 326개, finalize 75개, design 18개, demo 2개가 모두 통과했고 건너뛴 검사는 0개다. Node의 마지막 세 검사는 native component identity, instance text readback, line-height mismatch rollback을 확인한다. 이 수치는 local suite 실행이며 원격 CI 성공을 뜻하지 않는다. |
| 이전 skip의 원본 자료 replay | `test_shadow_troupe_light_bars_are_placeholder_bars` 1 pass, `test_supplied_native_evidence_and_tampering` 1 pass, `actual saved initial Moss tint packet is rejected without writes` Node 16 pass. 각 결과의 skip 수는 0이다. 원래 clean checkout에는 Shadow Troupe layout, operator readback, Moss Choir packet이 없어 선택 테스트를 건너뛰었다. 실제 로컬 replay 절차는 [optional evidence tests](../../docs/optional-evidence-tests.md)에 있다. |

최종 브리지에서 줄 높이와 기존 프레임 호환성을 확인했다. 현재 브리지 단위 검사 9개가 통과했고, 전체 로컬 Node 실행은 328개로 늘었다. 올바른 폰트 별칭은 실제로 사용한 글꼴과 대조한다. 이전 버전에서 잘못 만든 레이블은 해당 요소를 보고하며 기존 프레임을 보존한다.

### 개인정보 정정

공개된 중간 commit의 테스트 fixture에 실제 Figma file locator가 들어 있었다. API token은 없었다. `cb392ce`가 그 값을 synthetic test identifier로 바꿔 현재 소스와 일반 archive에서 제거했다. 이전 Git object는 이력을 다시 쓰지 않아 남아 있으며, 이 기록은 locator 문자열을 복사하지 않는다.

이 자료는 네 템플릿과 제공된 native readback의 범위를 다룬다. 임의 웹사이트의 pixel parity, 모든 CSS·media의 변환, 공개 Figma 배포, installer 동작, 전 API의 runtime 지원은 검증하지 않는다. CSS masks·filters·shadows와 외부 media는 변환하지 않으며 외부 SVG 3개는 빠져 있다. GitHub Actions 실행, 배포 ZIP의 SHA-256 파일, 설치된 패키지의 자체 플러그인 읽기 결과를 별도로 확인한다.

## v0.29.0

제품 소스 `b1e4a06ca97450c729c134644f4fb99fc0af80e5`에서 한 graph의 선택된 노드·관계·상태를 세 에디터에 투영한다. 이전 0.28 배포의 세 원격 CI, 설치본 해시와 설치 후 실제 재읽기는 [0.28 발행 영수증](patches/5d3a088c6becc62fef08ecd0fc8fd857ed850957.md)에 기록했다.

| 인수 조건 | 실제 결과 |
| --- | --- |
| Design·FigJam·Slides 간 출처 일치 | 네 Magic UI 앱에서 만든 같은 graph의 20개 노드·16개 관계를 세 편집기에서 확인했다. Design은 역할별 main 4개를 재사용한다. FigJam은 표 1개·스티키 21개·셀 84개·코드 블록 1개·커넥터 16개를, Slides는 7행·21장·텍스트 42개를 반환했다. |
| 사용자 입력과 정본 보존 | 같은 원본 SHA에서 다른 부분 선택을 다시 열고 사용자 변경 충돌과 이전 산출물의 소유권을 확인했다. FigJam은 실제 코드 블록 폰트 오류를 수정했다. Slides는 과거 단일 마커와 기본 숫자 이름을 실제로 재현해 원래 71개 노드만 이관했다. |
| 앱·사진·글꼴 | 네 앱 각각을 프로덕션 빌드해 실제 브라우저에서 경력 아코디언, 월·연 과금 주기, 글 상세 이동, 로그인 → 가입 화면을 확인했다. 각 프로젝트의 같은 출처 캡처 에셋 22·12·5·6개가 정상 input record와 source freshness에 연결됐다. 외부 URL의 원본 바이트는 미확인으로 유지한다. |
| API 근거 | Design에서 9개 실제 노드에 141회 노드–멤버 조회, 고유 멤버 37개. FigJam·Slides 제작에서 추가 12개. 0.28의 78개와 합친 고유 멤버는 127/1,382(9.19%). 나머지 1,255개는 이 관측으로 입증하지 못했다. [관측 그래프](../../specs/graph-review/api-observations.json) |
| 구현·재현 | [정본 기능 그래프](../../specs/graph-review/graph.json), [API 조사 방법](../native-api-probe.md), [계승한 입력 형식](../html-asset-map.md), [고정 검사](patches/3fc3002553ecd2f8a3c35f89e68789938f1b76e3.md), [제품 패치](patches/b1e4a06ca97450c729c134644f4fb99fc0af80e5.md). |

원본 ZIP·제3자 템플릿 소스·로컬 서버 원시 응답·실제 Figma 파일 키는 공유하지 않는다. 제품 소스와 실제 후속 릴리스 설치를 구분하며, 정확한 공개 버전은 해당 GitHub 릴리스의 태그·ZIP 체크섬으로 확인한다.

깨끗한 checkout에서 Python 전체 1,195건 중 2건을 건너뛰고 통과했다. 추가 finalize 75건, 작은손 디자인 18건, 예제 2건도 통과했다. 최초 Node 실행에서 매개변수용 editor harness 두 개가 잘못 수집되어 [경로와 실제 호출자를 이관](patches/1fa5f0dd4386bfd46bd919284b946d39493ae857.md)했다. 수정 후 전체 Node 319건 중 318건 통과·1건 건너뜀을 확인했다. 고정된 재현 gate는 3fc3002의 예상 실패와 b1e4a06에서 동일 테스트의 통과를 확인했다.

## v0.28.0

기존 디자인 파일의 같은 페이지에서 소유 프레임을 재사용하고, 작은손의 예약 버튼 배경색을 그래프·Figma·브라우저 사이에서 왕복했다. 편집기·플랜·권한별 사용 경로, 컴포넌트 속성, 포크에서 실행할 생성기 및 회귀 검사를 공개한다.

| 확인 범위 | 관측과 한계 |
| --- | --- |
| 로컬 플러그인과 실제 Figma | 원래 96노드 중 ID·부모·위치·치수·채움·반응이 달라진 노드 0개. 재사용 프레임의 메인과 두 인스턴스가 같은 main을 가리켰고 반복 적용에서 변경 수가 0이었다. Smart Animate는 프레젠테이션에서 양쪽 점을 클릭해 이동·복귀를 확인했다. |
| 실제 Django 웹 | PostgreSQL 업무·설정 검사 59건 통과. 실제 브라우저에서 시작색 `#8e3e28`, 정방향 `#773925`, Figma 역수입 뒤 `#8e3e28`과 세 graph SHA를 각각 확인했다. 홈페이지에서 1600×900 사진과 Hahmlet WOFF2 요청을 관측하고 제목의 계산 글꼴을 대조했다. |
| 실패와 복구 | 생성 후 TEXT 조회 및 동기 main getter 실패, 이름 정규화 충돌, 오래된 CSS manifest를 재현하고 수정했다. 이전 읽기를 현재 버전으로 재사용하지 않고 새 getter와 브라우저 측정으로 pairing을 재발행했다. |
| 기준 회귀 | 실캡처 graph 유실과 컴포넌트 참조 누락 모두 각 검사 파일이 고정된 Git base/target에서 원래 실패와 수정 후 성공을 실행했다. G4 소스 커밋에서 전체 Python 1,170건 중 2건 건너뜀, finalize 75건 통과, Node 311건 중 310건 통과·1건 건너뜀, 예제 2건 통과. |
| 검증 경계 | 실제 플랫폼은 무료 표시가 있는 Figma 초안 파일의 기존 페이지와 실제 브라우저였다. 별도 Starter 팀 3페이지 제한의 파일, 두 번째 Figma 계정, 실물 모바일 기기, 모든 편집기와 계정 권한은 실측 범위 밖이다. |

상세 변경은 [공개 API와 속성 작성](patches/fad40b21f8fbb14209f50b3029bd656d40bbb1fe.md), [정책 영향·영속 CSS](patches/961f193437e3699a5fed679d14e9c49f7e799a0d.md), [실제 Figma·웹 왕복](patches/4c3b39218e5b214e0e21b762678a23dc55a3cd1f.md)에 기록했다. 동작을 재현할 [사용 안내](../guide.md)와 [Cursor용 후속 설계](../next-roadmap/README.md)를 함께 제공한다.

[오프라인 인계 팩](patches/7f37a138bae2b4c4977405352fab16f658dd03cf.md)에서 같은 임시 문구로 나타난 두 인스턴스를 발견해 [템플릿 기반 문구 교정](patches/42752d575ebe17ca5b10a176a29d6525719685b0.md)을 적용했다. 실제 네이티브 적용 2건, 다시 적용 0건을 확인했다. 최종 인계 HTML에는 JSON과 같은 관측이 들어 있고 자동으로 불러오는 외부 리소스는 0개였다. 로컬 파일 열기는 이 세션의 인앱 브라우저 프로토콜 정책으로 차단됐다. 공개 제품 ZIP에는 비공개 원시 getter·파일 키를 포함하지 않는다.

공개 Plugin API 1.142.0의 멤버 1,382개를 전부 대조했다. 0.28 개발 후보에서 실제 Figma 관측 78개, 소스·자동 검사로 추가 입증한 구현 3개, 컴파일까지 확인한 12개, 해당 내장 편집기 경로에서 미구현 6개, 경로 미지원 1개, 미확인 1,282개였다. v0.27.1에서는 소스·자동 검사로 14개를 입증했다. [공식 선언·실행 경로·미구현 목록](../../library/figma-api/audit/report.md)과 [상세 패치](patches/eeeeae315cca7b193a791969123ce09343c165e1.md)를 연결한다.

릴리스 조합의 깨끗한 별도 checkout에서 Python 전체 1,174건(2건 건너뜀), finalize 75건, Node 312건(311건 통과·1건 건너뜀), 예제 2건을 실행했다. 그 뒤 추가한 인벤토리 분모 검사는 실제 1,382개 재생성과 verify, 배포 fixture 변경은 해당 검사 두 건으로 따로 재검증했다. 로컬 ZIP 검사는 Git 트리의 모든 파일을 대조하고 실제 홈 경로와 비공개 작업 폴더 포함 여부를 검사한다.

배포 직전 ZIP 전수 검사에서 0.27.1부터 들어 있던 실제 Figma 파일 식별자를 보정 입력과 생성 DOM 맵에서 발견했다. [파일 지문으로 교체](patches/4db8c67d0f44f8be50b696ae7dc63d4e7f96a02a.md) 후 같은 캡처 44개와 디자인 검사 18개로 다시 확인했다. 새 아카이브에 대한 실제 비공개 값 7개 검사에서 일치 0건을 확인했다.

## v0.27.1

제품 소스는 `aa8b7191405b160d1119c403510152a12e0ae801`다. 구문·startup 수정은 `25b6f754a4798119defc65c5146d59e0d3f23467`, Intel 실행기는 `ee4f40a0eb3ceef5b87697a13b2768ae0dc1a67e`, CI DB 환경은 `6178905a1f182e5fcfe7b3fdf22fc57116544ea3`, WOFF2 의존성은 최종 소스에 있다.  [패치 상세](patches/25b6f754a4798119defc65c5146d59e0d3f23467.md)와 [고정 재현 검사](patches/23b44e3b3004639e088467bd91d808de24df38d7.md)를 연결한다. 두 manifest와 현재 설치 안내를 0.27.1로 맞췄다.

0.27.0 발행 후 앱 워크플로는 `--only-binary=:all: -r`의 콜론·공백 때문에 YAML 파싱에 실패해 job이 하나도 시작되지 않았다. 명령을 block scalar로 옮겨 실제 pip argv는 유지했다. 별도로 일반 Python 업데이트 명령이 검증할 패키지에 bytecode를 쓰는 실패를 재현했다. CLI 진입부가 local 모듈을 import하기 전에 bytecode 쓰기를 막으며, 파일 무시나 검증 우회 없이 기존 authority·정확한 바이트·rollback 검사를 유지한다.

로컬에서 YAML 파싱과 정확한 설치 명령 보존, startup 검사 27개, 일반 Python CLI 반복 실행의 전체 패키지 바이트 보존 1개, 진단 버전/runtime 검사 6개가 통과했다. 독립 정적 검수에서 지정 diff의 P1/P2를 찾지 못했다. 0.27.0 제품 소스의 깨끗한 전체 검사와 실제 앱·Figma R8 관찰은 영향을 받지 않은 범위의 근거로 재사용하며, 0.27.1 원격 CI·태그·최종 ZIP·설치본 및 native 재읽기는 아래 최종 실행 영수증에서 각각 확인한다.

첫 0.27.1 후보 `e75d60b`의 원격 앱 CI는 app이 읽지 않는 `DATABASE_URL` 때문에 기본 DB 포트로 접속하다 실패했다. [DB 환경 수정](patches/6178905a1f182e5fcfe7b3fdf22fc57116544ea3.md) 후 새 pinned PostgreSQL 17 컨테이너를 실제 CI와 같은 loopback 5432·workflow 환경으로 만들고 check·migration 확인·58개 업무 검사·4개 배포 검사를 모두 통과시킨 뒤 컨테이너를 제거했다. 이 local 리허설의 Python host는 Mac ARM이고 최종 Ubuntu AMD64 원격 결과와 구분한다.

같은 후보의 [전체 CI](https://github.com/jonsoku-dev/figma-flow/actions/runs/43339869559)는 WOFF2 글꼴을 열 때 Brotli 누락으로 중단됐다. 이전 clean Git archive 검사는 기존 Python 환경에 있던 Brotli를 사용했다. [FontTools WOFF extra](patches/aa8b7191405b160d1119c403510152a12e0ae801.md)를 선언하고 새 venv·시스템 site 차단·선언된 optional 의존성만으로 전체 파이프라인을 재실행한다. 새 venv에서 선언한 optional 의존성과 WOFF extra만 설치한 뒤 실제 글꼴 변환·디자인 16개·Python 1,107개(2 skip)·추가 Python 75개·Node 299개(1 skip)·demo 2개가 모두 실패 없이 끝났다. 11개 파이프라인 명령의 exit가 0이고 React·typed runtime 재빌드 파일은 원본과 byte-identical이었다. 이 결과는 `aa8b719`의 clean archive와 새 환경에 대한 local 관찰이며 원격 결과와 별도로 보존한다.

동일한 frozen CLI 검사로 base `23b44e3b3004639e088467bd91d808de24df38d7`의 bytecode 경로 AssertionError와 최종 target `aa8b7191405b160d1119c403510152a12e0ae801`의 통과를 확인했다. 개선 gate는 제품·후속 기록을 포함한 정확히 15개 변경 경로와 원본 불변성을 검사해 통과했다. Wiki는 canonical 222개·보존 39개 기록을 검증했다. 원격 CI·최종 패키지·설치·native 재읽기는 별도 판정한다.

### 최종 발행·설치·Figma 영수증

0.27.1 정식 태그는 `v0.27.1`이며 커밋 `42379a56d677ad29296ae3ae6495742a11fbaf43`를 가리킨다. 제품 소스 `aa8b7191405b160d1119c403510152a12e0ae801` 뒤의 문서 발행을 포함한 스냅샷이다. [정식 릴리스](https://github.com/jonsoku-dev/figma-flow/releases/tag/v0.27.1)는 latest stable로 확인했고 0.27.0 프리릴리스와 태그는 덮어쓰지 않았다. 이 영수증은 발행 이후 실행의 기록이므로 ZIP의 문서 스냅샷과 이후 main의 기록 시점을 구분한다. 제품 파일은 추가로 변경하지 않았다.

| 항목 | 실제 확인 결과 |
| --- | --- |
| 원격 전체 도구 CI | [43341749250](https://github.com/jonsoku-dev/figma-flow/actions/runs/43341749250) success. macOS 15 Intel에서 실제 Codex sandbox 검사, 빌드 동일성, design 16·Python 1,107(2 skip)·추가 Python 75·Node 299(1 skip)·demo 2 통과. |
| 원격 앱 CI | [43341749145](https://github.com/jonsoku-dev/figma-flow/actions/runs/43341749145) success. Ubuntu/PostgreSQL 17에서 업무 검사 58·배포 검사 4 및 AMD64 Docker build 통과. |
| 원격 Wiki CI | [43341749039](https://github.com/jonsoku-dev/figma-flow/actions/runs/43341749039) success. 해당 릴리스 소스와 기록 검증. |
| 배포 ZIP | `13,379,910` bytes, 공개 파일 `1,348`개. 실제 다운로드의 sidecar SHA와 원본 archive가 일치. SHA-256 `b063b013f841be59902a3acabab7c5276ea5636d6f4a030ca1303640660c1380`. |
| 배포 개인정보 확인 | 실제 staging 자격 정보·control/chat token·compiler key 8개 값을 ZIP과 대조해 0건 일치. 비공개 workspace·venv·원시 readback은 ZIP에서 제외. |
| Codex 설치 | 정상 업데이트의 반환 installedPath와 CLI 목록에서 0.27.1 installed/enabled 확인. 두 manifest와 공개 파일 1,348개가 ZIP과 일치. 개인 설치 경로는 공개 기록에서 제외. |
| 일반 시작 명령 | `-B` 없이 실제 설치본의 일반 Python `check` 및 `ensure --figma-access allowed --workspace ...` 실행 성공. Codex `current`, native `files-current`. 패키지 바이트·실행 속성과 이미 검증한 generation은 그대로 유지. |
| 기존 Figma 등록·작업 | 같은 등록을 유지. 기존 task key 31개를 보존하고 독립 R8 읽기 1개를 추가해 32개. 정상 replay로 32개 generator 파일을 현 설치본과 일치시킨 뒤 같은 플러그인을 재열었음. |
| 실제 로드 runtime | 설치본 경로에서 control server를 실행한 것을 프로세스 경로로 확인. 실제 HTTP readiness의 expected/observed version·implementation·generation이 모두 0.27.1 현 세대와 일치. 단순 파일 복사 성공으로 로드를 추정하지 않음. |
| 최종 실제 Figma 읽기 | `4,820`개 node ID·24 main·2 set·494 instance·Group 2·69 variable·collection 1 유지. 전체 파일 갱신 뒤 같은 discovery schema의 node·variable·collection 원시 레코드가 앞선 실제 설치본 읽기와 정확히 일치. |
| 최종 readback | `18,787,869` bytes, SHA-256 `c8d242150e1dc2ec90bba9486b8bc155cd5b63a8759e0fc5082e491e184bd4ea`. 보호된 원시 JSON과 운영 경로는 공개하지 않음. |
| 실제 Figma UI | 최신 읽기의 server queued→claimed→native-started→result-received와 같은 실행의 로컬 요청→실행 중→읽기 완료 3단계를 확인. 두 실행을 하나로 합치지 않음. |
| Figma 버전 기록 | `Figma Flow 0.27.1 · 설치본 재검증`을 일반 UI로 저장한 뒤 버전 내역의 제목·설명·저장 시점을 다시 관찰. 독립 원격 API에 의한 cloud save attestation과 구분. |

검증 보고서가 R8 입력 manifest를 갱신해 기존 source pin이 달라진 경우에는 기존 키를 버리거나 pin을 수동 수정하지 않았다. 원래 generator 인수와 현재 revision의 `prepare --replace-expected`에 해당하는 정상 CAS admission으로 현재 입력을 다시 고정한 뒤 준비 파일을 갱신했다. 보존된 과거 revision·영수증은 새 작업의 성공으로 재분류하지 않았다.

이전 direction readback과 discovery readback은 schema가 다르다. 공통 getter 76종의 값은 동일했고, `fontFamily` binding의 `[alias]`와 `alias` 표현 256건만 동일한 단일 alias ID로 엄격히 정규화했다. 새 collection의 `owner` 관찰 metadata는 원본 instance ownership과 맞았으며 기존 공통 값은 같았다. 이후 완전 갱신된 runtime끼리의 재읽기는 정규화 없이 원시 node·variable·collection 레코드가 동일했다. JSON schema 전체가 처음부터 같았다고 주장하지 않는다.

최종 공개 파일의 Figma JS/UI와 독립 앱 소스는 0.27.0 제품 검증 이후 바뀌지 않았다. 따라서 실제 44화면·3171 leaf bbox·550 clip·314 reaction의 기존 검증은 그 동일 소스 범위의 근거로 재사용하고, 설치/입력/환경 변경은 위 별도 실행으로 확인했다. 사용자 창작·production 승인은 생성하지 않았고 기존 NATIVE_REVIEW_PENDING/DRAFT 경계를 유지했다. BOOLEAN·INSTANCE_SWAP 양성 작성, 앱 영속 SSOT, 실기기, 공개 DNS/TLS 운영, 실제 채팅 첨부 전달, 기존 61-case 전체 및 모든 312 prototype link의 GUI 실행은 이 릴리스에서 완료로 승격하지 않는다. [후속 6개 기능·설계·Cursor 작업서](../next-roadmap/README.md)는 PROPOSED다.

## v0.27.0

[상세 patch page](patches/841aa58a7f0f5fabe68aaaa7bdee1cd3ba64c988.md)는 제품 소스 `841aa58a7f0f5fabe68aaaa7bdee1cd3ba64c988`를 기록한다. `plugin.json`과 `.codex-plugin/plugin.json`은 모두 0.27.0이며 catalog에는 이 버전을 가리키는 제품 커밋이 하나 있다. 이 0.27.0 제품 소스 시점의 catalog에서 도달 가능한 커밋은 215개, 전체 페이지는 215개, 첫 부모 대비 이 변경 경로는 347개다. CHANGELOG는 짧은 기능 요약을 제공하고 상세 변경·근거·미검증 범위는 patch page 및 [최종 인수 행렬](../development-roadmap/FINAL_ACCEPTANCE.md)에 있다.

제품은 실제 TEXT 속성·너비 기반 main 재사용, 선언 variant와 Group/Frame/Auto Layout 작성, revision/hash로 연결된 작업 dependency, 원자 선택 sync, CSS/image 자산 근거, full native read·제한된 transport/진단 export를 제공한다. 독립 Little Hands Django/PostgreSQL 앱은 별도 인증·예약·운영 트랜잭션과 패키징 경계를 둔다. 이 앱의 Figma prototype은 정적 화면이다.

보고된 검증 범위는 clean archive에서 root Python 1,107개 중 1,105개 통과·2개 skip·0개 실패, PostgreSQL backend 58개, packaging 4개, design 16개, finalize Python 74개, native demo 2개 성공과 Node 299개 중 298개 통과·1개 skip·0개 실패다. 14개 local 명령은 모두 exit 0이었다. React build 및 typed runtime의 배포 파일은 원본과 byte-identical이었다. 독립 frozen improvement gate는 정확히 347개 변경 경로에서 baseline AssertionError 재현 및 target diagnostic privacy·Group Python·partial consumer Node를 통과시켰고 checkout 원본을 유지했다. 별도 native 관찰은 44 screens/4,820 nodes, Group 2개, main 24개, component set 2개, instances 494개, variables 69개, 기존 Frame clip 550개, nonempty reaction node 314개(312 product + 2 palette)의 semantic target 보존, leaf geometry 3,171개의 bbox 차이 0이다. 이는 앱·플러그인 전체의 출시 인수나 모든 prototype 링크 실행을 뜻하지 않는다.

45 AC bounded pass는 45 REQ의 전체 긍정 구현이 아니다. BOOLEAN/INSTANCE_SWAP 양성 작성과 앱의 영속 Graph SSOT는 미구현이며 NF-01/NF-04 제안 범위다. 정적 prototype의 14개 실제 GUI 조작은 Django 업무 요청이 아니다. 실기기, 사람의 art/production 승인, 공개 DNS/TLS·상용 배포, 기존 61개 회귀 전체는 검증되지 않았다. 최종 local Python·frozen improvement gate는 통과했다. 원격 release, CI 및 설치 결과는 별도 확인 전까지 pending이다.

### 0.27.0 발행·설치 관찰

`v0.27.0`은 문서 발행 커밋 `e0aeed2ce67caf6570ba37bcf0beda22165cdc32`를 가리키고 제품 소스는 `841aa58a7f0f5fabe68aaaa7bdee1cd3ba64c988`다. [발행 기록](https://github.com/jonsoku-dev/figma-flow/releases/tag/v0.27.0)은 원격 최종 검사 전 프리릴리스로 전환했다. ZIP 13,356,051 bytes의 SHA-256은 `a937dc8b2eced24868371fbd4ab424efb4fd42e27623063966e960587f66d019`이며 실제 다운로드의 sidecar 검사가 통과했다. `plugin_startup ensure`는 최초 bytecode 변경에 따른 거절 뒤 검증된 기존 캐시 복원과 `-B` 재시도로 0.26.3→0.27.0 업데이트에 성공했다. 반환된 실제 installedPath의 공개 파일 1,340개가 ZIP과 byte-identical이었다. 기존 작업 공간·서버·R8은 유지했지만 이 0.27.0 설치본에서 native 재읽기는 하지 않았다.

[Patch knowledge CI](https://github.com/jonsoku-dev/figma-flow/actions/runs/43327580949)는 성공했다. [앱 워크플로](https://github.com/jonsoku-dev/figma-flow/actions/runs/43327579170)는 YAML 문법으로 job 시작 전에 실패했고 0.27.1에서 수정한다. [전체 도구 CI](https://github.com/jonsoku-dev/figma-flow/actions/runs/43327581031)는 초기 queued 뒤 ARM hosted runner 공급 부족으로 job을 받지 못해 취소됐다. [macOS Intel 실행기 변경](patches/ee4f40a0eb3ceef5b87697a13b2768ae0dc1a67e.md)은 같은 OS 검사와 명령을 보존하며 0.27.1에서 재실행한다. 이 상태를 안정 릴리스 전체 통과로 표시하지 않는다.

## v0.26.3

[이력 UI와 고정 재현 기준](patches/fce49dadaf9600e3c9855046ba48411ee5e581c1.md), [실패 기록 수정](patches/6a50f5c0aea3e8a131e0698151875cd83102ed69.md)을 포함한다. 제품 소스 기준은6a50f5c다. 이 기록 시점에는 실제 Figma의0.26.3 후보 UI를 확인했으며 태그·ZIP·최종 Codex 설치·원격 CI는 발행 이후 실제 릴리스와 호스트 기록으로 확인한다.

작업 목록과 이력에서 현재 task revision의 마지막 상태를 분포와 정확한 수로 보여준다. 같은 dispatch의 요청·진행·결과는 host가 생성한 실행 ID와 task/revision으로 연결한다. legacy는 비연결 시간순 기록으로 남기며 전체 원본 event 요약을 펼칠 수 있다. 필터와 작업 링크는 해당 실행으로 초점을 옮긴다. 짧은 펼침 feedback과 reduced-motion CSS를 기존 테마 안에 포함한다. 다운로드·채팅·옛 revision을 현재 완료 수로 세지 않으며 제품 인수 완료율을 표시하지 않는다.

컴포넌트 속성·재사용, 의미 계층과 Frame/Group/Auto Layout, 작업 dependency, 선택 동기화, 자산 목록, 네이티브 읽기 최적화, runtime 모듈 경계, 실행 수명주기·복구8항목을 [개별 기능서·설계서·작업서27문서](../development-roadmap/README.md)로 제공한다. [Cursor 전달서](../development-roadmap/CURSOR_HANDOFF.md)에 실제 소유 코드·작업 순서·검사·보고 형식을 연결한다.

이후 [세 문구 검사 기준](patches/7260d2995764d65d736aed031ddc63323ecf4e0c.md)과 [일반 가져오기 문구 속성](patches/1f80e5d9896e85afb865919aad7dad3572be932e.md)을 추가했다. 같은 컴포넌트의 화면 문구는 반환된 TEXT 속성 key로 설정되고, 같은 패킷의 재가져오기는 기존 ID와 사용자 수정을 유지한다. 그 종료 게이트는 기준 종료 코드 1, 대상 `tests.test_figma_bridge` 25개 종료 코드 0이다. 실제 Figma 속성 패널은 새 Design 캔버스가 열리지 않아 관찰하지 못했다.

[너비 재사용 기준](patches/76a2d2b73a1d71631abe6f717073d15068c08155.md)과 [너비 공유](patches/640ff8c1a0ae1f185a60be5284558d6e7c914deb.md)는 root 너비만 다른 세 사용처를 한 main에 두고, 자식 transform·높이 차이는 별도 Layout main으로 남긴다. 그 종료 게이트는 기준 종료 코드 1, 대상 oracle 종료 코드 0이다. 실제 Figma 렌더는 관찰하지 않았다.

[선언 축 기준](patches/008c01c64e41b255c43b7e81e4029f4368b1f797.md)과 [축 연결](patches/0ff91654bd6867c816292a9fbac8561d474644d8.md)은 `axes.json`의 size·state를 기존 variant에만 연결한다. 선언되지 않은 조합·사용 설명·swap target은 만들지 않는다. 그 종료 게이트는 기준 종료 코드 1, 대상 종료 코드 0이다. 실제 Figma variant 패널은 관찰하지 않았다.

[진단 기록 기준](patches/015f440ee635d817f033dddabb504acaea69895f.md)과 [진단 기록](patches/73622ea4bd2f2b4392bcb6c75b6a7f7817c97ac2.md)은 그래프 패널에서 진단 기록을 마크다운과 JSON으로 복사하거나 저장한다. 비밀값은 가리고 노드 ID·리비전·오류·작업 식별자는 남긴다. 그 종료 게이트는 기준 종료 코드 1, 대상 종료 코드 0이다. 실제 Figma 패널은 관찰하지 않았다. RD-09 상태는 제안으로 남아 있다.

독립 검수에서 발견된 중복 실패와 remote validation 누락은 같은 고정 oracle로 실제 기준 AssertionError 종료1·대상 종료0을 확인했다. 자동 검사와 실제 브라우저320/560/840px, light/dark, 필터·키보드·빈 상태는 별도 확인했다. 실제 Figma에서 새 실행의3단계 연결과127노드·변수·collection·3이미지테이블 보존을 읽었다.15개 task key를 유지하고 UI artifact 변경에 따라 revision을 다시 생성했으므로 기존 이력은 과거 revision으로 남는다.

Python1,072개 중1,070통과·2skip, Node229개 중228통과·1skip, 데모2통과다. OS reduced-motion 설정 전환은 실제 관찰하지 않았고 CSS rule을 확인했다. 기존61개 회귀 전체, 실기기, 데스크톱 원본 첨부 UI, 실제200%확대, 클라우드 저장과 font binary 동일성은 완료로 승격하지 않는다.

## v0.26.2

v0.26.1 태그 뒤 [CSS 간접 의존성 수정](patches/f3ec102c6dbe436495ff15391f599cddfd86a449.md), [이미지 테이블과 중단 보호](patches/bd511d743a228b0a71ea4a0fc5e2a92e8c0920ff.md), [실제 생성 조사 경로 보완](patches/e179df281a870086582ad25cf649931af5a8eaa2.md), [검증 근거 보존](patches/1cfe00b16c17ebeaa4b4cc8bddbede6ecc64222d.md)을 포함한다. 코드 기준은 e179df2, 기록·스펙 근거 기준은1cfe00b이다. 이 소스 시점에는0.26.2의 원격 CI·태그·배포·최종 설치가 아직 실행 전이다. 발행 뒤 `git rev-parse v0.26.2^{commit}`와 `gh release view v0.26.2` 및 호스트의 실제 설치·읽기 기록으로 확인한다.

로컬 HTML/CSS의 중첩·인라인 `@import`, 확장자 없는 CSS, 사진·글꼴 `url()`과 부재를 추적한다. tinycss2를 선택 의존성에 추가했으며 v1/v2 입력 결과는 v3로 재준비한다. 전체 CSS cascade·동적 JS·외부 자산 수집이나 임의 HTML importer로 범위를 넓히지 않는다.

네이티브 페이지 조사마다 실제 `IMAGE.imageHash`로 바이트 읽기를 공유하고 `rasterImages` 테이블과 `rasterImageRef`를 전달한다. 여러 페이지의 테이블을 합칠 때 같은 hash의 다른 바이트는 거절한다. Python 정상화는 원본 JSON을 바꾸지 않고 복사한 행에 바이트를 해석하며 기존 인라인 읽기도 지원한다. paint/ref 일치와 원래 자산의 실제 SHA 비교는 계속 필요하다. 2,000,000바이트 동기화 한도·12MiB 제어 읽기 한도를 올리지 않았다.

실제 동일 페이지의 읽기 전후를 각5회 확인했다. 화면당 사진 수는 두 상태×두 뷰포트이므로 실제 사진 노드 수와 구분한다. 아래 값은 실제 제어 읽기에서 저장한 UTF-8 JSON 크기이며 전체 앱 동기화 완료나 모든 고유 이미지의 한도 충족을 뜻하지 않는다.

| 화면당 사진 | 실제 사진 노드 | 수정 전 바이트 | 수정 후 바이트 | 감소 |
|---|---:|---:|---:|---:|
| 1 | 4 | 947,050 | 484,869 | 48.80% |
| 6 | 24 | 4,105,712 | 560,531 | 86.35% |
| 14 | 56 | 9,157,631 | 679,650 | 92.58% |

시간 측정은 전후 교차 실행이 아니므로 속도 향상으로 판정하지 않는다. 모든 성공 표본에서 실제 사진 SHA를 확인했고, 기존 노드·변수·명세의 현재 값은 전송 표현 외에 유지됐다. 별도의 새0.26.2 패킷은 네 프레임의 정상 생성·최종 메타데이터·전체 검증, 독립56사진/8명세 전달, 같은 페이지의 재실행, 실제 Desktop 프로토타입의 두 뷰포트 왕복을 통과했다.

중단 시점에는 페이지 소유 완료 표시가 없을 수 있어 새 페이지에 논리 패킷 예약을 먼저 기록한다. 같은 미완료 논리 패킷은 렌더러가 바뀌어도 차단한다. 이전 완료 페이지의 호환성과 실제 flow 시작점·후기 메타데이터를 검사하되, 현재 명세·보드의 정상 검증을 대신하지 않는다. 실제 부분 시안의 같은 패킷 요청은 기존 페이지 ID를 포함한 오류로 거절됐고 페이지 수와127개 노드가 유지됐다. 과거 미확인 생성 응답은 성공으로 고치지 않았다. 기존 수정 경로로 빠진8명세만 복구했으며 페이지의 최종 생성 메타데이터를 임의로 복원하지 않았다. 원래 중단의 정확한 유발 원인은 확정하지 않았다.

고정 기준은 [CSS oracle](patches/ab1c8200cd77e2c24a3e322ddde643d80b179239.md), [이미지·부분 페이지 oracle](patches/ce10c8591bda9ad100c5de7a0f5323f20f5827c9.md), [생성 조사 경로 oracle](patches/3932393cfd5cdb40edf38f0ecbc8f997cf7a9bbf.md)에서 먼저 보존했다. 로컬 전체 검사는 Python1,072개 중1,070통과·2건너뜀, Node224개 중223통과·1건너뜀, 데모2통과다. 스펙 근거 변경 뒤의 별도 회귀25개도 통과했다. 중복 집계를 총수에 더하지 않는다. 원격 CI와 최종 설치는 이 제품 소스 기록 이후 별도 실행이다.

회귀61개 전체 인수 상태는 계속 unverified다. 실제 기기 없음, 데스크톱 채팅 원본 첨부 UI, 실제 브라우저200%확대, Figma 클라우드 저장·글꼴 바이너리의 독립 동일성은 이 검증의 통과 범위가 아니다. CLI `--image`는 새 합성 이미지를 실제 전달한 별도 경로이며 HTML/글꼴의 데스크톱 첨부 UX로 계산하지 않는다.

## v0.26.1

태그 `v0.26.1`의 실제 대상은 `25b17f9cc0cd13f73f4545403fbef0f9d6ba1a6c`이다. [0bd8177 자산/사진 수정](patches/0bd817701f3df66673e314007f768a6de404fd78.md), [e3bb050 지식 시스템·검증표·버전 통합](patches/e3bb0505b011f77a656e096b821c7d0d01f2990c.md), [25b17f9 기록 발행](patches/25b17f9cc0cd13f73f4545403fbef0f9d6ba1a6c.md)을 포함한다. 이후 source 문자열0.26.1을 유지한 CSS 수정은 이 태그에 들어 있지 않으며0.26.2에 포함된다.

직접 로컬 의존성 신선도와 안전한 URL 해석, 실제 네이티브 사진 바이트·형식·크기 검사, 정상 사진·글꼴 예제, reactions/clipsContent getter, 바이너리 MIME을 보완한다. 입력 결과 v2로 재준비해야 하며 임의 HTML importer·글꼴 업로드가 아니다.

검증표 `specs/regression-program/cases.json`의61개 케이스는 모두 unverified로 유지하며183개 부분 근거 참조와 연결한다. 참조가 연결됐다는 사실을 각 케이스의 전체 통과나 현재 배포의 실기기·실제 사용자 첨부 성공으로 해석하지 않는다. 해당 증거는 소유자의 로컬 자료이며 배포 Wiki에 원시 자료를 복사하지 않는다. 원시 브라우저/Figma 실행은 이 기록 보완에서 새로 실행한 결과가 아니다. 지식 시스템과 제품 전체의 실행 검사·잔여 한계는 e3bb050 상세 기록에 연결한다.

## v0.26.0

여러 네이티브 시작점·연결 기획·정밀 실측·작업 은퇴·시작 복구를 통합한다. 마지막0bd8177은 매니페스트가0.26.0이지만 v0.26.0 태그 뒤 변경이므로 0.26.1 항목으로 별도 연결한다.

태그 `v0.26.0`의 실제 대상은 `90f9195600dd54131c80a817bebdd88fd63fe52a`이다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [8f2d51b](patches/8f2d51b5a65d01a5e161a6158e4766934fc28ad0.md) feat: complete connected multi-page native review.

- [6969e5d](patches/6969e5dafccef185256c6f02f42b66b9f3636074.md) fix: isolate native intrinsic text measurements.

- [ad05cd3](patches/ad05cd323ec85de8647e81f1a5f07c1c25df50b3.md) fix: measure fresh text and retain live result readiness.

- [2bc6875](patches/2bc687579e5059cba6702bc5c4a2690c9e34b509.md) feat: archive obsolete prepared tasks by revision.

- [ea574f6](patches/ea574f67f1a2fe1ba75f1ce767829d5b6af591d2.md) fix: measure browser pixels without CSS string loss.

- [e384376](patches/e3843766a60d3356cb1964f633609fbe101fdb83.md) docs: record current native and round-trip verification.

- [a9521a8](patches/a9521a82e965865cac74777b747dd26260532173.md) fix: retain recovered native state during startup checks.

- [90f9195](patches/90f9195600dd54131c80a817bebdd88fd63fe52a.md) docs: reconcile final startup verification count.

- [0bd8177](patches/0bd817701f3df66673e314007f768a6de404fd78.md) fix: verify linked assets and native photo readback.

## v0.25.0

여러 앱 화면의 실측, 투명 제어와 분산 간격, 실행 중 작업공간 게시 차단을 연결한다. 태그 이후61c0b1e도 같은 버전 문자열을 사용하지만 태그에 포함되지 않은 후속 변경이다.

태그 `v0.25.0`의 실제 대상은 `f64d9a9e592343a0910cec236d358cd841b8e207`이다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [0ee0a24](patches/0ee0a24c5955e52dfb6f8f183bb6ac813252b446.md) Verify component evidence across mounted app screens.

- [0b2ad20](patches/0b2ad20d935fbf2d7e4d5406c806a1e12697c6a5.md) Preserve transparent controls and native distributed spacing.

- [f64d9a9](patches/f64d9a9e592343a0910cec236d358cd841b8e207.md) Keep workspace publication behind active native runs.

- [61c0b1e](patches/61c0b1ea79abda7b258459e245a1187e1ecc0314.md) Keep readable specifications, direct drafts, and panel identity on shared sources so locales, rem, and display name stay one contract. Record the regression program that locks those checks..

## v0.24.1

오래된 pairing 표식의 가져오기를 거절하고 로컬 제어 서버를 사전 확인한다. 이후 동작이나 다른 버전의 준비 상태까지 이 태그로 검증한 것으로 간주하지 않는다.

태그 `v0.24.1`의 실제 대상은 `3d44aa2aae27fc8032c7e0d88ecfa02d124cbc19`이다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [3d44aa2](patches/3d44aa2aae27fc8032c7e0d88ecfa02d124cbc19.md) Reject stale discovery imports and preflight control servers.

## v0.24.0

선택한 풍부한 디자인의 본제작·대비·native-edit·웹 동기화와 가이드 통합이 함께 들어간다. 태그는 통합 가이드 커밋을 가리키며 앞선 구현도 조상으로 포함한다.

태그 `v0.24.0`의 실제 대상은 `347a1762edc0e6738346f59d34b9a7e749659a71`이다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [9f67a2b](patches/9f67a2b638697a6a6ccc5a75353b83325bb2c38e.md) Promote selected rich designs and verify native web sync.

- [347a176](patches/347a1762edc0e6738346f59d34b9a7e749659a71.md) Unify the guide and allow the dedicated browser automatically.

## v0.23.1

컴포넌트 속성 키 복구와 앞·뒤 아이콘, 실제 문구·배치 대조를 보완한다. 정적 회귀 검사와 실제 Figma 관찰을 별도 근거로 기록한다.

태그 `v0.23.1`의 실제 대상은 `2233e0af3732229d36e806063973875a043188f5`이다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [2233e0a](patches/2233e0af3732229d36e806063973875a043188f5.md) Preserve native button icons and verify control labels.

## v0.23.0

React 작업대와 범위가 제한된 제어 relay를 도입한다. 태그 뒤의 글꼴 안내 커밋도 같은 버전을 사용하므로 배포 태그의 포함 범위와 구분한다.

태그 `v0.23.0`의 실제 대상은 `7d2f41d9652ad228d42e9a1aec813c76b4ed204d`이다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [7d2f41d](patches/7d2f41d9652ad228d42e9a1aec813c76b4ed204d.md) Build the accessible React workbench and scoped Codex control relay.

- [e4e9d5d](patches/e4e9d5d866f8805cc52181cae76b7484e4ade3b3.md) Document font setup without Computer Use.

## v0.22.0

단일 작업공간·채팅 연결·회복 경로와 텍스트 스타일 보존이 태그 없는 여러 커밋에 이어진다. 로컬 통합본이라는 원래 분류를 유지한다.

현재 기준 이 버전의 Git 태그는 없다. 릴리스 커밋을 태그로 확정할 수 없다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [bf04926](patches/bf049266356987b6abbf62533a5d3b0f9c549b8b.md) Unify prepared Figma workflows and link tasks to their Codex chat.

- [3f01ec3](patches/3f01ec317a307f179bacb8b546f3ebeecaab5a0f.md) Integrate unified Figma workspace with pinned skill distribution.

- [b52d107](patches/b52d107dbd5cbabb0524985462f924517dda1a57.md) Align installation guide with the integrated release.

- [93ec9aa](patches/93ec9aae6ed9e16508b8a9b600ec6a1bedc8e779.md) Recover relay receipts without blocking new requests.

- [791378c](patches/791378c941b08d1cd6274b690a756fa3a5c8f45e.md) Document ownership and native checks for workspace tasks.

- [9a7a37f](patches/9a7a37ff3578f0e429e23ba9549f60d40bf71042.md) Load only the existing review page before traversing it.

- [212cb0b](patches/212cb0b57719410694bd369823c679d6a26bdbf8.md) Preserve linked typography through scoped adoption and rollback.

## v0.21.1

0.20.1의 요청 경계 테스트 수정을 보존한 병합 버전이다. 당시 설치 대조 보고와 실제 배포·실행 근거는 구분한다.

현재 기준 이 버전의 Git 태그는 없다. 릴리스 커밋을 태그로 확정할 수 없다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [b1dd1d3](patches/b1dd1d3240435d48cb9f116ca4c1654f210a340c.md) Preserve upstream request-boundary test fix in 0.21.1.

## v0.21.0

Graph SSOT와 동봉 스킬 변경을 병합한 로컬 통합 버전이다. 부모 커밋을 포함한 두 갈래 이력을 대조하며 병합 자체를 별도의 런타임 검증으로 세지 않는다.

현재 기준 이 버전의 Git 태그는 없다. 릴리스 커밋을 태그로 확정할 수 없다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [e30b9a4](patches/e30b9a4ffc64f294d1404498f3c9171c313b5faa.md) Integrate graph SSOT and bundled skill setup for 0.21.0.

## v0.20.1

ad7f9b8에서 plugin.json은0.20.1, .codex-plugin/plugin.json은0.20.0으로 서로 다르다. 당시 두 값을 그대로 보존하며 현재 기록에서 소급 교정하지 않는다. 요청 크기 경계 테스트의 경쟁 제거 패치다.

태그 `v0.20.1`의 실제 대상은 `ad7f9b8604734a64f843179ed9f4f4a00bbfca9b`이다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [ad7f9b8](patches/ad7f9b8604734a64f843179ed9f4f4a00bbfca9b.md) Verify oversized request rejection before uploading its body.

## v0.20.0

병렬 작업의 매니페스트 버전과 병합 후 버전이 겹친다. Graph SSOT·동봉 스킬·원문 바이트 보존과 병합을 각 커밋으로 기록한다. 태그 대상과 버전 문자열이 같다는 사실은 동일 diff를 뜻하지 않는다.

태그 `v0.20.0`의 실제 대상은 `3c6a0f004ed0a1994a55bc98e59f0efa7647d377`이다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [b605165](patches/b605165745eee3a4d1f94c3a8677f05a4d7302e3.md) Use pinned bundled skills and remove music taste.

- [0173535](patches/01735351c2d82f1372442192b9bf14fa6f049a74.md) Preserve vendored bytes across Git checkouts.

- [9d10cff](patches/9d10cff7bc1b7287e8eb24e8ad56ff915302cf89.md) Integrate current main without replacing concurrent repository work.

- [8c94145](patches/8c9414594854f99a2d57d00088383f901e465409.md) Document graph-owned component design and synchronization scope.

- [3c6a0f0](patches/3c6a0f004ed0a1994a55bc98e59f0efa7647d377.md) Make canonical graph synchronization the release entry point.

- [ad7f9b8](patches/ad7f9b8604734a64f843179ed9f4f4a00bbfca9b.md) Verify oversized request rejection before uploading its body.

## v0.19.1

태그 없는 로컬 업데이트다. a787647의 브라우저 설정과 b27dffc의 동봉 원문은 같은 매니페스트 버전이지만 별도 변경이다. 기존 CHANGELOG의 설치 경로 수정과 이 커밋 관측을 구분한다.

현재 기준 이 버전의 Git 태그는 없다. 릴리스 커밋을 태그로 확정할 수 없다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [a787647](patches/a787647678eb3d8369bbdc9930a18b90427ed122.md) Add Unslop review and portable browser MCP setup.

- [b27dffc](patches/b27dffc2e923347831d30368faaf8136f2cc3b54.md) Vendor pinned design skill sources and licenses.

## v0.19.0

CHANGELOG는 Unslop·브라우저 설정을 설명하지만 당시 4a6314c의 매니페스트는 Graph SSOT 작업에도 이 버전을 쓴다. 버전만으로 변경 소유 범위를 추정하지 않고 각 커밋의 실제 diff를 확인한다.

현재 기준 이 버전의 Git 태그는 없다. 릴리스 커밋을 태그로 확정할 수 없다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [4a6314c](patches/4a6314c0584daf8ae1615ea73d8e3d79b60a73f6.md) Make graph tokens canonical for scoped native and web component sync.

## v0.18.2

실제 글자 기하·재사용 제어·pluginData 분할과 설치 안내를 보완한다. 버전 이름은 실제 기기 실행 결과의 증거로 쓰지 않는다.

태그 `v0.18.2`의 실제 대상은 `10a379463f5bfa8af845420d3c3936b4b211596d`이다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [10a3794](patches/10a379463f5bfa8af845420d3c3936b4b211596d.md) Verify real Figma text geometry and preserve design system controls.

- [1f8d203](patches/1f8d203dff972a1c98b8b2a49d5d0d20a838d80e.md) docs: add private setup and Figma onboarding.

## v0.18.1

첫 공개 릴리스로 구현과 설치 가이드·CI를 가져온다. 뒤따르는 CI 실행 환경 수정도 같은 버전 문자열을 쓰며 태그 포함 여부는 커밋 조상 관계로 확인한다.

태그 `v0.18.1`의 실제 대상은 `f18f8f53dfdadd89db0781d13d404ab4b8bc3d0c`이다.

당시 매니페스트에서 이 버전이 관찰된 커밋은 다음과 같다.

- [aa3acdd](patches/aa3acddf626642b7bf0db2f04730cab9cc533a4b.md) Release Figma Flow 0.18.1 with the desktop setup guide.

- [d7b345b](patches/d7b345b57af0ae0ed73b50db0740696fe2bd46b2.md) Install the real Codex sandbox CLI in CI.

- [f18f8f5](patches/f18f8f53dfdadd89db0781d13d404ab4b8bc3d0c.md) Run confinement checks with the native CLI on macOS.

## v0.18.0

CHANGELOG가 보존한 로컬 릴리스다. canonical Git에는 이 버전의 독립 커밋이 없고 다음0.18.1에서 구현이 일괄 반입된다. 삭제 전 bundle의 [0.18.0 구현](legacy/patches/f33249fa960d8666dfda75be5b493de4846bb6a4.md)은 아래 보존 이력에서 정확한 전체 커밋과 대조한다. canonical과 별도 계보를 섞어 버전 태그를 만들지 않는다.

현재 기준 이 버전의 Git 태그는 없다. 릴리스 커밋을 태그로 확정할 수 없다.

매니페스트와 대응하는 원본 커밋은 미상이다. [초기 Git 기준선](patches/07d32a81eb3523babd7d4039cdb6a39857b7517c.md)과 다음 버전의 일괄 반입 기록을 참조한다.

## 전체 커밋 연결

버전 추정과 무관하게 루트·merge·문서 수정까지 모든 도달 가능한 커밋을 연결한다.

- [07d32a8](patches/07d32a81eb3523babd7d4039cdb6a39857b7517c.md) first commit.

- [aa3acdd](patches/aa3acddf626642b7bf0db2f04730cab9cc533a4b.md) Release Figma Flow 0.18.1 with the desktop setup guide.

- [d7b345b](patches/d7b345b57af0ae0ed73b50db0740696fe2bd46b2.md) Install the real Codex sandbox CLI in CI.

- [f18f8f5](patches/f18f8f53dfdadd89db0781d13d404ab4b8bc3d0c.md) Run confinement checks with the native CLI on macOS.

- [10a3794](patches/10a379463f5bfa8af845420d3c3936b4b211596d.md) Verify real Figma text geometry and preserve design system controls.

- [1f8d203](patches/1f8d203dff972a1c98b8b2a49d5d0d20a838d80e.md) docs: add private setup and Figma onboarding.

- [a787647](patches/a787647678eb3d8369bbdc9930a18b90427ed122.md) Add Unslop review and portable browser MCP setup.

- [b27dffc](patches/b27dffc2e923347831d30368faaf8136f2cc3b54.md) Vendor pinned design skill sources and licenses.

- [b605165](patches/b605165745eee3a4d1f94c3a8677f05a4d7302e3.md) Use pinned bundled skills and remove music taste.

- [0173535](patches/01735351c2d82f1372442192b9bf14fa6f049a74.md) Preserve vendored bytes across Git checkouts.

- [4a6314c](patches/4a6314c0584daf8ae1615ea73d8e3d79b60a73f6.md) Make graph tokens canonical for scoped native and web component sync.

- [9d10cff](patches/9d10cff7bc1b7287e8eb24e8ad56ff915302cf89.md) Integrate current main without replacing concurrent repository work.

- [8c94145](patches/8c9414594854f99a2d57d00088383f901e465409.md) Document graph-owned component design and synchronization scope.

- [3c6a0f0](patches/3c6a0f004ed0a1994a55bc98e59f0efa7647d377.md) Make canonical graph synchronization the release entry point.

- [e30b9a4](patches/e30b9a4ffc64f294d1404498f3c9171c313b5faa.md) Integrate graph SSOT and bundled skill setup for 0.21.0.

- [ad7f9b8](patches/ad7f9b8604734a64f843179ed9f4f4a00bbfca9b.md) Verify oversized request rejection before uploading its body.

- [b1dd1d3](patches/b1dd1d3240435d48cb9f116ca4c1654f210a340c.md) Preserve upstream request-boundary test fix in 0.21.1.

- [bf04926](patches/bf049266356987b6abbf62533a5d3b0f9c549b8b.md) Unify prepared Figma workflows and link tasks to their Codex chat.

- [3f01ec3](patches/3f01ec317a307f179bacb8b546f3ebeecaab5a0f.md) Integrate unified Figma workspace with pinned skill distribution.

- [b52d107](patches/b52d107dbd5cbabb0524985462f924517dda1a57.md) Align installation guide with the integrated release.

- [93ec9aa](patches/93ec9aae6ed9e16508b8a9b600ec6a1bedc8e779.md) Recover relay receipts without blocking new requests.

- [791378c](patches/791378c941b08d1cd6274b690a756fa3a5c8f45e.md) Document ownership and native checks for workspace tasks.

- [9a7a37f](patches/9a7a37ff3578f0e429e23ba9549f60d40bf71042.md) Load only the existing review page before traversing it.

- [212cb0b](patches/212cb0b57719410694bd369823c679d6a26bdbf8.md) Preserve linked typography through scoped adoption and rollback.

- [7d2f41d](patches/7d2f41d9652ad228d42e9a1aec813c76b4ed204d.md) Build the accessible React workbench and scoped Codex control relay.

- [e4e9d5d](patches/e4e9d5d866f8805cc52181cae76b7484e4ade3b3.md) Document font setup without Computer Use.

- [2233e0a](patches/2233e0af3732229d36e806063973875a043188f5.md) Preserve native button icons and verify control labels.

- [9f67a2b](patches/9f67a2b638697a6a6ccc5a75353b83325bb2c38e.md) Promote selected rich designs and verify native web sync.

- [347a176](patches/347a1762edc0e6738346f59d34b9a7e749659a71.md) Unify the guide and allow the dedicated browser automatically.

- [3d44aa2](patches/3d44aa2aae27fc8032c7e0d88ecfa02d124cbc19.md) Reject stale discovery imports and preflight control servers.

- [0ee0a24](patches/0ee0a24c5955e52dfb6f8f183bb6ac813252b446.md) Verify component evidence across mounted app screens.

- [0b2ad20](patches/0b2ad20d935fbf2d7e4d5406c806a1e12697c6a5.md) Preserve transparent controls and native distributed spacing.

- [f64d9a9](patches/f64d9a9e592343a0910cec236d358cd841b8e207.md) Keep workspace publication behind active native runs.

- [61c0b1e](patches/61c0b1ea79abda7b258459e245a1187e1ecc0314.md) Keep readable specifications, direct drafts, and panel identity on shared sources so locales, rem, and display name stay one contract. Record the regression program that locks those checks..

- [8f2d51b](patches/8f2d51b5a65d01a5e161a6158e4766934fc28ad0.md) feat: complete connected multi-page native review.

- [6969e5d](patches/6969e5dafccef185256c6f02f42b66b9f3636074.md) fix: isolate native intrinsic text measurements.

- [ad05cd3](patches/ad05cd323ec85de8647e81f1a5f07c1c25df50b3.md) fix: measure fresh text and retain live result readiness.

- [2bc6875](patches/2bc687579e5059cba6702bc5c4a2690c9e34b509.md) feat: archive obsolete prepared tasks by revision.

- [ea574f6](patches/ea574f67f1a2fe1ba75f1ce767829d5b6af591d2.md) fix: measure browser pixels without CSS string loss.

- [e384376](patches/e3843766a60d3356cb1964f633609fbe101fdb83.md) docs: record current native and round-trip verification.

- [a9521a8](patches/a9521a82e965865cac74777b747dd26260532173.md) fix: retain recovered native state during startup checks.

- [90f9195](patches/90f9195600dd54131c80a817bebdd88fd63fe52a.md) docs: reconcile final startup verification count.

- [0bd8177](patches/0bd817701f3df66673e314007f768a6de404fd78.md) fix: verify linked assets and native photo readback.

## 별도 보존 계보

[삭제 전 bundle의 조사와 이식 근거](legacy/README.md), [19개 head와 추가39개 커밋 목록](legacy/index.md)을 연결한다. 이전0.18.1 head와 canonical aa3acdd는 전체 tree가 같지만 서로 다른 커밋이다.
