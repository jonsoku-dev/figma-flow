<!-- patch-knowledge
{"commit":"acd8de125ddb66bc7f8ca0e1ec5bceec6d472d10","diff_sha256":"ece921c76bf761c3b2432ff9b871fefdc917c4f1c43c6b83be77e12794cf2912","files":["CHANGELOG.md","docs/guide.md","examples/graph-ssot/README.md","library/figma-api/coverage-baseline.json","specs/live-change-sync/graph.json","specs/live-change-sync/spec.md"],"parents":["e2b166b2c9ee7d1f9be10fa9ee68681011f1eeed"],"subject":"docs(sync): bind reconnect and recovered receipt acceptance","tree":"52eab36f9cf58806346339b2e242376fc6e38cce","versions":[{"path":"plugin.json","version":"1.5.3"},{"path":".codex-plugin/plugin.json","version":"1.5.3"}]}
-->

# docs(sync): bind reconnect and recovered receipt acceptance

## 문제와 계기

사용자가 재연결과 보고서 복구의 새 인수 조건을 찾을 수 있도록 기록할 필요가 있었다.

## 결과 동작

사용 가이드와 요구사항 그래프에서 커서·공백, 원래 보고서에 맞는 복구 조건을 확인할 수 있다.

## 변경 파일과 인터페이스

CHANGELOG와 가이드·예제 및 인수 그래프를 갱신했다. 정적 SDK 범위 지문에서 두 브리지 소스 해시를 다시 생성했다.

`docs/guide.md`, `specs/live-change-sync/graph.json`과 `library/figma-api/coverage-baseline.json`을 실제 소스에 맞췄다.

## 설계 이유와 출처

기존 정적 API 분류는 유지하고 변경한 실제 파일을 검증 기준에 연결한다.

## 호환성·이관·복구

새 릴리스의 스킬, 기존 실행 명령과 고정 플러그인 ID를 제공한다.

## 검증과 미검증

명세 인수 연결과 TypeScript 고정 버전으로 정적 범위 대조를 통과했다.

## 한계와 후속 개선

정적 범위 검사는 Figma 런타임에서의 읽기를 증명하지 않는다.

## 관련 기록

[1.5.3 검증 기록](../releases.md#v1.5.3)의 관련 실행과 Git 근거를 확인한다. 원본 커밋은 `acd8de125ddb66bc7f8ca0e1ec5bceec6d472d10`이다.
