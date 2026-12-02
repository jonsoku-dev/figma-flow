# 역동기화 발행과 복구 검증

[AC-LIVE-10](../spec.md)의 사용자 조건은 그래프와 웹 사이에서 중단이 발생해도 그 뒤에 저장한 웹 파일을 잃지 않는 것이다. 이전 웹 상태는 새 저널의 해시로 확인한다. 과거 저널에는 같은 폴더의 `web.before.mjs`를 사용한다. 원래 파일이 없거나 웹 파일이 이미 원하는 결과인 경우도 지원한다.

## 같은 검사 실행

Java 11 이상과 [TLA+ Tools v1.7.4](https://github.com/tlaplus/tlaplus/releases/tag/v1.7.4)의 `tla2tools.jar`를 준비한다. 검증기가 JAR의 SHA-256을 확인하고 임시 폴더에서 모델 세 가지를 실행한다. Java 실행 경로가 따로 있으면 `--java`를 지정한다. 순수 규칙의 증명을 함께 검사하려면 [Lean 4.36.0](https://github.com/leanprover/lean4/releases/tag/v4.36.0)의 `lean` 실행 파일을 지정한다.

```sh
python3 -B specs/live-change-sync/formal/verify.py --jar PATH_TO/tla2tools.jar
python3 -B specs/live-change-sync/formal/verify.py --jar PATH_TO/tla2tools.jar --lean PATH_TO/lean
python3 -B tools/test_env.py python3 -B -m unittest \
  tests.test_graph_recovery tests.test_graph_recovery_race \
  tests.test_graph_recovery_missing tests.test_graph_sync \
  tests.test_figma_live_projection tests.test_asset_publish_race
```

## 검증 대상과 한계

모델은 토큰 세 개, 작성자 두 명, 작성자당 발행 한 번을 검사한다. 같은 복구 기록은 다시 실행할 수 있다. `Prepare`는 그래프 값과 웹 입력을 저널에 기록하는 단계다. `WriteGraph`와 `WriteWeb`는 같은 그래프 잠금에서 순서대로 진행한다. `Interrupt`는 두 단계 사이 또는 웹 발행 뒤에서 중단을 표현한다. 독립 편집기의 파일 교체는 복구의 마지막 검사와 실제 교환 사이에도 일어날 수 있다.

| 검사 | 코드 대응 | 관측 조건 |
| --- | --- | --- |
| 발행 순서와 중단 | [`import_values`](../../../tools/graph_sync.py), [`update_graph_values`](../../../tools/graph_design_system.py) | 그래프를 정본으로 유지한다. 중단으로 웹이 뒤처질 수 있고 pairing은 전진하지 않는다. |
| 처음부터 다른 웹 파일 | [`recover_projection`](../../../tools/graph_sync.py), [회귀](../../../tests/test_graph_recovery.py) | 같은 그래프에 대한 오래된 저널이라도 새 웹 파일과 기존 기록을 보존하고 충돌을 보고한다. |
| 마지막 비교 직후의 저장 | [조건부 파일 발행](../../../tools/conditional_publish.py), [회귀](../../../tests/test_graph_recovery_race.py) | 교환으로 밀려난 파일을 소유자 전용 복구 디렉터리에 남기고 오류에 경로를 제공한다. 교환과 겹치기 전에 발견한 수정은 원래 위치에 남긴다. |
| 준비·발행 직전의 오래된 입력 | [실제 회귀](../../../tests/test_graph_recovery_missing.py) | 중간에 다시 읽은 그래프가 처음과 다르면 복구 저널을 만들기 전에 거절한다. 발행 직전에 사라진 웹 파일은 복구 대신 새 입력 확인을 안내한다. |
| 세 방향 비교 | [`merge_roots`](../../../tools/graph_sync.py), [조합 검사](../../../tests/test_graph_sync.py) | 기준·로컬·Figma 값 27개 조합에서 독립 변경, 수렴, 충돌을 판정한다. |

`legacy-recovery.cfg`는 이전 웹 상태 검사를 제거하고 `NoStaleRecoveryStart` 위반을 재현한다. `unguarded-swap.cfg`는 이전 웹 상태를 확인한 뒤에도 교환으로 밀려난 파일을 보관하지 않아 `NoRecoveryOverwrite` 위반을 재현한다. `recovery.cfg`는 두 규칙을 함께 확인한다. 상태와 실행 순서를 그림으로 검토할 때는 pstack의 `/statechart`를 사용할 수 있다.

`RecoveryRule.lean`은 임의의 동등성 판정이 가능한 해시 타입에서 세 규칙을 검사한다. 그래프가 달라졌거나 알 수 없는 웹 값이면 현재 값을 보존하고, 같은 입력의 재시도는 같은 결과를 낸다. 세 정리의 공리 의존성을 검사한다. Lean의 입력은 파일에서 관측한 값이라는 가정을 둔다. TLC 모델의 유한 범위와 Lean의 순수 함수는 실제 파일 입출력, 모든 종료 방식, 진행성의 증거가 아니다. 원자적으로 경로를 바꾸는 편집기 저장을 실제 회귀로 재현한다. 기존 파일 디스크립터로 계속 쓰는 편집기, 전원 단절 내구성, Figma 네이티브 런타임은 별도 관측이 필요하다.

## 변경 시 확인

`import_values`, `recover_projection`, `recover_web_module`, 조건부 발행, 해당 graph의 인수 조건이 바뀌면 모델의 원자적 동작과 코드의 잠금 범위를 다시 대조한다. 예상한 반례와 정상 설정, 이름이 고정된 실제 회귀 결과를 함께 기록한다. 다른 저장소에 적용할 때는 [Verify Change Invariants 스킬](../../../skills/verify-change-invariants/SKILL.md)의 템플릿에서 그 저장소의 상태와 파일 계약을 먼저 채운다.
