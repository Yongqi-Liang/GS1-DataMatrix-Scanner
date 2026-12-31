// GS1 Application Identifier (AI) parsing.
// Handles both the bracketed human-readable form "(01)...(21)..."
// (which is what zxing-cpp returns for GS1 content) and the raw form
// where variable-length fields are terminated by the GS separator (\x1d).

const AI_INFO = {
  "00": { name: "SSCC（系列货运包装箱代码）", fixed: 18 },
  "01": { name: "GTIN（全球贸易项目代码）", fixed: 14 },
  "02": { name: "GTIN of contained items（内含项目 GTIN）", fixed: 14 },
  "10": { name: "批号 / 批次（Batch/Lot）" },
  "11": { name: "生产日期（Production date）", fixed: 6, date: true },
  "12": { name: "付款截止日期（Due date）", fixed: 6, date: true },
  "13": { name: "包装日期（Packaging date）", fixed: 6, date: true },
  "15": { name: "保质期 / 最佳食用日期（Best before）", fixed: 6, date: true },
  "16": { name: "销售截止日期（Sell by）", fixed: 6, date: true },
  "17": { name: "有效期 / 到期日（Expiration date）", fixed: 6, date: true },
  "20": { name: "产品变体（Variant）", fixed: 2 },
  "21": { name: "序列号（Serial number）" },
  "22": { name: "消费品变体（Consumer product variant）" },
  "30": { name: "数量（Count of items）" },
  "37": { name: "内含单元数量（Count of trade items）" },
  "240": { name: "附加产品标识（Additional item ID）" },
  "241": { name: "客户零件号（Customer part number）" },
  "242": { name: "定制生产变体号（Made-to-order variation）" },
  "243": { name: "包装组件号（Packaging component number）" },
  "250": { name: "二级序列号（Secondary serial）" },
  "251": { name: "源实体参考（Reference to source entity）" },
  "253": { name: "全球文件类型标识 GDTI" },
  "254": { name: "GLN 扩展组件" },
  "255": { name: "全球优惠券代码 GCN" },
  "400": { name: "客户订单号（Customer PO）" },
  "401": { name: "全球托运标识 GINC" },
  "402": { name: "全球发货标识 GSIN", fixed: 17 },
  "403": { name: "路线代码（Routing code）" },
  "410": { name: "收货方 GLN（Ship to）", fixed: 13 },
  "411": { name: "开票方 GLN（Bill to）", fixed: 13 },
  "412": { name: "采购方 GLN（Purchased from）", fixed: 13 },
  "413": { name: "最终收货方 GLN（Ship for）", fixed: 13 },
  "414": { name: "物理位置 GLN", fixed: 13 },
  "415": { name: "开票方 GLN（Invoicing party）", fixed: 13 },
  "416": { name: "生产/服务位置 GLN", fixed: 13 },
  "417": { name: "参与方 GLN", fixed: 13 },
  "420": { name: "收货方邮政编码" },
  "422": { name: "原产国（Country of origin）", fixed: 3 },
  "7001": { name: "NATO 库存号 NSN", fixed: 13 },
  "7003": { name: "到期日期时间", fixed: 10 },
  "7020": { name: "翻新批次 ID" },
  "8003": { name: "全球可回收资产标识 GRAI" },
  "8004": { name: "全球个人资产标识 GIAI" },
  "8006": { name: "贸易项目组件标识", fixed: 18 },
  "8010": { name: "组件/零件标识 CPID" },
  "8011": { name: "组件/零件序列号 CPID serial" },
  "8017": { name: "全球服务关系号 GSRN（提供方）", fixed: 18 },
  "8018": { name: "全球服务关系号 GSRN（接受方）", fixed: 18 },
  "8020": { name: "付款单参考号" },
  "8200": { name: "产品包装 URL" },
};

// Measure AIs: 310x-316x etc. last digit = decimal places.
const MEASURE = {
  "310": "净重（kg）", "311": "长度（m）", "312": "宽度（m）",
  "313": "深度/厚度（m）", "314": "面积（m²）", "315": "净体积（L）",
  "316": "净体积（m³）", "320": "净重（lb）", "321": "长度（in）",
  "322": "长度（ft）", "323": "长度（yd）", "324": "宽度（in）",
  "325": "宽度（ft）", "326": "宽度（yd）", "327": "深度（in）",
  "328": "深度（ft）", "329": "深度（yd）", "330": "毛重（kg）",
  "331": "物流长度（m）", "332": "物流宽度（m）", "333": "物流深度（m）",
  "334": "物流面积（m²）", "335": "物流体积（L）", "336": "物流体积（m³）",
  "337": "每平方米千克数", "340": "毛重（lb）", "341": "物流长度（in）",
  "342": "物流长度（ft）", "343": "物流长度（yd）", "344": "物流宽度（in）",
  "345": "物流宽度（ft）", "346": "物流宽度（yd）", "347": "物流深度（in）",
  "348": "物流深度（ft）", "349": "物流深度（yd）", "350": "面积（in²）",
  "351": "面积（ft²）", "352": "面积（yd²）", "353": "物流面积（in²）",
  "354": "物流面积（ft²）", "355": "物流面积（yd²）", "356": "净重（troy oz）",
  "357": "净体积（oz）", "360": "净体积（qt）", "361": "净体积（gal）",
  "362": "物流体积（qt）", "363": "物流体积（gal）", "364": "净体积（in³）",
  "365": "净体积（ft³）", "366": "净体积（yd³）", "367": "物流体积（in³）",
  "368": "物流体积（ft³）", "369": "物流体积（yd³）",
};

function aiInfo(ai) {
  if (AI_INFO[ai]) return AI_INFO[ai];
  if (ai.length === 4 && MEASURE[ai.slice(0, 3)]) {
    const decimals = Number(ai[3]);
    return { name: MEASURE[ai.slice(0, 3)], fixed: 6, decimals };
  }
  if (/^9\d$/.test(ai)) return { name: "内部使用（Company internal）" };
  return { name: "未知 AI" };
}

function formatDate(yymmdd) {
  if (!/^\d{6}$/.test(yymmdd)) return null;
  const yy = Number(yymmdd.slice(0, 2));
  const mm = yymmdd.slice(2, 4);
  const dd = yymmdd.slice(4, 6);
  const year = yy >= 51 ? 1900 + yy : 2000 + yy; // GS1 sliding window
  if (dd === "00") return `${year}-${mm}（月末）`;
  return `${year}-${mm}-${dd}`;
}

function decorate(ai, value) {
  const info = aiInfo(ai);
  let display = value;
  if (info.date) {
    const d = formatDate(value);
    if (d) display = `${value} → ${d}`;
  } else if (info.decimals != null && /^\d{6}$/.test(value)) {
    const n = Number(value) / 10 ** info.decimals;
    display = `${value} → ${n}`;
  }
  return { ai, name: info.name, value, display };
}

export function parseGS1(text) {
  if (!text) return null;
  const s = text.trim();

  // Bracketed form: (01)26924147681015(21)606764493175...
  if (/^\(\d{2,4}\)/.test(s)) {
    const parts = [];
    const re = /\((\d{2,4})\)([^(]*)/g;
    let m;
    while ((m = re.exec(s)) !== null) {
      parts.push(decorate(m[1], m[2].replace(/\x1d/g, "")));
    }
    return parts.length ? parts : null;
  }

  // Raw form, possibly with GS (\x1d) separators and a leading FNC1 marker.
  const raw = s.replace(/^\]d2/, "").replace(/^\x1d/, "");
  if (!/^\d{2}/.test(raw)) return null;
  const parts = [];
  let i = 0;
  while (i < raw.length) {
    // Longest AI match first (4, 3, then 2 digits).
    let ai = null;
    for (const len of [4, 3, 2]) {
      const cand = raw.slice(i, i + len);
      if (AI_INFO[cand] || (len === 4 && MEASURE[cand.slice(0, 3)]) || (len === 2 && /^9\d$/.test(cand))) {
        ai = cand;
        break;
      }
    }
    if (!ai) return parts.length ? parts : null;
    i += ai.length;
    const info = aiInfo(ai);
    let value;
    if (info.fixed) {
      value = raw.slice(i, i + info.fixed);
      i += info.fixed;
    } else {
      const gs = raw.indexOf("\x1d", i);
      if (gs === -1) {
        value = raw.slice(i);
        i = raw.length;
      } else {
        value = raw.slice(i, gs);
        i = gs + 1;
      }
    }
    if (!value) break;
    parts.push(decorate(ai, value));
  }
  return parts.length ? parts : null;
}

export function isGS1Result(result) {
  return (
    result?.contentType === "GS1" ||
    /^\]d2|^\]Q3|^\]C1/.test(result?.symbologyIdentifier || "") ||
    /^\(\d{2,4}\)/.test(result?.text || "")
  );
}

// Rebuild the two standard presentations from parsed AI parts.
// Bracketed: (01)...(21)...  Raw: AI+value concatenated, variable-length
// fields (except the last) terminated by the GS separator (\x1d), which is
// how the data is actually encoded in the symbol (after the FNC1 marker).
export function formatBracketed(parts) {
  return parts.map((p) => `(${p.ai})${p.value}`).join("");
}

export function formatRaw(parts) {
  return parts
    .map((p, i) => {
      const needsGs = !aiInfo(p.ai).fixed && i < parts.length - 1;
      return `${p.ai}${p.value}${needsGs ? "\x1d" : ""}`;
    })
    .join("");
}
