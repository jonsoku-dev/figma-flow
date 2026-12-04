---
title: 설치와 첫 읽기
slug: /user/quickstart
sidebar_position: 2
description: Figma Flow를 설치하고 등록된 Design 파일에서 선택한 레이어를 실제로 읽습니다.
---

첫 연결에서는 연습용 Design 파일에서 레이어 하나의 위치와 크기를 읽습니다. 같은 컴퓨터에서 Codex와 Figma Desktop을 실행하고 편집할 수 있는 Figma Design 파일을 준비하세요. 아래 등록 작업공간 CLI는 macOS와 Linux의 POSIX 파일 보호를 사용합니다. Windows에서는 [설치 환경 안내](https://github.com/jonsoku-dev/figma-flow/blob/main/docs/guide.md#environment)에서 지원되는 경로를 확인하세요.

## Codex에 설치 맡기기

조직에서 지정한 마켓플레이스를 사용합니다. 조직 릴리스는 정본 Figma Flow의 최신 공개 안정 버전과 같아야 합니다. Git 계보 또는 [서명 스냅샷](https://github.com/jonsoku-dev/figma-flow/blob/main/CONTRIBUTING.md#signed-snapshot-distribution)으로 배포를 검증합니다. 서명 검증용 신뢰 파일은 운영자가 패키지 외부에서 제공합니다. 배포가 뒤처졌거나 검증이 실패하면 조직 관리자에게 갱신을 요청하세요. 공식 마켓플레이스를 쓰는 경우 이 문서의 버전은 `v1.8.0`입니다. [공식 릴리스 목록](https://github.com/jonsoku-dev/figma-flow/releases) Codex에 설치나 기존 설치의 복구를 다음처럼 요청할 수 있습니다.

> 이 호스트에 등록된 조직 지정 Figma Flow 마켓플레이스를 확인하고 최신 안정 릴리스를 설치해 줘. 실제 설치 경로와 기존 작업공간을 확인하고, Figma에서 내가 할 등록·실행 단계를 알려 줘.

설치 후 Codex 새 대화에서 **$figma-plugin-setup**으로 이어갈 수 있습니다. 등록된 작업공간은 같은 ID와 등록 경로를 사용합니다. 각 작업에 앞서 Codex는 승인된 Figma 연결과 실제 실행 정보로 필수 시작 검사(`plugin_startup.py require`)를 통과해야 합니다. 로컬 결과만 만드는 작업에도 적용되며, 차단 시 문서와 허용된 진단·업데이트·복구 안내를 사용할 수 있습니다.

## 처음 한 번만 등록하기

1. Figma Desktop의 Design 파일에서 **플러그인 → 개발 → 새 플러그인…**을 엽니다. **Figma Design**과 **사용자 정의 UI**를 선택하고 `Figma Flow ID 발급용`처럼 구분할 수 있는 이름으로 임시 폴더에 저장합니다.
2. 임시 폴더의 `manifest.json` 경로를 Codex에 전달합니다. Codex는 Figma에서 발급한 ID를 사용해 비공개 작업공간을 구성하고, 그 안에 등록할 `manifest.json`을 생성합니다.
3. Figma에서 **플러그인 → 개발 → 매니페스트에서 플러그인 가져오기…**를 열어 비공개 작업공간의 `manifest.json`을 가져옵니다. 개발 메뉴에서 ID 발급용 임시 등록을 해제합니다. 앞으로는 이 작업공간의 고정 등록을 사용합니다.

:::tip
매 작업 세션에는 Codex가 같은 컴퓨터에서 로컬 서버를 유지하고, 사용자는 작업할 Design 탭에서 등록된 **Figma Flow**를 한 번 엽니다. Computer Use와 공식 Figma MCP 연결은 필수 설치 항목에 포함되지 않습니다.
:::

## 선택한 레이어 읽기

1. 대상 페이지에서 **Figma Flow**를 열고 레이어 하나를 선택합니다. 패널에 표시된 파일·페이지·선택이 맞는지 확인합니다.
2. Codex에 첫 읽기를 요청합니다. Codex가 새 읽기 작업을 준비한 뒤 안내하면, 같은 페이지에서 패널을 닫고 같은 **Figma Flow**를 다시 엽니다.
3. Codex가 `first-read`를 다시 실행해 `state: ok`와 실제 읽기 파일을 확인할 때까지 기다립니다. 결과에 있는 `node_id`와 `absolute_bounding_box`를 선택한 레이어와 대조합니다. 첫 읽기의 범위는 레이어의 위치와 크기입니다.

다른 페이지나 파일이 잡히면 Codex에 대상 파일과 페이지를 알려 주세요. 연결 상태가 정상으로 바뀌지 않으면 [연결과 실행 문제 해결](./troubleshooting.md)을 확인하세요.
