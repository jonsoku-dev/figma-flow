<!-- patch-knowledge
{"commit":"154cb8cc3f95abbac922917d0cb801e1eeeeadaa","diff_sha256":"0812720dc94a1b66e9316a8fbee3d048e7b3593e974a5a5e0241f25303da3045","files":["docs/llm-wiki/catalog.json","docs/llm-wiki/patches/55518235ad093481c4e6b13e7393844c2f65685d.md","docs/llm-wiki/patches/8f9631a11fe60969d32e4b595f4a2e292f590e65.md","docs/llm-wiki/patches/92ded21c3769b6a580be5fe898671ebfafe19d05.md","docs/llm-wiki/patches/bdb088aecd09e4f12182cebae27c3ffcf315eeb0.md","docs/llm-wiki/releases.md"],"parents":["bdb088aecd09e4f12182cebae27c3ffcf315eeb0"],"subject":"docs(wiki): record keyless Figma Flow 1.8.0 release evidence","tree":"d1393024e43e8021314b0e5d8c5cd73da7bf848a","versions":[{"path":"plugin.json","version":"1.8.0"},{"path":".codex-plugin/plugin.json","version":"1.8.0"}]}
-->

# 1.8.0 키 없는 검증 기록 발행

기록 커밋 `154cb8cc3f95abbac922917d0cb801e1eeeeadaa`

## 문제와 계기

SSH 실험과 키 없는 최종 설계의 근거를 설치 운영자가 각각 확인할 수 있도록 1.8.0 대조표를 갱신했다.

## 결과 동작

공식 ZIP과 실제 Git 승인 영수증 검증, 첫 후보의 README CI 실패와 동일 검사에서 수정 후 성공을 버전 기록에 연결했다.

## 변경 파일과 인터페이스

`docs/llm-wiki/catalog.json`, `docs/llm-wiki/releases.md` 및 첫 후보·인수 기준·키 없는 구현의 전체 SHA 패치 기록을 바꿨다.

## 설계 이유와 출처

HTTPS 응답을 고정한 조직 Git 통합 검사와 실제 공개 HTTPS ZIP 확인을 각각의 검사 범위로 남겼다.

## 호환성·이관·복구

이전 앵커와 v1.7.0 공개 ZIP의 다이제스트를 유지하고 SSH 실험 결과에 과거 기록임을 표시했다.

## 검증과 미검증

정확한 제품 SHA에서 793건을 동기화하고 페이지 해시, 필수 섹션, 링크와 보존 이력을 점검했다.

## 한계와 후속 개선

후속 릴리스 프로필 검사에서 발견한 인라인 제한 값 수정은 별도 소스 커밋으로 연결한다.

## 관련 기록

[1.8.0 대조표](../releases.md#v1.8.0) · [키 없는 구현](bdb088aecd09e4f12182cebae27c3ffcf315eeb0.md)
