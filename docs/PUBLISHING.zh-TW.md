# GitHub 發布與開源方案申請準備

[English](PUBLISHING.md)

## 發布到 GitHub

1. 登入 GitHub，建立名為 `context-harbor` 的公開空白程式庫，不要預先產生 README、授權或 `.gitignore`。
2. 在專案資料夾執行下列指令，將網址換成自己的帳號；Git 若要求姓名與電子郵件，請自行設定正確身分。

```sh
git init -b main
git add .
git commit -m "Initial release of Context Harbor"
git remote add origin https://github.com/YOUR_USERNAME/context-harbor.git
git push -u origin main
```

若資料夾已有 Git 資訊，略過 `git init`。產生專案時未設定帳號憑證或 Git 身分。不要把 Token 放進程式碼或遠端網址。

3. 建議描述：「Offline, task-focused context packs for coding agents, with explicit budgets and audit manifests.」可使用 `developer-tools`、`llm`、`codex`、`cli`、`context` 主題標籤。
4. 將 README 複製網址替換成實際網址。在程式庫設定啟用私人弱點回報，確認 GitHub 上所有 CI 組合通過。
5. 用真實公開專案試用，人工檢查輸出，發布可重現且不含機密的範例，蒐集真實問題並持續改善。
6. 準備好後建立版本標籤與 Release 說明。尚未確認 npm 名稱是否可用，也未發布到 npm。

## Codex for Open Source

於 2026-10-22 核對[官方方案頁面](https://developers.openai.com/community/codex-for-oss)。官方邀請核心維護者及被廣泛使用的公開專案；對生態系有重要作用的專案，也可解釋其價值。福利與入選由 OpenAI 審核，建立新程式庫不保證通過。正式申請前，請再次閱讀當時的官方頁面與連結條款。

請只提供真實證據，不虛構使用者、Star、下載量、貢獻者人數、安全稽核或維護歷史。目前成果是初版程式與測試，尚未建立社群採用證據。

申請資料工作表，請在實際使用後填寫：

- 公開程式庫網址：**[待填]**
- 你的維護角色與寫入權限：**[待填]**
- 真實使用者、下游專案及可查證連結：**[待填]**
- 解決的維護問題：離線準備可檢查、符合任務的程式庫內容。
- 已完成：Git 列檔、完整檔案大小限制、常見機密遮蔽、JSON 處理清單、中英文介面與文件。
- 預計如何使用 Codex：調查錯誤、擴充跨平台回歸案例、審查貢獻、維護雙語文件。
- 實際使用 Codex 的成果證據：**[填入真實 Issue／PR]**
- 下一個維護里程碑與需要的支援：**[待填]**

可用的初期專案描述：「我正在開發 Context Harbor，這是一個初期、MIT 授權的離線命令列工具，為 AI 程式助理產生受大小限制的程式庫內容，並提供可檢查的納入與省略清單。我計畫使用 Codex 協助回歸測試、問題調查及持續維護。」

這是準備草稿，並未送出申請，也不代表保證符合資格；提交時請如實說明當下狀態。
