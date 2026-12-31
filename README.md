# GS1 DataMatrix Scanner

[中文](#中文) · [English](#english)

**作者 / Author:** [Yongqi Liang](https://github.com/Yongqi-Liang) ·
**仓库 / Repository:** https://github.com/Yongqi-Liang/GS1-DataMatrix-Scanner ·
**在线体验 / Live demo:** https://yongqi-liang.github.io/GS1-DataMatrix-Scanner/

---

## 中文

一个 Next.js 扫码器：把图片**拖拽**进页面，或在其他程序里复制图片后按
**Ctrl/⌘ + V 粘贴**，即可在浏览器本地识别 GS1 DataMatrix、GS1 QR Code
以及常见条形码，并把 GS1 应用标识符（AI）逐项解析出来。图片不上传服务器。
结果可以切换「括号串 / 原始串」两种形态查看和复制。

### 这是什么码？GS1 DataMatrix

Data Matrix 是一种二维矩阵码（ECC 200），由黑白方块组成，左侧和底部是
实心的 L 形寻像边，另外两边是交替的时钟边。它能在很小的面积里装下较多
数据，并带纠错，所以广泛用在药品、医疗器械、电子元件等小件物品的追溯
标签上。

GS1 DataMatrix 是它在 GS1 标准下的用法：数据开头带一个 FNC1 标记，
表明内容按 GS1 规则组织——一串「应用标识符（AI）+ 值」。例如 (01) 是
GTIN（产品代码），(21) 是序列号，(17) 是有效期，(10) 是批号。括号只是
人读格式，码里实际编码的是 AI 数字本身，变长字段之间用 GS 分隔符切分。

药品追溯是典型场景：一件药品的中包或大箱上印一个 GS1 DataMatrix，
扫一下就能拿到产品、批号、有效期和唯一序列号，出入库、召回、验真都靠它。
仓库根目录的样例 `image.png` 解出来是：

`(01)26924147681015(21)606764493175(17)280328(10)KT11BL0`

| AI | 含义 | 值 |
| --- | --- | --- |
| (01) | GTIN（首位 2 为包装指示符，表示中包层级） | 26924147681015 |
| (21) | 序列号 | 606764493175 |
| (17) | 有效期 | 280328 → 2028-03-28 |
| (10) | 批号 | KT11BL0 |

### 什么是 GS1？

GS1 是全球通用的供应链标识标准组织（前身是 EAN/UCC），我们日常商品上的
条形码（EAN-13）就是它制定的。它给产品（GTIN）、物流单元（SSCC）、
位置（GLN）、资产、单据等都定义了全球唯一的编码方式，让不同企业、
不同国家的系统能用同一种语言交换数据。

GS1 的核心机制是应用标识符（Application Identifier，AI）：用 2~4 位
数字前缀标明后面数据的含义，(01) 产品、(10) 批号、(17) 有效期、
(21) 序列号、(00) 托盘/箱号等等。同一套 AI 规则可以装进 GS1-128
（一维）、GS1 DataMatrix、GS1 QR Code 等不同码制里，扫码设备读到的
都是同一套语义。

### 识别范围

- GS1 DataMatrix（ECC 200 + FNC1）、GS1 QR Code、GS1-128
- 普通 QR Code、Data Matrix、Aztec、PDF417
- EAN/UPC、Code 128 / 39 等一维条形码

解码引擎是 [zxing-cpp](https://github.com/zxing-cpp/zxing-cpp) 的
WebAssembly 版 [zxing-wasm](https://github.com/Sec-ant/zxing-wasm)，
小图会自动放大后重试。

### 运行

```bash
npm install   # postinstall 会把 zxing_reader.wasm 复制到 public/
npm run dev   # http://localhost:3000
```

生产构建：`npm run build && npm start`。也可以直接部署到 Vercel，
无需额外配置。

### 结构

- `app/page.js` — 拖拽 / 粘贴 / 选择文件、解码、结果展示、项目介绍
- `lib/gs1.js` — GS1 AI 解析（括号形式与 GS 分隔的原始形式）
- `scripts/copy-wasm.mjs` — 安装时把解码器 wasm 复制到 `public/`

---

## English

A Next.js scanner: **drag** an image into the page, or copy an image in
another app and **paste** it with **Ctrl/⌘ + V**, to decode GS1 DataMatrix,
GS1 QR Code and common barcodes locally in your browser, with every GS1
Application Identifier (AI) parsed out. Images are never uploaded.
Results can be viewed and copied in either bracketed or raw form.

### What code is this? GS1 DataMatrix

Data Matrix is a 2D matrix symbology (ECC 200) made of black and white
cells, with solid L-shaped finder borders on the left and bottom and
alternating clock tracks on the other two sides. It packs a lot of data
into a tiny area with error correction, which is why it is widely used on
traceability labels for pharmaceuticals, medical devices and electronic
components.

GS1 DataMatrix is its GS1-standard form: the data starts with an FNC1
marker and is organised as a series of Application Identifier (AI) + value
pairs — (01) GTIN, (21) serial number, (17) expiration date, (10)
batch/lot. The parentheses are only the human-readable presentation; the
symbol itself encodes the AI digits, with GS separators terminating
variable-length fields.

Pharma traceability is the classic use case: one GS1 DataMatrix on a
carton or case carries the product, batch, expiry and a unique serial,
powering goods-in/out, recalls and authentication. The sample
`image.png` in this repo decodes to:

`(01)26924147681015(21)606764493175(17)280328(10)KT11BL0`

| AI | Meaning | Value |
| --- | --- | --- |
| (01) | GTIN (leading 2 = packaging indicator, inner-pack level) | 26924147681015 |
| (21) | Serial number | 606764493175 |
| (17) | Expiration date | 280328 → 2028-03-28 |
| (10) | Batch / lot | KT11BL0 |

### What is GS1?

GS1 is the global supply-chain identification standards organisation
(formerly EAN/UCC) behind the EAN-13 barcode on everyday products. It
defines globally unique keys for products (GTIN), logistic units (SSCC),
locations (GLN), assets and documents, so systems across companies and
countries can exchange data in one common language.

Its core mechanism is the Application Identifier (AI): a 2–4 digit prefix
that declares what the following data means — (01) product, (10) batch,
(17) expiry, (21) serial, (00) pallet/case ID, and so on. The same AI
grammar fits into GS1-128 (linear), GS1 DataMatrix and GS1 QR Code, so
every scanner reads the same semantics regardless of symbology.

### Supported symbologies

- GS1 DataMatrix (ECC 200 + FNC1), GS1 QR Code, GS1-128
- QR Code, Data Matrix, Aztec, PDF417
- EAN/UPC, Code 128 / 39 and other linear barcodes

Decoding uses [zxing-wasm](https://github.com/Sec-ant/zxing-wasm), the
WebAssembly build of [zxing-cpp](https://github.com/zxing-cpp/zxing-cpp);
small images are automatically upscaled and retried.

### Run

```bash
npm install   # postinstall copies zxing_reader.wasm into public/
npm run dev   # http://localhost:3000
```

Production: `npm run build && npm start`, or deploy straight to Vercel
with no extra configuration.

### Structure

- `app/page.js` — drag / paste / file picker, decoding, results, intro
- `lib/gs1.js` — GS1 AI parsing (bracketed and GS-separated raw forms)
- `scripts/copy-wasm.mjs` — copies the decoder wasm into `public/` on install
