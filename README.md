# CLF-C02 試験対策クイズ

AWS認定クラウドプラクティショナー（CLF-C02）の学習用静的サイト。HTML / CSS / Vanilla JS のみで、ビルドは不要です。

## ローカルで開く

`file://` では動きません（JSONを読み込むため）。このフォルダで次を実行し、http://localhost:8765/ を開きます。

```powershell
python -m http.server 8765
```

テスト（Node.js が必要、依存パッケージなし）:

```powershell
node --test
```

## 問題を追加・差し替える

`data/questions.json` の `questions` に追加します。

```json
{
  "id": "clf-security-006",
  "domain": "security",
  "text": "問題文（複数選択は「（2つ選択）」まで書く）",
  "choices": [{ "id": "a", "text": "選択肢" }, { "id": "b", "text": "選択肢" }],
  "answers": ["a"],
  "explanation": { "why": "正解の理由", "others": [{ "choice": "b", "note": "正解との違い" }] },
  "services": ["iam"],
  "reference_url": "https://docs.aws.amazon.com/...",
  "review_status": "draft"
}
```

- `id` は解答履歴のキーです。公開後は変えないでください。
- `domain` は `data/certs.json` の分野id（`concepts` / `security` / `technology` / `billing`）。
- `answers` が1件なら単一選択、2件以上なら複数選択です。
- 選択肢は表示時にシャッフルされるため、解説で「A」「B」などの記号は使わないでください。
- `services` は `data/glossary.json` の用語idです（現在62件。用語画面には、問題が参照している61件を表示します）。
- 追加後は `node --test` で整合性を確認します。件数（全80問：concepts 18・security 21・technology 23・billing 18）を固定で確認しているテストがあるので、問題数を変えたら `tests/data.test.mjs` も直してください。

### review_status

| 値 | 意味 |
|---|---|
| `draft` | 作成しただけ |
| `reviewed` | 公式ドキュメントと照合した |
| `verified` | 人が公式ドキュメント本文を読んで確定した |

全80問が `reviewed` です（`draft` 0件、`verified` はまだありません）。`reviewed` の根拠は次のとおりです。

- 追加した20問（`concepts` 016〜018、`security` 016〜021、`technology` 016〜023、`billing` 016〜018）: 2026-12-27の監査結果に基づきます。指摘された6問（`concepts-017`・`018`、`security-019`、`technology-018`・`021`・`022`）は修正して公式ドキュメントと照合し直しました。残り14問は監査で修正指摘がなかったことを根拠にしており、この更新時には再照合していません（`security-017` と `billing-016` の重複の指摘は現状維持です）。

- 追加した40問（006〜015）: 2026-12-27の監査結果に基づきます。指摘された7問は修正して出典を確認し直しました。残りは監査で修正指摘がなかったことを根拠にしており、この更新時に全問を1問ずつ再照合してはいません（`clf-concepts-015` の出典差し替えは任意の指摘で、現状維持です）。
- 初版の20問（001〜005）: 公式ドキュメントの**検索結果の要約**との照合で、各ページ本文は個別に取得していません。

学習中に怪しい問題があれば出題画面の「要確認」を押し、成績画面の「要確認IDをコピー」でidをまとめて取り出せます。

## 別の資格を追加する

問題JSONを `data/` に置き、`data/certs.json` の `certs` に1件（id、名称、問題ファイル、分野）を足します。2件以上になると切替欄が表示されます。用語辞典は資格間で共用です。

## 保存されるデータ

解答履歴・ブックマーク・要確認フラグはブラウザの localStorage（`awsquiz:v1:<資格id>`）だけに保存されます。端末やブラウザをまたいだ同期はありません。

## GitHub Pages で公開する

1. このフォルダの中身を、リポジトリのルートに置いて push する。
2. リポジトリの Settings → Pages で、Source を「Deploy from a branch」、ブランチを `main`、フォルダを `/ (root)` にする。
3. 表示されたURLをスマホで開く。

パスはすべて相対なので、`/リポジトリ名/` 配下でも動く構成です（GitHub Pages上では未確認）。

## サポートプランについて

AWSの案内では、Developer / Business / Enterprise On-Ramp の各サポートプランは2027年1月1日で終了します（[案内](https://docs.aws.amazon.com/awssupport/latest/user/support-plans-eos.html)）。CLF-C02の試験への反映時期は未確認のため、初版の問題はプランの階層差を問わない内容にしています。
