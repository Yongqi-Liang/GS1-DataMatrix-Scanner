# GS1 DataMatrix Scanner

一个 Next.js 扫码器：把图片**拖拽**进页面，或在其他程序里复制图片后按
**Ctrl/⌘ + V 粘贴**，即可在浏览器本地识别 GS1 DataMatrix、GS1 QR Code
以及常见条形码，并把 GS1 应用标识符（AI）逐项解析出来。图片不上传服务器。

## 识别什么

- GS1 DataMatrix（ECC 200 + FNC1）、GS1 QR Code、GS1-128
- 普通 QR Code、Data Matrix、Aztec、PDF417
- EAN/UPC、Code 128 / 39 等一维条形码

GS1 内容会解析为 AI 表格，例如仓库根目录的样例 `image.png`：

| AI | 含义 | 值 |
| --- | --- | --- |
| (01) | GTIN | 26924147681015 |
| (21) | 序列号 | 606764493175 |
| (17) | 有效期 | 280328 → 2028-03-28 |
| (10) | 批号 | KT11BL0 |

解码引擎是 [zxing-cpp](https://github.com/zxing-cpp/zxing-cpp) 的
WebAssembly 版 [zxing-wasm](https://github.com/Sec-ant/zxing-wasm)，
小图会自动放大后重试。

## 运行

```bash
npm install   # postinstall 会把 zxing_reader.wasm 复制到 public/
npm run dev   # http://localhost:3000
```

生产构建：`npm run build && npm start`。也可以直接部署到 Vercel，
无需额外配置。

## 结构

- `app/page.js` — 拖拽 / 粘贴 / 选择文件、解码、结果展示
- `lib/gs1.js` — GS1 AI 解析（括号形式与 GS 分隔的原始形式）
- `scripts/copy-wasm.mjs` — 安装时把解码器 wasm 复制到 `public/`
