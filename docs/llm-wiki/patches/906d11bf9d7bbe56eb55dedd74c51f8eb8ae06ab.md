<!-- patch-knowledge
{"commit":"906d11bf9d7bbe56eb55dedd74c51f8eb8ae06ab","diff_sha256":"abc02b0098f7d427a29fd7f569683ea03520d68102c6ea1e878e123d34c28126","files":["docs/llm-wiki/catalog.json","docs/llm-wiki/patches/5f76603ae53ea923a505b4f4fdb6c076240f2198.md","docs/llm-wiki/patches/e3700a9b37c9cbe20b12a0234728c123281b14c3.md","docs/llm-wiki/releases.md"],"parents":["e3700a9b37c9cbe20b12a0234728c123281b14c3"],"subject":"docs(wiki): record Figma Flow 1.6.0 release preparation","tree":"bb9305ab711899774b167efe127ecdc8270b5516","versions":[{"path":"plugin.json","version":"1.6.0"},{"path":".codex-plugin/plugin.json","version":"1.6.0"}]}
-->
# 첫 1.6.0 후보의 Wiki 발행

## 문제와 계기

제품 소스에 기록된 1.6.0 변경과 기존 문서 검증 결과를 하나의 버전 절에서 비교할 수 있도록 첫 후보 Wiki를 발행했다.

## 결과 동작

버전 대조표에 v1.6.0 앵커와 이전 내장 문서 앵커를 두고, 준비 단계의 실행과 1.6.0 후보 소스에서 확인한 결과를 연결했다.

## 변경 파일과 인터페이스

`docs/llm-wiki/catalog.json`과 `docs/llm-wiki/releases.md`를 갱신했다. 기존 이중 언어 문서 기록 발행과 1.6.0 제품 소스의 패치 페이지를 추가했다.

## 설계 이유와 출처

제품 커밋 `e3700a9b37c9cbe20b12a0234728c123281b14c3`를 카탈로그 소스로 고정했다. 원본 Git 객체와 문서 페이지 해시를 함께 기록해 같은 후보의 출처를 재확인할 수 있게 했다.

## 호환성·이관·복구

기존 `unreleased-bundled-docs` 앵커로 새 버전 절을 열 수 있다. Wiki 발행 커밋의 변경 범위는 문서 기록 네 파일이다.

## 검증과 미검증

정본 페이지 752개와 보존 계보의 구조를 확인했고 기록 검사 41개를 통과했다. 이후 원격 main의 Test Figma Flow 실행 47046139136은 1,855개 실행, 6개 건너뜀, 문서 기동 오류 한 건을 기록했다. [호스팅 CI 실행](https://github.com/jonsoku-dev/figma-flow/actions/runs/47046139136)

## 한계와 후속 개선

CI 오류는 `tests/test_open_docs.py`의 5초 준비 대기에서 발생한 `_queue.Empty`였다. 당시 태그 발행 전이었으며, 실패 재현과 루프백 서버 수정이 후속 후보에 들어갔다.

## 관련 기록

Wiki 발행은 `906d11bf9d7bbe56eb55dedd74c51f8eb8ae06ab`이다. [1.6.0 후보 소스](e3700a9b37c9cbe20b12a0234728c123281b14c3.md) · [실패 재현](5a70397468e7f9449512e6a1edb2510ab16fb9b7.md)
