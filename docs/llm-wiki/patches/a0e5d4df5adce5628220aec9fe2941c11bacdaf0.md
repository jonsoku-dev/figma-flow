<!-- patch-knowledge
{"commit":"a0e5d4df5adce5628220aec9fe2941c11bacdaf0","diff_sha256":"d8087913f5f942d05dacf75e02451acea5ebefb5598ce938eb261985bf1b2f11","files":["tests/test_graph_recovery_missing.py"],"parents":["800f285c0dee23c7e7833076e684cf7ac3ab3e53"],"subject":"test(sync): pin web deletion before graph publication","tree":"4bee2003477d666d217f8a8de81666743b2c0473","versions":[{"path":"plugin.json","version":"1.5.2"},{"path":".codex-plugin/plugin.json","version":"1.5.2"}]}
-->

# test(sync): pin web deletion before graph publication

## 문제와 계기

웹 파일이 최종 비교 직전에 사라질 때 실제 반영 없이 복구 실패가 표시됐다.

## 결과 동작

그래프 바이트가 그대로이면서 오래된 웹 입력으로 분류하는 조건을 고정한다.

## 변경 파일과 인터페이스

tests/test_graph_recovery_missing.py에 정상 가져오기 진입점의 재현을 추가했다.

## 설계 이유와 출처

일반 파일의 실제 삭제를 사용해 조기 입력 오류와 부분 발행 실패를 구별한다.

## 호환성·이관·복구

검사 추가이며 복구의 기존 실행 경로는 그대로다.

## 검증과 미검증

기준에서 FileNotFoundError가 복구 안내가 있는 RuntimeError로 바뀌어 예상 assertion이 발생했다.

## 한계와 후속 개선

출력 메시지와 실제 그래프 파일을 모두 대조한다.

## 관련 기록

원본 Git 커밋은 `a0e5d4df5adce5628220aec9fe2941c11bacdaf0`이다. [검증 기록](../releases.md#unreleased-reverse-sync-recovery)에 실제 근거와 범위를 보존한다.
