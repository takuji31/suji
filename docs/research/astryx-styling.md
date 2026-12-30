# Astryx を補うレイアウトと時刻表のスタイル

[Astryx と併用するスタイルの適合性](https://github.com/takuji31/suji/issues/18) の調査。時刻表の固定列や罫線など、独自の見た目を少数の部品に閉じ込めるなら **CSS Modules** を第一候補にする。トークン名の誤りを型検査で必ず検出したいなら **StyleX** を選ぶ。既存のユーティリティを広く残すなら **Tailwind CSS** の継続が有利。採否は [画面の技術選定](https://github.com/takuji31/suji/issues/9) で決める。

## 公式資料から分かること

[Astryx の配布済み部品](https://astryx.atmeta.com/docs/styling-overview) はコンパイル済み。各案ともリセット、部品、テーマの CSS を順に読み込み、アプリと Storybook の両方を同じ `Theme` で包む。テーマ変数はその内側で有効になる。

| 方式                                                                | Astryx のトークン名の検査                                                                                                                                                                                        | リセットと導入負担                                                                                                                                                                          |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [CSS Modules](https://astryx.atmeta.com/docs/styling-libraries)     | `var(--color-text-primary)` を直接参照。クラス名はローカルになるが、変数名は TypeScript の検査対象外。                                                                                                           | 独自のリセットは不要。[Vite と Storybook](https://storybook.js.org/docs/configure/styling-and-css) は標準で `*.module.css` に対応。                                                         |
| [StyleX](https://astryx.atmeta.com/docs/styling-libraries)          | `@astryxdesign/core/theme/tokens.stylex` の `colorVars['--color-text-primary']` などは補完と型検査が効く。生の CSS 文字列に同じ保証はない。                                                                      | リセットを追加せず、[公式 Vite プラグイン](https://stylexjs.com/docs/learn/installation/vite/) の `@stylexjs/unplugin` で自作コードだけを変換する。生成 CSS の出力先となる共通 CSS が必要。 |
| [Tailwind CSS v4](https://astryx.atmeta.com/docs/styling-libraries) | 公式の `tailwind-theme.css` が `text-primary` などを変数に対応付ける。[クラス検出](https://tailwindcss.com/docs/detecting-classes-in-source-files) は文字列走査なので、通常の className で誤記を型検査できない。 | 既存の Vite プラグインを使える。Preflight と Astryx のリセットが両方効くためレイヤーの順序を管理する。                                                                                      |

[Astryx 推奨のレイヤー順](https://astryx.atmeta.com/docs/styling-libraries) は次の通り。アプリと Storybook の最初の CSS で、テーマを含む他の import より前に宣言する。先にテーマが読み込まれると Preflight が部品のスタイルに勝つ場合がある。

```css
@layer reset, theme, base, astryx-base, astryx-theme, components, utilities;
```

リセットを Astryx に一本化する場合は [Tailwind の分割 import](https://tailwindcss.com/docs/preflight) で Preflight を省ける。CSS Modules や StyleX を選んでも、現状の [styles.css](../../src/styles.css) の一括 import を残す限り Preflight は有効。

## このリポジトリで実機検証すること

- [Vite+ 設定](../../vite.config.ts) に Tailwind があり、[Storybook の preview](../../.storybook/preview.tsx) には共通 CSS の読み込みがない。両方に同じ CSS とテーマを適用し、既存の `--color-surface` と Astryx の `bg-surface` が意図した色に解決するか、明暗両テーマで確認する。
- 同じ時刻表とボタンを並べ、固定列と見出しの交点、セルの罫線、ボタンの余白とフォーカス表示を比較する。Tailwind 継続時は Preflight の有無で差を切り分ける。
- [Storybook の Vite ビルダー](https://storybook.js.org/docs/builders/vite) は設定をマージする。開発表示と `build`・`build-storybook` の成果物でレイヤー順を比較し、StyleX 案では自作スタイルが両方で変換・出力されるか確認する。設定が不足した場合に限り `viteFinal` を検討する。
