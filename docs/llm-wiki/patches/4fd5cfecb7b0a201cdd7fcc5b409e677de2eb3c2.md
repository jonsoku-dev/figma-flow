<!-- patch-knowledge
{"commit":"4fd5cfecb7b0a201cdd7fcc5b409e677de2eb3c2","diff_sha256":"c634f9487820ba57d6801edcd529b18a4720afad45554fe59f79087243a0cb79","files":["tests/test_asset_library.py","tools/asset_library.py"],"parents":["4696bb1ca6fa7dfd1d538e415ab333d0a28ab350"],"subject":"feat(asset-library): resolve published Figma assets on demand","tree":"6caa219abc015198c2e4fe601230ccaa21efbbfb","versions":[{"path":"plugin.json","version":"1.1.2"},{"path":".codex-plugin/plugin.json","version":"1.1.2"}]}
-->

# 게시된 Figma 에셋을 REST에서 조회

## 문제와 계기

기록 대상은 `4fd5cfecb7b0a201cdd7fcc5b409e677de2eb3c2`이다. 원본 Design 파일의 링크로 에셋을 재사용하려면 파일 키, 노드 ID, 게시 컴포넌트 키를 구분해야 한다. 노드 콘텐츠 조회와 렌더 URL 발급이 실패하는 단계도 각각 확인할 필요가 있다.

## 결과 동작

`resolve`가 게시 컴포넌트와 세트를 조회하고 파일·종류·이름·키·노드 조건으로 후보를 좁힌다. `diagnose`는 노드 조회, 렌더 URL 발급, SVG 다운로드 결과를 따로 반환한다.

## 변경 파일과 인터페이스

`tools/asset_library.py`에 두 명령을 추가했다. 기본 PAT는 `X-Figma-Token`, OAuth는 `Authorization`으로 API에 보낸다. 두 명령 모두 자격 증명을 `FIGMA_TOKEN`에서 읽는다.

## 설계 이유와 출처

API 요청과 렌더 파일 다운로드의 접근 범위가 다르다. 다운로드는 허용 호스트에서 토큰 없이 수행한다. 리디렉션을 막고 응답 바이트를 제한하며, 결과에 토큰이나 서명 URL을 싣지 않는다.

## 호환성·이관·복구

조회할 수 없는 경우에만 명시한 `--fallback-key`를 `verified: false`로 돌려줄 수 있다. 성공한 조회에서 일치 항목이 없으면 그 결과를 유지한다. 실제 가져오기는 서명된 `find`에서 키를 다시 확인한다.

## 검증과 미검증

`tests/test_asset_library.py`는 모의 REST 응답으로 키 필터, 403 단계 구분, 잘못된 SVG, 응답 제한과 리디렉션 거절을 검사한다. 실제 계정 권한, 발급된 URL과 라이브러리 응답은 확인하지 않았다.

## 한계와 후속 개선

`resolve`는 열거할 파일을 최대 8개 받는다. 조회 성공은 사용 권리나 Figma에서의 라이브러리 활성화 상태를 판정하지 않는다.

## 관련 기록

[네이티브 검색과 배치](477569a544fe54c8da0fd1ab8d118a16f9807532.md) · [에셋 교환 사용 안내](../../asset-exchange.md)
