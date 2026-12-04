<!-- patch-knowledge
{"commit":"bb3b9723cc7177d1d9cddaecae7cd4b658aa7dee","diff_sha256":"c77d832396820da93b0ac5681089cde3bdf27a788c10f98af418dc2432926283","files":["docs/llm-wiki/catalog.json","docs/llm-wiki/patches/22e049b9ee4dcca610681564836c8cd05828c2df.md","docs/llm-wiki/patches/2889f08e5bfe9ca35de75c9b19dfffb4fb350f3d.md","docs/llm-wiki/patches/3dafd59c22c9efdaf3c7658cead71c8c1848997c.md","docs/llm-wiki/patches/7dfbd17ae6f98b6ad10b3a363265895a7e1931df.md","docs/llm-wiki/patches/964aa1ac072b11eea51618bea660e82ec2715b85.md","docs/llm-wiki/patches/c67e3f0b6a6a0a08486195d01ed1c15e41edf919.md","docs/llm-wiki/patches/c9fd9c0e626b8ce284d91734764fe5317db6061d.md","docs/llm-wiki/patches/d71e8fb11c7a0bc0a621c05afdf9889e5fb996ec.md","docs/llm-wiki/patches/f444b54762e2711e320d7125d644c9ad90eca582.md","docs/llm-wiki/releases.md"],"parents":["3dafd59c22c9efdaf3c7658cead71c8c1848997c"],"subject":"docs(wiki): record Figma Flow 1.7.0 release candidate","tree":"ab3d279fef49c68f1f51a369cd3879786facfb8b","versions":[{"path":"plugin.json","version":"1.7.0"},{"path":".codex-plugin/plugin.json","version":"1.7.0"}]}
-->

# 초기 1.7.0 릴리스 후보 증거 보존

기록 커밋 `bb3b9723cc7177d1d9cddaecae7cd4b658aa7dee`

## 문제와 계기

필수 시작 검사와 전체 마켓플레이스 설치 보완의 로컬 관측을 후보 소스에 연결할 필요가 있었다.

## 결과 동작

1.7.0 대조표와 아홉 SHA 페이지를 추가하고 미게시 1.6.1의 호스팅 실패를 보존했다.

## 변경 파일과 인터페이스

`docs/llm-wiki/catalog.json`, `docs/llm-wiki/releases.md` 및 SHA별 패치 페이지를 갱신했다.

## 설계 이유와 출처

공유 마켓플레이스 설치, 루프백 합성 폴링 및 실제 Desktop 관측은 실행 환경과 커밋을 명시해 기록한다.

## 호환성·이관·복구

기존 1.6.1 앵커와 후보 기록 링크를 보존했다. 제품과 실행 환경을 변경하는 커밋은 아니다.

## 검증과 미검증

당시 770개 커밋 동기화, 신규 아홉 페이지 본문·해시, Markdown 문서 818개의 링크를 검사했다.

## 한계와 후속 개선

이 기록은 `3dafd59c22c9efdaf3c7658cead71c8c1848997c`를 기준으로 작성했다. 이후 Desktop 검증 및 정본 계보 요구는 1.7.0 대조표에 추가했다.

## 관련 기록

[초기 소스](3dafd59c22c9efdaf3c7658cead71c8c1848997c.md) · [1.7.0 대조표](../releases.md#v1.7.0)
