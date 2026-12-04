<!-- patch-knowledge
{"commit":"bdb088aecd09e4f12182cebae27c3ffcf315eeb0","diff_sha256":"1a06cc707ed13a514321f660e11c43faed124990c157aa94bf2226c310b346ae","files":[".github/workflows/fork-release-lineage.yml",".github/workflows/reference-guard.yml",".github/workflows/snapshot-manifest.yml","AGENTS.md","CHANGELOG.md","CONSTITUTION.md","CONTRIBUTING.md","README.md","docs/guide.md","docs/site/docs/user/quickstart.md","docs/site/i18n/ja/docusaurus-plugin-content-docs/current/user/quickstart.md","library/delivery/fork-release-lineage.yml.in","library/delivery/graph.json","library/delivery/reference-guard.yml.in","library/delivery/snapshot-manifest.yml.in","library/docs-site/404.html","library/docs-site/assets/js/94c19817.083546d5.js","library/docs-site/assets/js/94c19817.c2a5bb78.js","library/docs-site/assets/js/main.6fa9caa6.js","library/docs-site/assets/js/main.6fa9caa6.js.LICENSE.txt","library/docs-site/assets/js/main.d13572eb.js","library/docs-site/assets/js/main.d13572eb.js.LICENSE.txt","library/docs-site/assets/js/runtime~main.02138aaf.js","library/docs-site/assets/js/runtime~main.77e42ec5.js","library/docs-site/dev/architecture/index.html","library/docs-site/dev/index.html","library/docs-site/dev/llm-access/index.html","library/docs-site/dev/local-development/index.html","library/docs-site/dev/release/index.html","library/docs-site/index.html","library/docs-site/ja/404.html","library/docs-site/ja/assets/js/001ba717.e25b108b.js","library/docs-site/ja/assets/js/001ba717.e6a80239.js","library/docs-site/ja/assets/js/main.397736a2.js","library/docs-site/ja/assets/js/main.397736a2.js.LICENSE.txt","library/docs-site/ja/assets/js/main.65002ab0.js","library/docs-site/ja/assets/js/main.65002ab0.js.LICENSE.txt","library/docs-site/ja/assets/js/runtime~main.7d2df10d.js","library/docs-site/ja/assets/js/runtime~main.f987e152.js","library/docs-site/ja/dev/architecture/index.html","library/docs-site/ja/dev/index.html","library/docs-site/ja/dev/llm-access/index.html","library/docs-site/ja/dev/local-development/index.html","library/docs-site/ja/dev/release/index.html","library/docs-site/ja/index.html","library/docs-site/ja/llms-full.txt","library/docs-site/ja/search/index.html","library/docs-site/ja/user/index.html","library/docs-site/ja/user/quickstart.md","library/docs-site/ja/user/quickstart/index.html","library/docs-site/ja/user/troubleshooting/index.html","library/docs-site/ja/user/workflows/index.html","library/docs-site/llms-full.txt","library/docs-site/search/index.html","library/docs-site/user/index.html","library/docs-site/user/quickstart.md","library/docs-site/user/quickstart/index.html","library/docs-site/user/troubleshooting/index.html","library/docs-site/user/workflows/index.html","skills/figma-flow/SKILL.md","skills/figma-plugin-setup/SKILL.md","skills/graph-ssot/SKILL.md","specs/startup-freshness/graph.json","specs/startup-freshness/request.md","specs/startup-freshness/screen-spec.md","specs/startup-freshness/spec.md","tools/fork_release_policy.py","tools/major_release.py","tools/plugin_startup.py","tools/snapshot_provenance.py"],"parents":["55518235ad093481c4e6b13e7393844c2f65685d"],"subject":"feat: verify snapshots against public ZIPs and protected organization approval refs","tree":"6d206176ce60c99e0135c85e2b16baa363b336a0","versions":[{"path":"plugin.json","version":"1.8.0"},{"path":".codex-plugin/plugin.json","version":"1.8.0"}]}
-->

# 공식 ZIP과 조직 승인으로 스냅샷 검증

기록 커밋 `bdb088aecd09e4f12182cebae27c3ffcf315eeb0`

## 문제와 계기

정본과 조직의 SSH 서명 키 등록이 필요했던 첫 후보를 키 없는 운영 방식으로 변경했다.

## 결과 동작

정본의 최신 안정 버전 및 공식 ZIP을 대조한 뒤, 조직 승인 태그의 영수증과 패키지 영수증이 정확히 같고 파일·실행 권한이 일치할 때만 스냅샷을 허용한다.

## 변경 파일과 인터페이스

`tools/snapshot_provenance.py`의 `plan`·`prepare`, `tools/fork_release_policy.py`의 조직 Git 승인 조회, ZIP·설치 시작 검사, CI와 두 언어 안내를 갱신했다.

## 설계 이유와 출처

정본의 공개 릴리스 API에 게시된 ZIP SHA-256과 정본 커밋을 신뢰의 근거로 삼고 조직 승인과 배포 후보를 별도 Git 참조로 확인한다.

## 호환성·이관·복구

기존 Git 포크는 조상 검사를 사용한다. 증명이 없는 독립 저장소는 1.8.0 설치 전에 보호된 조직 승인 태그를 준비해야 한다.

## 검증과 미검증

실제 공개 v1.7.0 ZIP과 조직 Git 승인 경로로 통합 검사 6개 및 핵심 검사 8개가 통과했다. 초기 호스팅 후보에서 실패한 README 필수 문구 검사는 같은 단언을 유지한 채 소스 수정 후 통과했다.

## 한계와 후속 개선

실제 운영 조직의 보호 규칙 적용과 새 1.8.0 설치본의 Figma 인수는 별도 환경에서 확인해야 한다.

## 관련 기록

[고정 검사](55518235ad093481c4e6b13e7393844c2f65685d.md) · [1.8.0 버전 대조표](../releases.md#v1.8.0) · [조직 배포](../../../CONTRIBUTING.md#keyless-snapshot-distribution)
