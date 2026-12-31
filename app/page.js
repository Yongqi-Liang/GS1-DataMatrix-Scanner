"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseGS1, isGS1Result, formatBracketed, formatRaw } from "../lib/gs1";

let readerPromise = null;
function loadReader() {
  if (!readerPromise) {
    readerPromise = import("zxing-wasm/reader").then((mod) => {
      mod.setZXingModuleOverrides({
        locateFile: (path) =>
          path.endsWith(".wasm")
            ? `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/zxing_reader.wasm`
            : path,
      });
      return mod;
    });
  }
  return readerPromise;
}

// Small / blurry photos decode much better upscaled. Returns a Blob to scan.
async function prepareBlob(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const maxSide = Math.max(bitmap.width, bitmap.height);
    if (maxSide >= 1000) return file;
    const scale = Math.min(4, Math.ceil(1200 / maxSide));
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width * scale;
    canvas.height = bitmap.height * scale;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
    return blob || file;
  } catch {
    return file;
  }
}

async function decodeFile(file) {
  const { readBarcodesFromImageFile } = await loadReader();
  const options = {
    tryHarder: true,
    tryRotate: true,
    tryInvert: true,
    tryDownscale: true,
    maxNumberOfSymbols: 10,
  };
  let results = await readBarcodesFromImageFile(file, options);
  results = results.filter((r) => r.isValid && r.text);
  if (results.length === 0) {
    const prepared = await prepareBlob(file);
    if (prepared !== file) {
      results = (await readBarcodesFromImageFile(prepared, options)).filter(
        (r) => r.isValid && r.text
      );
    }
  }
  return results;
}


const INTRO = {
  zh: {
    aboutTitle: "关于这个项目",
    about:
      "GS1 DataMatrix Scanner 是一个开源的浏览器扫码工具：把图片拖拽进页面，或从其他程序复制图片后粘贴（Ctrl/⌘ + V），即可识别 GS1 DataMatrix、GS1 QR Code、GS1-128 以及常见条形码，并把 GS1 应用标识符（AI）逐项解析。解码引擎是 zxing-cpp 的 WebAssembly 版，全部在浏览器本地运行，图片不上传服务器。",
    codeTitle: "这是什么码？GS1 DataMatrix",
    code: [
      "Data Matrix 是一种二维矩阵码（ECC 200），由黑白方块组成，左侧和底部是实心的 L 形寻像边，另外两边是交替的时钟边。它能在很小的面积里装下较多数据，并带纠错，所以广泛用在药品、医疗器械、电子元件等小件物品的追溯标签上。",
      "GS1 DataMatrix 是它在 GS1 标准下的用法：数据开头带一个 FNC1 标记，表明内容按 GS1 规则组织——一串「应用标识符（AI）+ 值」。例如 (01) 是 GTIN（产品代码），(21) 是序列号，(17) 是有效期，(10) 是批号。括号只是人读格式，码里实际编码的是 AI 数字本身，变长字段之间用 GS 分隔符切分——本页结果区可以切换「括号串 / 原始串」查看两种形态。",
      "药品追溯是典型场景：一件药品的中包或大箱上印一个 GS1 DataMatrix，扫一下就能拿到产品、批号、有效期和唯一序列号，出入库、召回、验真都靠它。",
    ],
    gs1Title: "什么是 GS1？",
    gs1: [
      "GS1 是全球通用的供应链标识标准组织（前身是 EAN/UCC），我们日常商品上的条形码（EAN-13）就是它制定的。它给产品（GTIN）、物流单元（SSCC）、位置（GLN）、资产、单据等都定义了全球唯一的编码方式，让不同企业、不同国家的系统能用同一种语言交换数据。",
      "GS1 的核心机制是应用标识符（Application Identifier，AI）：用 2~4 位数字前缀标明后面数据的含义，(01) 产品、(10) 批号、(17) 有效期、(21) 序列号、(00) 托盘/箱号等等。同一套 AI 规则可以装进 GS1-128（一维）、GS1 DataMatrix、GS1 QR Code 等不同码制里，扫码设备读到的都是同一套语义。",
    ],
    author: "作者",
    repo: "GitHub 仓库",
  },
  en: {
    aboutTitle: "About this project",
    about:
      "GS1 DataMatrix Scanner is an open-source browser-based scanner: drag an image into the page, or copy an image in another app and paste it here (Ctrl/⌘ + V), to decode GS1 DataMatrix, GS1 QR Code, GS1-128 and common barcodes, with every GS1 Application Identifier (AI) parsed out. Decoding runs entirely in your browser via the WebAssembly build of zxing-cpp — images are never uploaded.",
    codeTitle: "What code is this? GS1 DataMatrix",
    code: [
      "Data Matrix is a 2D matrix symbology (ECC 200) made of black and white cells, with solid L-shaped finder borders on the left and bottom and alternating clock tracks on the other two sides. It packs a lot of data into a tiny area with error correction, which is why it is widely used on traceability labels for pharmaceuticals, medical devices and electronic components.",
      "GS1 DataMatrix is its GS1-standard form: the data starts with an FNC1 marker and is organised as a series of Application Identifier (AI) + value pairs — (01) GTIN, (21) serial number, (17) expiration date, (10) batch/lot. The parentheses are only the human-readable presentation; the symbol itself encodes the AI digits, with GS separators terminating variable-length fields. Use the bracketed/raw toggle in the result card to see both forms.",
      "Pharma traceability is the classic use case: one GS1 DataMatrix on a carton or case carries the product, batch, expiry and a unique serial, powering goods-in/out, recalls and authentication.",
    ],
    gs1Title: "What is GS1?",
    gs1: [
      "GS1 is the global supply-chain identification standards organisation (formerly EAN/UCC) behind the EAN-13 barcode on everyday products. It defines globally unique keys for products (GTIN), logistic units (SSCC), locations (GLN), assets and documents, so systems across companies and countries can exchange data in one common language.",
      "Its core mechanism is the Application Identifier (AI): a 2–4 digit prefix that declares what the following data means — (01) product, (10) batch, (17) expiry, (21) serial, (00) pallet/case ID, and so on. The same AI grammar fits into GS1-128 (linear), GS1 DataMatrix and GS1 QR Code, so every scanner reads the same semantics regardless of symbology.",
    ],
    author: "Author",
    repo: "GitHub repository",
  },
};

function Intro({ lang }) {
  const t = INTRO[lang];
  return (
    <section className="intro">
      <h2>{t.aboutTitle}</h2>
      <p>{t.about}</p>
      <p className="meta">
        {t.author}:{" "}
        <a href="https://github.com/Yongqi-Liang" target="_blank" rel="noreferrer">Yongqi Liang</a>
        {" · "}
        {t.repo}:{" "}
        <a href="https://github.com/Yongqi-Liang/GS1-DataMatrix-Scanner" target="_blank" rel="noreferrer">
          github.com/Yongqi-Liang/GS1-DataMatrix-Scanner
        </a>
      </p>
      <h2>{t.codeTitle}</h2>
      {t.code.map((para, i) => <p key={i}>{para}</p>)}
      <h2>{t.gs1Title}</h2>
      {t.gs1.map((para, i) => <p key={i}>{para}</p>)}
    </section>
  );
}

export default function Home() {
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [fileName, setFileName] = useState("");
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const [formatMode, setFormatMode] = useState("bracketed"); // "bracketed" | "raw"
  const [lang, setLang] = useState("zh");
  const inputRef = useRef(null);

  const handleFile = useCallback(async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("这不是图片文件，请拖入 / 粘贴图片。");
      return;
    }
    setError("");
    setBusy(true);
    setResults(null);
    setFileName(file.name || "粘贴的图片");
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(file);
    });
    try {
      const found = await decodeFile(file);
      setResults(found);
      if (found.length) {
        setHistory((h) =>
          [
            ...found.map((r) => ({
              text: r.text,
              format: r.format,
              at: new Date().toLocaleTimeString(),
            })),
            ...h,
          ].slice(0, 20)
        );
      }
    } catch (e) {
      setError(`解码失败：${e?.message || e}`);
    } finally {
      setBusy(false);
    }
  }, []);

  // Paste from clipboard (Ctrl/Cmd+V) anywhere on the page.
  useEffect(() => {
    const onPaste = (e) => {
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          handleFile(item.getAsFile());
          return;
        }
      }
      const file = e.clipboardData?.files?.[0];
      if (file) handleFile(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleFile]);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <div className="header-title">
            <span className="logo">▦</span> GS1 扫码器
            <span className="version">v1.0.0</span>
          </div>
          <div className="header-actions">
            <span className="toggle">
              <button className={lang === "zh" ? "on" : ""} onClick={() => setLang("zh")}>中文</button>
              <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>EN</button>
            </span>
            <a
              className="repo-link"
              href="https://github.com/Yongqi-Liang/GS1-DataMatrix-Scanner"
              target="_blank"
              rel="noreferrer"
            >
              <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
              Yongqi-Liang/GS1-DataMatrix-Scanner
            </a>
          </div>
        </div>
      </header>
      <main className="wrap">
      <p className="sub">
        把图片<strong>拖进来</strong>，或在其他程序里复制图片后回到本页按{" "}
        <kbd>Ctrl/⌘ + V</kbd> 粘贴，即可识别 GS1 DataMatrix、GS1 QR、条形码等。
        全部在浏览器本地解码，图片不上传。
      </p>

      <div className={`layout${preview ? " has-preview" : ""}`}>
      <div className="col-left">
      <div
        className={`dropzone${dragging ? " dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="待识别图片" className="preview" />
        ) : (
          <div className="hint">
            <div className="hint-icon">▦</div>
            <div>拖拽图片到这里，或粘贴图片，或点击选择文件</div>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>

      {fileName && <p className="filename">{fileName}</p>}
      {busy && <p className="status">识别中…</p>}
      {error && <p className="error">{error}</p>}
      {results && results.length === 0 && !busy && (
        <p className="error">
          没识别到码。试试更清晰、码占画面比例更大的图片，或先裁剪到码附近再粘贴。
        </p>
      )}

      </div>
      <div className="col-right">
      {results?.map((r, idx) => {
        const gs1 = isGS1Result(r) ? parseGS1(r.text) : null;
        const shown = gs1
          ? formatMode === "raw"
            ? formatRaw(gs1)
            : formatBracketed(gs1)
          : r.text;
        return (
          <section key={idx} className="card">
            <div className="card-head">
              <span className="badge">{r.format}</span>
              {gs1 && <span className="badge gs1">GS1</span>}
              {r.symbologyIdentifier && (
                <span className="meta">符号标识 {r.symbologyIdentifier}</span>
              )}
              {r.contentType && <span className="meta">{r.contentType}</span>}
              {gs1 && (
                <span className="toggle">
                  <button
                    className={formatMode === "bracketed" ? "on" : ""}
                    onClick={() => setFormatMode("bracketed")}
                  >
                    括号串
                  </button>
                  <button
                    className={formatMode === "raw" ? "on" : ""}
                    onClick={() => setFormatMode("raw")}
                  >
                    原始串
                  </button>
                </span>
              )}
              <button
                className="copy"
                onClick={() => navigator.clipboard.writeText(shown)}
              >
                复制
              </button>
            </div>
            <code className="raw">{shown.replace(/\x1d/g, "␝")}</code>
            {gs1 && formatMode === "raw" && (
              <p className="meta note">
                ␝ 是 GS 分隔符（变长字段的结束标记），复制时是真正的分隔符字符。
              </p>
            )}
            {gs1 && (
              <table className="ai-table">
                <thead>
                  <tr>
                    <th>AI</th>
                    <th>含义</th>
                    <th>值</th>
                  </tr>
                </thead>
                <tbody>
                  {gs1.map((p, i) => (
                    <tr key={i}>
                      <td>
                        <code>({p.ai})</code>
                      </td>
                      <td>{p.name}</td>
                      <td>
                        <code>{p.display}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        );
      })}

      {history.length > 0 && (
        <section className="history">
          <h2>本次识别记录</h2>
          <ul>
            {history.map((h, i) => (
              <li key={i}>
                <span className="meta">{h.at}</span>{" "}
                <span className="badge small">{h.format}</span>{" "}
                <code>{h.text}</code>
              </li>
            ))}
          </ul>
        </section>
      )}
      </div>
      </div>
      <Intro lang={lang} />
      </main>
    </>
  );
}
