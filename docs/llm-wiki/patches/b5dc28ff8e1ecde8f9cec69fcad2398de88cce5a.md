<!-- patch-knowledge
{"commit":"b5dc28ff8e1ecde8f9cec69fcad2398de88cce5a","diff_sha256":"f163ef73765c9140734709c5fd245b889b334e1bdfba313bb1c40537419ffad9","files":["library/figma-api/coverage-baseline.json"],"parents":["b770844ecb1fefef5b5053436ae0b973c69e7576"],"subject":"chore(api): refresh pinned coverage source hashes for relay host changes","tree":"2d475606bafa58b8ac6a0a7eb2efb6face51c1f1","versions":[{"path":"plugin.json","version":"1.2.1"},{"path":".codex-plugin/plugin.json","version":"1.2.1"}]}
-->

# 릴레이 호스트 변경에 맞춘 API 기준선 해시 갱신

## 문제와 계기

기록 대상은 `b5dc28ff8e1ecde8f9cec69fcad2398de88cce5a`이다. `workspace_control.js`와 `workspace_host.js`가 바뀌어 고정한 Figma API 사용 기준선의 원본 해시가 맞지 않았다.

## 결과 동작

기준선이 두 파일의 현재 해시를 기록한다. API 사용 위치와 분류는 그대로다.

## 변경 파일과 인터페이스

`library/figma-api/coverage-baseline.json`의 두 `sha256` 값만 바꿨다.

## 설계 이유와 출처

공식 TypeScript 5.9.3 선언으로 다시 생성했다. 해시 외의 항목을 비교해 사용 위치와 분류가 바뀌지 않았음을 확인한 뒤 해시만 반영했다.

## 호환성·이관·복구

기준선 메타데이터만 바뀌었고 API 사용 분류나 런타임 동작은 바뀌지 않았다.

## 검증과 미검증

작성 작업자가 `figma_api_inventory` 기준선 검사와 `sha256` 필드를 뺀 JSON 비교 결과를 보고했다. 이 기록 작업에서는 다시 실행하지 않았다.

## 한계와 후속 개선

정적 사용 목록은 실행 시 동작을 증명하지 않는다.

## 관련 기록

[호스트 수정](b770844ecb1fefef5b5053436ae0b973c69e7576.md) · [1.2.0 기준선 갱신](3e581266d47877719fd1d32b1caa7a4594c0cb11.md)
