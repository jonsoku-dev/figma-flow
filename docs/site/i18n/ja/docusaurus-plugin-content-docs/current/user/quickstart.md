---
title: インストールと初回の読み取り
slug: /user/quickstart
sidebar_position: 2
description: Figma Flow をインストールし、登録した Design ファイルで選択したレイヤーを読み取ります。
---

初回は練習用の Design ファイルで、レイヤーを 1 つ選んで位置と大きさを読み取ります。Codex と Figma Desktop を同じコンピューターで実行し、編集できる Figma Design ファイルを用意してください。以下のワークスペース登録用 CLI は、macOS と Linux の POSIX ファイル保護を使用します。Windows で利用する場合は、[環境設定の案内](https://github.com/jonsoku-dev/figma-flow/blob/main/docs/guide.md#environment)で対応する手順を確認してください。

## Codex にインストールを依頼する

組織版は公式の最新公開安定版と同じバージョンを使います。Git の履歴または[署名付きスナップショット](https://github.com/jonsoku-dev/figma-flow/blob/main/CONTRIBUTING.md#signed-snapshot-distribution)で配布元を確認します。署名の検証に使う信頼ファイルは、運用担当者がパッケージの外部に用意します。バージョンが古い場合や配布元を確認できない場合は、組織の管理者に更新を依頼してください。公式マーケットプレイスを使用する場合、このガイドの対象は `v1.7.0` です。[公式リリース一覧](https://github.com/jonsoku-dev/figma-flow/releases)

組織指定のマーケットプレイスから最新安定版を使います。Codex にインストールや復旧を依頼できます。

> このホストに登録された組織指定の Figma Flow マーケットプレイスを確認し、最新安定版をインストールしてください。実際のインストール先と登録済みのワークスペースを確認し、Figma で私が行う登録・起動の操作を案内してください。

インストール後は Codex の新しい会話で **$figma-plugin-setup** を使えます。登録済みワークスペースは既存の ID と登録パスを使います。各作業の前に、Codex は許可された Figma 接続と実際の実行情報を使って必須の起動確認（`plugin_startup.py require`）を通過します。ローカル成果物だけを作る場合も同じです。作業がブロックされた場合は、ドキュメントと許可された診断・更新・復旧の案内を利用できます。

## 初回だけ Figma に登録する

1. Figma Desktop の Design ファイルで **プラグイン → 開発 → 新しいプラグイン…** を開きます。**Figma Design** と **カスタム UI** を選び、「Figma Flow ID 発行用」など分かりやすい名前で一時フォルダーに保存します。
2. 一時フォルダーの `manifest.json` のパスを Codex に伝えます。Codex は Figma が発行した ID で非公開のワークスペースを作成し、その中に登録用の `manifest.json` を生成します。
3. Figma で **プラグイン → 開発 → マニフェストからプラグインをインポート…** を開き、非公開ワークスペースの `manifest.json` を読み込みます。開発メニューから ID 発行用の一時登録を解除します。以降は、このワークスペースの固定された登録を使います。

:::tip
作業セッションごとに、Codex が同じコンピューターでローカルサーバーを稼働させ、ユーザーが対象の Design タブで **Figma Flow** を一度開きます。Computer Use と公式 Figma MCP 接続は必須のインストール項目に含まれません。
:::

## 選択したレイヤーを読み取る

1. 対象のページで **Figma Flow** を開き、レイヤーを 1 つ選びます。パネルに表示されたファイル、ページ、選択内容を確認します。
2. Codex に初回の読み取りを依頼します。Codex が新しい読み取り作業を準備して案内したら、同じページでパネルを閉じ、同じ **Figma Flow** を開き直します。
3. Codex が `first-read` を再実行し、`state: ok` と実際の読み取りファイルを確認するまで待ちます。結果の `node_id` と `absolute_bounding_box` を選択したレイヤーと照合します。初回の読み取り対象はレイヤーの位置と大きさです。

別のファイルやページが選ばれた場合は、対象を Codex に伝えてください。接続できない場合は、[接続と実行のトラブルシューティング](./troubleshooting.md)を参照してください。
