# ダイヤをブラウザで計算し、Void SDK 経由で入力データを保存する

パターンや個別の変更を編集したら、通信を待たずにダイヤを更新したい。React と TanStack Router で SPA を構成し、時刻を日をまたいで連続する整数の分として、画面から独立した TypeScript で計算する。Cloudflare Workers 上の Void API は Valibot で入力を検証し、再計算に必要な入力データを Drizzle ORM 経由で D1 に保存する。

## Considered Options

雛形の TanStack Start でサーバー関数を使う案も検討した。編集の中心はブラウザ内の再計算で、初期 HTML をサーバーで生成する必要性は低い。画面の経路と表示条件を TanStack Router に、型付き API と D1 のマイグレーションを Void に任せる。

## Consequences

- TanStack Query の取得結果と編集中のデータを分ける。最後の変更から約1秒後に自動保存し、路線のリビジョンが変わっていれば上書きを止める。
- 通信に失敗しても復元できるよう、未保存の入力を IndexedDB に退避する。Undo・Redo の履歴はメモリだけに持ち、その操作結果も保存する。
- 自分専用の Workers を Cloudflare Access で保護し、Workers 側でも jose で JWT を検証する。アプリ独自のユーザー管理は持たない。
- GitHub Actions で main から本番へデプロイする。PR ごとに Worker と D1 を分け、スキーマ変更やテストデータが本番や他の PR に影響しないようにする。
- Void の規約に依存するため、SPA の URL を直接開いた場合の挙動と、API・D1 を含むプレビューの作成と削除は別途検証する。
