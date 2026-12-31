import "./globals.css";

export const metadata = {
  title: "GS1 扫码器",
  description: "拖拽或粘贴图片，识别 GS1 DataMatrix / QR / 条形码",
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
