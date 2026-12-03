---
title: インストールと初回の読み取り
slug: /user/quickstart
sidebar_position: 2
description: Figma Flow をインストールし、登録した Design ファイルで選択したレイヤーを読み取ります。
---

初回は練習用の Design ファイルで、レイヤーを 1 つ選んで位置と大きさを読み取ります。Codex と Figma Desktop を同じコンピューターで実行し、編集できる Figma Design ファイルを用意してください。以下のワークスペース登録用 CLI は、macOS と Linux の POSIX ファイル保護を使用します。Windows で利用する場合は、[環境設定の案内](https://github.com/jonsoku-dev/figma-flow/blob/main/docs/guide.md#environment)で対応する手順を確認してください。

## Codex にインストールを依頼する

[公開リリース一覧](https://github.com/jonsoku-dev/figma-flow/releases)で使うタグを確認します。既存のクローンか空のフォルダーを Codex で開き、新しい会話で次のように依頼します。この例では `v1.5.3` を使います。

> `https://github.com/jonsoku-dev/figma-flow.git` の `v1.5.3` をインストールしてください。`docs/guide.md` に従って実際のインストール先（`installedPath`）とバージョンを確認し、登録済みの Figma Flow ワークスペースがあれば再利用してください。Figma で私が行う操作を案内し、選択したレイヤーを 1 つ読み取れるところまで確認してください。

インストール後は、Codex の新しい会話で **$figma-plugin-setup** を使えます。Codex はまず `figma_control.py setup-status` で保存済みのワークスペースとサーバーの状態を確認します。登録済みのワークスペースは同じ ID と登録パスで使います。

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
