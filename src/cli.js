#!/usr/bin/env node
import { createPack } from './pack.js';
import { writeFile, realpath } from 'node:fs/promises';
import path from 'node:path';

const HELP = `Context Harbor 0.1.0 — offline context for coding agents

Usage: context-harbor pack [repository] [options]

  --task TEXT           Rank paths and text by task keywords
  --max-chars NUMBER    Hard document budget (default: 60000)
  --max-file-bytes N    Skip larger files (default: 256000)
  --changed            Only staged, unstaged and untracked Git files
  --exclude GLOB       Repeatable root-relative glob (*, **, ?)
  --format FORMAT      markdown (default) or json
  --output PATH        Create a new output file; never overwrite
  --dry-run            Print manifest JSON without file contents
  --lang LANG          en (default) or zh-TW
  --help               Show help
  --version            Show version

No network, API keys or runtime dependencies. Review output before sharing.
`;

const HELP_ZH = `Context Harbor 0.1.0 — 離線整理 AI 程式助理所需的專案內容

用法：context-harbor pack [程式庫路徑] [選項]

  --task 文字           依任務關鍵字排序檔案
  --max-chars 數字      文件大小上限（預設 60000 個 UTF-16 單位）
  --max-file-bytes 數字 略過超過此位元組數的檔案（預設 256000）
  --changed            只處理 Git 暫存、未暫存及未追蹤的變更檔案
  --exclude 樣式       排除根目錄相對路徑，可重複指定（支援 *、**、?）
  --format 格式        markdown（預設）或 json
  --output 路徑        建立新輸出檔，不覆寫既有檔案
  --dry-run            僅輸出處理清單 JSON，不包含檔案內容
  --lang 語言          zh-TW（繁體中文）或 en（英文，預設）
  --help               顯示說明
  --version            顯示版本

不連網、不需要 API Key、無執行階段套件依賴。分享前請檢查輸出。
`;

let language = 'en';
function explain(message) {
  const translations = [
    ['Output already exists. Choose a new path.', '輸出檔已存在，請使用新的路徑。'],
    ['Expected command: pack. Use --help.', '請使用 pack 指令；以 --help 查看說明。'],
    ['Only one repository path is supported.', '只能指定一個程式庫路徑。'],
    ['Format must be markdown or json.', '格式必須是 markdown 或 json。'],
    ['Language must be en or zh-TW.', '語言必須是 en 或 zh-TW。'],
    ['--changed requires a Git repository.', '--changed 必須在 Git 程式庫中使用。'],
    ['Use the Git repository root, not a subdirectory.', '請指定 Git 程式庫根目錄。'],
    ['Task framing exceeds the character budget.', '任務說明已超過文件大小上限。'],
    ['Task must be a string of at most 4000 characters.', '任務必須是最多 4000 字元的字串。'],
    ['maxChars must be an integer from 512 to 10000000.', 'maxChars 必須是 512 到 10000000 的整數。'],
    ['maxFileBytes must be an integer from 1 to 10000000.', 'maxFileBytes 必須是 1 到 10000000 的整數。'],
    ['exclude must be an array.', 'exclude 必須是陣列。'],
    ['Config supports only an exclude array.', '設定檔僅支援 exclude 陣列。'],
    ['Excludes must be non-empty glob strings; negation is not supported.', '排除樣式必須是非空字串，不支援 ! 反向規則。']
  ];
  if (language !== 'zh-TW') return message;
  const exact = translations.find(([english]) => english === message);
  if (exact) return exact[1];
  if (message.startsWith('Unknown option: ')) return '未知選項：' + message.slice(16);
  if (message.startsWith('Missing value for ')) return '選項缺少值：' + message.slice(18);
  if (message.startsWith('Invalid .contextharbor.json:')) return '設定檔無效：' + message;
  return '執行失敗：' + message;
}

async function main(args) {
  const langIndex = args.indexOf('--lang');
  if (langIndex >= 0) {
    const value = args[langIndex + 1];
    if (!['en', 'zh-TW'].includes(value)) throw new Error('Language must be en or zh-TW.');
    language = value;
    args.splice(langIndex, 2);
  }
  if (args.length === 0 || args.includes('--help')) { process.stdout.write(language === 'zh-TW' ? HELP_ZH : HELP); return; }
  if (args.length === 1 && args[0] === '--version') { console.log('0.1.0'); return; }
  if (args.shift() !== 'pack') throw new Error('Expected command: pack. Use --help.');
  const options = { exclude: [], lang: language };
  let format = 'markdown', output, dry = false;
  while (args.length) {
    const arg = args.shift();
    if (arg === '--changed') { options.changed = true; continue; }
    if (arg === '--dry-run') { dry = true; continue; }
    if (!arg.startsWith('-')) {
      if (options.root !== undefined) throw new Error('Only one repository path is supported.');
      options.root = arg; continue;
    }
    if (!['--task', '--max-chars', '--max-file-bytes', '--exclude', '--format', '--output'].includes(arg)) throw new Error(`Unknown option: ${arg}`);
    const value = args.shift();
    if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for ${arg}`);
    if (arg === '--task') options.task = value;
    if (arg === '--max-chars') options.maxChars = Number(value);
    if (arg === '--max-file-bytes') options.maxFileBytes = Number(value);
    if (arg === '--exclude') options.exclude.push(value);
    if (arg === '--format') format = value;
    if (arg === '--output') output = value;
  }
  if (!['markdown', 'json'].includes(format)) throw new Error('Format must be markdown or json.');
  // Prevent a previous artifact from becoming input, including a symlinked parent path.
  let destination;
  if (output) {
    destination = path.resolve(output);
    const parent = await realpath(path.dirname(destination));
    destination = path.join(parent, path.basename(destination));
    const root = await realpath(path.resolve(options.root ?? '.'));
    const relative = path.relative(root, destination);
    if (!relative.startsWith('..' + path.sep) && !path.isAbsolute(relative)) options.exclude.push(relative.split(path.sep).join('/'));
  }
  const pack = await createPack(options);
  const { document, ...report } = pack;
  const content = dry ? JSON.stringify(report, null, 2) + '\n' : format === 'json' ? JSON.stringify(pack, null, 2) + '\n' : document;
  if (destination) {
    await writeFile(destination, content, { flag: 'wx', mode: 0o600 });
    console.error(`${language === 'zh-TW' ? '已建立' : 'Created'} ${destination}`);
  } else process.stdout.write(content);
  console.error(language === 'zh-TW'
    ? `${pack.summary.included}/${pack.summary.discovered} 個檔案 | ${pack.budget.usedChars}/${pack.budget.maxChars} 字元單位 | ${pack.summary.redactions} 處遮蔽`
    : `${pack.summary.included}/${pack.summary.discovered} files | ${pack.budget.usedChars}/${pack.budget.maxChars} chars | ${pack.summary.redactions} redactions`);
}

main(process.argv.slice(2)).catch(error => {
  console.error(`context-harbor: ${explain(error.code === 'EEXIST' ? 'Output already exists. Choose a new path.' : error.message)}`);
  process.exitCode = 1;
});
