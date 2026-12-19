# Context Harbor

**為 AI 程式助理整理任務所需的專案內容，並清楚記錄取捨。**

[English](README.md) · [貢獻指南](CONTRIBUTING.zh-TW.md) · [安全說明](SECURITY.zh-TW.md) · [設計說明](docs/DESIGN.zh-TW.md)

Context Harbor 是離線命令列工具：依任務挑選完整文字檔案、遮蔽常見機密格式，並以 JSON 清單說明檔案納入或省略的原因。不需要 API Key、不連網、沒有執行階段套件依賴。

**目前狀態：v0.1.0，初期版本。** 已有可運作的程式與測試，目前尚未建立使用者社群。機密遮蔽採啟發式規則，分享前仍須檢查輸出。

## 一分鐘試用

需要 **Node.js 22 以上**。Git 可選；處理 Git 忽略規則和變更模式時需要 Git。

```sh
git clone https://github.com/okelym33/context-harbor.git
cd context-harbor
npm test
npm run demo
node src/cli.js --help --lang zh-TW
```

不需執行 `npm install`。可以直接執行，也可以在此資料夾執行 `npm install --global .`，再使用 `context-harbor` 指令。Windows PowerShell 若阻擋 `npm.ps1`，請使用 `npm.cmd`。

```powershell
node .\src\cli.js pack "C:\你的\專案路徑" --task "authentication" --max-chars 24000 --lang zh-TW
```

## 功能

| 功能 | 行為 |
| --- | --- |
| 任務相關度排序 | 路徑符合關鍵字的權重高於內文；README 與專案設定檔有基本加分。 |
| 明確大小上限 | Markdown 文件連同標題及程式碼區塊，皆受 `--max-chars` 限制；完整納入檔案或省略，不截斷。 |
| Git 整合 | 納入已追蹤與未追蹤檔案；未追蹤檔遵守 Git 忽略規則。可只處理目前變更。 |
| 可檢查的處理清單 | JSON 列出大小預算、二進位檔、敏感檔名、檔案過大等省略原因。 |
| 常見機密遮蔽 | 處理常見供應商 Token、私鑰區塊、Bearer Token 和密碼／API Key 指派格式。 |
| 本機執行 | 不執行專案程式、不跟隨符號連結、不呼叫模型、不上傳資料。 |
| 中英雙語 | `--lang zh-TW` 與 `--lang en` 切換說明、摘要、常見錯誤與文件開頭。原始碼和 JSON 欄位保持原樣。 |

## 使用範例

```sh
# 建立包含文件與處理清單的 JSON
node src/cli.js pack . --task "redaction" --format json --output context-pack.json --lang zh-TW

# 先檢查檔案挑選結果，不輸出檔案內文
node src/cli.js pack . --dry-run --lang zh-TW

# 只整理 Git 已暫存、未暫存與未追蹤的變更
node src/cli.js pack . --changed --task "authentication" --max-chars 16000 --lang zh-TW

# 額外排除測試與快照
node src/cli.js pack . --exclude "test/**" --exclude "**/*.snap" --lang zh-TW
```

預設結果寫入 stdout，診斷資訊寫入 stderr，方便其他程式解析 JSON。`--output` 只建立新檔，拒絕覆寫；上層資料夾必須存在。Markdown 僅包含整理後文件，要保留處理清單請指定 `--format json`。`--dry-run` 仍會讀取及掃描檔案，但只輸出中繼資料；其中路徑及任務文字也應檢查。

可在程式庫根目錄建立 `.contextharbor.json`：

```json
{
  "exclude": ["private/**", "**/*.snap", "docs/archive/**"]
}
```

排除樣式區分大小寫，使用根目錄相對路徑與 `/` 分隔，支援 `*`、`**`、`?`。資料夾樣式也會符合其下內容。不支援 `!` 反向規則或完整 `.gitignore` 語法；真正的 Git 忽略規則由 Git 處理。設定檔僅支援 `exclude`。

## 如何閱讀處理清單

| 欄位 | 說明 |
| --- | --- |
| `path` | 根目錄相對路徑 |
| `status` | `included` 納入、`skipped` 省略 |
| `reason` | 省略原因，例如 `budget` 大小上限、`binary` 二進位檔、`sensitive-filename` 敏感檔名 |
| `redactions` | 該檔案符合遮蔽規則的次數 |
| `score` | 任務關鍵字排序分數 |
| `chars` | 遮蔽後檔案長度 |
| `sha256` | 遮蔽後文字的雜湊，不是原始檔案雜湊 |

`summary.redactions` 計算所有已掃描候選檔的符合次數，也包含後來因大小上限而省略的檔案。輸出不包含程式庫絕對路徑、時間戳或隨機識別碼。同樣輸入及選項會產生相同結果。

`--max-chars` 計算 JavaScript UTF-16 單位，**不是模型 Token 數**；上限針對 `document`，不包含 JSON 序列化和處理清單。不宣稱特定模型的 Token 節省率或回答品質提升。

## 已知限制

- 偵測到 Git 時必須指定程式庫根目錄。Git 列檔失敗會停止；未安裝 Git 或目錄不是程式庫時，改用資料夾掃描並省略常見依賴／建置目錄。此模式**不解析 `.gitignore`**。
- 僅支援 UTF-8 文字，預設省略超過 256,000 位元組的檔案。不截斷、不分析依賴圖、不使用語意向量、不下載遠端程式庫、不處理歷史差異。
- 檔名與正規表示式可能漏判機密，也可能遮蔽無害範例。此工具**不是安全邊界，也不是完整機密掃描器**；公開前請搭配專用掃描工具及人工檢查。
- 專案檔案可能含提示注入。標示為不受信任資料不代表模型可安全執行其中內容。工具本身不執行這些指令。
- 請使用可信且穩定的工作目錄。讀取期間的惡意檔案系統變動不在防護範圍。Windows 權限繼承上層 ACL；POSIX 環境要求輸出模式 `0600`。
- 列檔不是串流式處理，極大型專案可能使用大量記憶體。排序只檢查路徑及遮蔽後內文前 12,000 個字元。中英文任務皆可輸入；使用檔案中實際存在的詞彙效果最好。

## 參考來源與定位

[Repomix](https://github.com/yamadashy/repomix) 展示了把程式庫打包給模型閱讀的需求；[GitHub 成長報告](https://github.blog/news-insights/octoverse/what-the-fastest-growing-tools-reveal-about-how-software-is-being-built/) 指出 AI 開發工具的成長。Context Harbor 為獨立實作，聚焦任務關鍵字、完整檔案大小限制、可重現處理清單，以及零執行階段依賴。不宣稱功能相同、優於既有工具或有合作關係；未複製上游實作。

## 開發與發布

```sh
npm test
npm run check
npm pack --dry-run
```

GitHub Actions 設定為 Windows、Ubuntu 搭配 Node 22、24 執行測試。參考[發布與申請準備](docs/PUBLISHING.zh-TW.md)。本專案與 OpenAI 無隸屬關係；建立新程式庫本身不代表符合 Codex for Open Source 資格。

採用 [MIT 授權](LICENSE)。
