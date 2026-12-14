# 魔法氣泡場地嵌入產生器

在網頁上排出魔法氣泡（Puyo）盤面，產生一個網址，貼到 Wix 的「Embed HTML → 網站網址」就能嵌入透明背景的場地圖。讀者點圖時，會在 [Puyo Nexus 連鎖模擬器](https://puyonexus.com/chainsim/) 開啟同一個盤面（半透明氣泡會換成實際的氣泡）。

## 檔案

| 檔案 | 用途 |
| --- | --- |
| `index.html` | 編輯工具：點選氣泡種類，在盤面上點格子（含半透明氣泡與 Next／Double Next）；複製嵌入用網址 |
| `field.html` | 給 Wix 嵌入的頁面，依網址參數畫出盤面 |
| `puyo.js` | 兩者共用的程式：網址格式、畫圖、網站預設樣式（`DEFAULTS`） |

## 改樣式

自製造型：把圖檔放在這個資料夾（例如 `puyo-style.png`），並把名稱加進 `puyo.js` 的 `LOCAL_SKINS`。之後用同檔名覆蓋圖檔，所有用這個造型的嵌入圖都會一起換新（排列要維持 16×11 格）。

修改 `puyo.js` 裡的 `DEFAULTS`（例如預設造型 `skin`），所有沒有特別指定造型的嵌入圖都會一起更新。

## 網址參數（field.html）

之後只會新增參數，不改舊參數的意思，所以已經貼到 Wix 的網址永遠可以用。

| 參數 | 意思 |
| --- | --- |
| `chain` | 盤面，Puyo Nexus 舊格式（與 Wiki 碼相同），由右下往左上填 |
| `ghost` | 半透明氣泡，同樣格式，只用 1~5 色 |
| `next` | Next 與 Double Next，4 個數字：Next 上、Next 下、Double Next 上、Double Next 下（0 空、1 紅、2 綠、3 藍、4 黃、5 紫）；省略就不顯示右上角的預覽框 |
| `w` `h` `hr` | 寬、高、隱藏列數（預設 6、12、1） |
| `skin` | Puyo Nexus 造型名稱，或本站自製造型 `puyo-style`（省略 = 網站預設） |
| `skinurl` | 自訂造型圖檔網址（排列同 Puyo Nexus：16×11 格） |
| `frame=0` `row13=0` `link=0` | 不畫木框／第 13 列／相連 |

## 本機預覽

```
python -m http.server 8765 --directory puyo-embed
```

然後開啟 http://localhost:8765/

氣泡造型圖片來自 Puyo Nexus 的模擬器，《魔法氣泡》相關美術的版權屬於 SEGA。
