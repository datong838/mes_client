/**
 * 客户工程资料的规格版本 —— 真实数据（2026-12-10）
 *
 * 为什么不用 page/customerConfirm：那 22 条其实是**工程文档**（docFileDetails），
 * customerName 里装的是文档标题，跟「客户工程资料的版本对照」不是一回事。
 *
 * 真实来源：/api/tnet/page/customer-spec-versions
 *   · 清单：有 ≥2 个版本历史的规格（942 个，其中两版都有内容的 56 个排在前面；已排除 LEGACY_DEFAULT_product_spec 锚点）
 *   · 单规格：最近两版（有实质内容的优先，其次 revision_no 倒序），字段 alloy/temper/长度/单重/膜厚/硬度/包装/生效日/状态
 *   · 产品名与客户代码取型材档案 wlmz（wlxh = 规格编码）
 *   · 老库多数版本行只有版本号没内容（22,294 行里 21,772 行合金为空），此时字段显示「来源缺失」
 */
import { useEffect, useState } from 'react';

export interface SpecRevision {
  revisionNo: number; alloyGrade: string; temper: string; surfaceCode: string; colorCode: string;
  lengthMm: number | null; lengthToleranceMm: number | null; linearMassKgM: number | null;
  pieceMassKg: number | null; coatingUm: number | null; hardness: string;
  piecesPerPack: number | null; validFrom: string; status: string;
}

export interface SpecVersionView {
  id: string; label: string; status: string; date: string;
  drawing: string; spec: string; opinion: string; follow: string;
  revision: SpecRevision;
  raw: {
    alloy: string; temper: string; color: string;
    length: string; pieceMass: string; coating: string; hardness: string;
    piecesPerPack: string; validFrom: string; status: string;
  };
}

const dash = (v: unknown) => (v === null || v === undefined || v === '' ? '来源缺失' : String(v));
// 状态取值实测只有三种：draft 21,772 / released 379 / retired 143，没有第四种，不预留未知键
const STATUS_CN: Record<string, string> = { draft: '草稿', released: '已发布', retired: '已退役' };

function toRaw(r: SpecRevision) {
  return {
    alloy: dash(r.alloyGrade),
    temper: dash(r.temper),
    color: dash(r.colorCode),
    length: r.lengthMm === null ? '来源缺失' : `${r.lengthMm} mm`,
    pieceMass: r.pieceMassKg === null ? '来源缺失' : `${r.pieceMassKg} kg`,
    coating: r.coatingUm === null ? '来源缺失' : `${r.coatingUm}`,
    hardness: dash(r.hardness),
    piecesPerPack: r.piecesPerPack === null ? '来源缺失' : String(r.piecesPerPack),
    validFrom: dash(r.validFrom),
    status: STATUS_CN[r.status] || dash(r.status),
  };
}

export function useSpecVersions() {
  const [versions, setVersions] = useState<SpecVersionView[]>([]);
  const [meta, setMeta] = useState<{ specCode: string; productName: string; customerCode: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    (async () => {
      // 先拿一份「有多版本历史」的规格清单，取第一张做当前对照对象
      const l = await fetch('/api/tnet/page/customer-spec-versions?pageSize=1');
      if (!l.ok) throw new Error(`清单 HTTP ${l.status}`);
      const dl = await l.json();
      const code = (dl?.items || [])[0]?.specCode;
      if (!code) { if (alive) setVersions([]); return; }
      const r = await fetch(`/api/tnet/page/customer-spec-versions?specCode=${encodeURIComponent(code)}`);
      if (!r.ok) throw new Error(`明细 HTTP ${r.status}`);
      const d = await r.json();
      const revs = (d?.revisions || []) as SpecRevision[];
      if (alive) {
        setMeta({ specCode: d.specCode, productName: d.productName || '', customerCode: d.customerCode || '' });
        setVersions(revs.map((rev) => {
          const raw = toRaw(rev);
          return {
            id: `r${rev.revisionNo}`,
            label: `第 ${rev.revisionNo} 版`,
            status: raw.status,
            date: raw.validFrom,
            drawing: `规格 ${d.specCode}${d.productName ? ` · ${d.productName}` : ''}`,
            spec: `长度 ${raw.length} · 单重 ${raw.pieceMass} · 膜厚 ${raw.coating} · 硬度 ${raw.hardness}`,
            opinion: rev.status === 'draft' ? '本版为草稿，尚未发布；客户意见需以原件为准。'
              : rev.status === 'retired' ? '本版已退役，新单不应再按此版排产；客户意见以原件为准。'
              : '本版已发布，客户意见以原件为准。',
            follow: `销售与产品工程按第 ${rev.revisionNo} 版核对合金（${raw.alloy}）、状态（${raw.temper}）、颜色（${raw.color}）与包装数（${raw.piecesPerPack}）。`,
            revision: rev,
            raw,
          };
        }));
      }
    })()
      .catch((e) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  return { versions, meta, loading, error };
}
