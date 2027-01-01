# AIラボ

AI の技術を、図と計算で解説する動画のサイト。

- 公開先: https://pg-darksan.github.io/AI-lab/
- 内容: 解説動画 22 本
  - ニューラルネットワーク 14 本（ニューラルネットワーク、活性化関数、ソフトマックス、誤差逆伝播法、CNN、プーリング、AlexNet、残差接続、RNN、LSTM、GRU、ゲート機構、Attention、Transformer）
  - 最適化手法 8 本（SGD、モーメンタム、ネステロフ、AdaGrad、RMSprop、Adam、AdamW、学習率スケジュール）

## 構成

| パス | 内容 |
| --- | --- |
| `index.html` | 動画の一覧 |
| `<id>/index.html` | 動画ごとのページ（章の移動、式、言葉、例題、覚えておく点） |
| `videos/<id>.mp4` | 動画（1920×1080、H.264 / AAC） |
| `thumbs/<id>.jpg` | サムネイル（`-640.jpg` は一覧用の縮小版） |
| `assets/` | CSS、JS、KaTeX（MIT ライセンス、`assets/katex/LICENSE`） |
| `sitemap.xml` | 動画の情報つきサイトマップ |

ページは生成物。動画と台本から、手元の `build_site.py` で作り直す。

`?t=秒` を付けて開くと、その時刻から再生する（例: `/adam/?t=40`）。
