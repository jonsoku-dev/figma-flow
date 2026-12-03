---
title: 릴리스 준비와 배포 검증
slug: /dev/release
sidebar_position: 4
description: 버전의 정본, 릴리스 아카이브와 체크섬, 실제 설치본의 검증 절차입니다.
---

게시 권한이 있는 유지보수자가 후보 버전의 Git 커밋, 아카이브, 설치된 런타임을 순서대로 확인합니다. 절차의 정본은 [개발과 릴리스](https://github.com/jonsoku-dev/figma-flow/blob/main/CONTRIBUTING.md)입니다.

1. 루트 `plugin.json`에 버전을 반영하고 `python3 -B tools/plugin_manifest.py --write`로 Codex 매니페스트를 생성합니다. README 설치 태그와 CHANGELOG 항목을 대조합니다.
2. 후보 트리에서 영향받는 검사와 클린 설치를 검증합니다. 패치 기록이 필요한 변경은 CHANGELOG와 내장 Wiki에 근거를 남기고 `python3 tools/patch_knowledge.py verify --ref HEAD`를 실행합니다.
3. 통과한 `main` 커밋에 주석 태그를 붙입니다. 저장소 밖에서 해당 태그의 릴리스 ZIP과 SHA-256 체크섬을 생성합니다. 배포 가드로 ZIP과 커밋을 대조하는 절차에는 비공개 참조가 사용되므로 [공식 기여 안내](https://github.com/jonsoku-dev/figma-flow/blob/main/CONTRIBUTING.md#버전과-github-release)의 검증 조건을 따릅니다.
4. GitHub Actions 결과를 확인합니다. GitHub Release에 첨부한 ZIP과 체크섬을 다시 내려받아 해시를 확인합니다. 기존에 게시한 태그와 파일을 보존하고, 변경된 배포 파일에는 새 버전을 사용합니다.

## 실제 설치본 확인하기

복구 가능한 기존 설치 사본과 작업공간 전체를 보존하세요. 해당 환경에서 대체된 설치만 해제합니다. 기존 고정 Figma 등록은 같은 ID·경로에서 새 빌드로 갱신합니다.

서버를 새 `installedPath`에서 실행하고 인증된 Figma 런타임의 `version`, `implementation`, `generation`을 후보 값과 대조합니다. 마지막으로 선택 레이어 하나의 실제 읽기 값을 Figma에 열린 문서와 비교합니다. [이전 설치 정리와 실행본 확인 절차](https://github.com/jonsoku-dev/figma-flow/blob/main/docs/guide.md#install-replacement)
