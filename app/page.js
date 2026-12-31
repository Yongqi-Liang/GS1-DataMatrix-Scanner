"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseGS1, isGS1Result, formatBracketed, formatRaw } from "../lib/gs1";

let readerPromise = null;
function loadReader() {
  if (!readerPromise) {
    readerPromise = import("zxing-wasm/reader").then((mod) => {
      mod.setZXingModuleOverrides({
        locateFile: (path) =>
          path.endsWith(".wasm") ? "/zxing_reader.wasm" : path,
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

export default function Home() {
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [fileName, setFileName] = useState("");
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const [formatMode, setFormatMode] = useState("bracketed"); // "bracketed" | "raw"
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
    <main className="wrap">
      <h1>GS1 扫码器</h1>
      <p className="sub">
        把图片<strong>拖进来</strong>，或在其他程序里复制图片后回到本页按{" "}
        <kbd>Ctrl/⌘ + V</kbd> 粘贴，即可识别 GS1 DataMatrix、GS1 QR、条形码等。
        全部在浏览器本地解码，图片不上传。
      </p>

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
    </main>
  );
}
