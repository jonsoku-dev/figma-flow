<!-- patch-knowledge
{"commit":"109b257c718cfe5baf9ff1fbad0efa44cb79b20a","diff_sha256":"49ebc73c09c3c1cfdfe2a65b4781d5425e0a6657f7133993ca327b8688b8b34f","files":["CHANGELOG.md","docs/guide.md","specs/README.md","specs/metrics-export/graph.json","specs/metrics-export/spec.md","tests/test_metrics_insights_cli.py","tools/figma_control.py","tools/metrics/hub.py"],"parents":["57d1666d8c05511f9ab96dbd4bccca40f5770a25"],"subject":"feat(metrics): wire accepted local context into stable diagnostics","tree":"a0a805760ade4be2b8293cc5d979dd87d1bc3f2e","versions":[{"path":"plugin.json","version":"1.3.0"},{"path":".codex-plugin/plugin.json","version":"1.3.0"}]}
-->

# feat(metrics): wire accepted local context into stable diagnostics

## 문제와 계기

검증된 비밀값 필터를 실제 수락 결과의 기록 시점에 연결할 필요가 있었다.

## 결과 동작

작업 건수에만 로컬 문맥을 붙인다. Figma 원본 읽기, 기존 제어 영수증과 집계 출력을 유지한다.

## 변경 파일과 인터페이스

`tools/figma_control.py`, `tools/metrics/hub.py`와 `specs/metrics-export/graph.json`에서 기록 경로를 연결했다.

## 설계 이유와 출처

상태와 리비전이 확인된 제어 요청만 사용한다. 작업 내역과 외부 집계를 별도로 구성한다.

## 호환성·이관·복구

컨트롤 설정을 대조할 수 없으면 텍스트를 기록하지 않는다. 명시적 비활성 설정을 유지한다.

## 검증과 미검증

실제 CLI와 모의 목적지, 소유자 파일 접근, 레거시 설정, signed result 테스트 50개를 통과했다.

## 한계와 후속 개선

리뷰에서 합성 짧은 값과 인코딩된 URL을 더 가려야 하는 경우를 재현했다. 후속 검사를 추가했다.

## 관련 기록

원본 Git 커밋은 `109b257c718cfe5baf9ff1fbad0efa44cb79b20a`이다. 전체 인수 범위는 [1.3.0 버전 기록](../releases.md#v1.3.0)에서 확인한다.
