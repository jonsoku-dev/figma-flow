# Figma Design 그래프 검토

기획자·디자이너·개발자는 같은 Design 페이지에서 선택한 요구사항, 화면, 컴포넌트와 인수 근거를 검토한다. 제품 graph가 정본이며 검토 보드의 카드와 관계는 선택한 노드 ID와 원본 SHA를 보존한다.

1. [기능 그래프](graph.json)에서 필요한 노드 ID를 고른다. 관계 양끝을 모두 선택해야 보드에 나타난다.
2. 대상 파일과 페이지를 고정해 새 계획을 생성한다.
3. 등록한 Design 작업공간의 `native-edit` 작업에서 적용하고 실제 보드·연결·재실행 결과를 확인한다.

```sh
python3 tools/native_edit.py graph-review --graph specs/graph-review/graph.json \
  --node REQ-plan --node SCR-plan --node AC-plan --node TEST-design \
  --file-key FILE_KEY --page-id PAGE_ID --out reviewed-plan.json
```

기획자는 인수 조건에 누락된 근거를 확인한다. 디자이너는 같은 입력의 재실행에서 프레임과 main·instance를 대조한다. 개발자는 선언된 API와 실제 getter 영수증을 대조한다. 각 항목의 소스와 검증 근거는 [인수 그래프](graph.json)에서 추적한다.

<a id="traceable-project-handoff"></a>

## 단일 프로젝트의 개발 인계

디자이너가 Design에서 Idea Notes 목록 프레임을 선택하면 개발자는 같은 프로젝트의 구성요소를 구현하는 `app/app.js#render`를 찾을 수 있다. `REQ-dev-handoff`는 그래프와 코드 기준본을 묶은 서명된 선택 읽기와 대상별 상태를 요구한다.

`AC-dev-handoff`는 실제 Design 선택을 읽어 `SCR-001`의 파일·페이지·노드 ID와 코드 심볼이 보고서에서 일치하는지 확인한다. 기준본과 다른 소스 또는 오래된 작업은 `stale`이다. 필요한 관계와 심볼의 누락은 `missing-binding`이다. 서명, 읽기 바이트 또는 선택 노드가 일치하지 않으면 `missing-getter`이다. 이 표시는 원래 프로젝트 검사 결과를 덮어쓰지 않는다. [재현 절차](../../docs/guide.md#traceable-handoff) · [검사 코드](../../tests/test_traceable_handoff.py)

[0.31 실제 반응형 검증](../../docs/responsive-web-verification.md) · [API 우선순위와 관측](../../docs/api-priority.md) · [이전 릴리스 원문](https://github.com/jonsoku-dev/figma-flow/blob/v0.31.0/specs/graph-review/spec.md)
