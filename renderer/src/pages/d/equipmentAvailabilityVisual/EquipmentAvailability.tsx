// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useEffect, useState } from "react";
import { WorkSurface, Split, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./equipmentAvailability.css";

/**
 * 设备计划与现场状态
 *
 * 真实来源：/api/tnet/page/equipmentAvailability —— 老库 pubsbxx 100 行 = 96 台设备 + 4 家外协厂
 *   字段：equipmentCode / equipmentName / spec / deptName / isVendor / careDays / careStatus / statusRaw
 *
 * 老库没有的三块，页面如实写「来源缺失」，不编：
 *   ① 当日可用时段（没有设备排产日历）；
 *   ② 责任岗（设备台账没有责任人字段）；
 *   ③ 复验结论（没有维修/复验台账）。
 * careDays ≥ 36500 视为「保养周期未设」（那是 100 年）。
 */
const isUnset = (d) => !d || d >= 36500;

export default function EquipmentAvailability({ onBack }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [active, setActive] = useState("");
  const [form, setForm] = useState({ state: "运行中", at: "", by: "", note: "" });
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true); setError("");
    fetch("/api/tnet/page/equipmentAvailability?pageSize=200")
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => {
        if (!alive) return;
        const list = (d?.items || []).slice().sort((a, b) => {
          const rank = (x) => (x.careStatus === "abnormal" ? 0 : x.isVendor ? 2 : 1);
          return rank(a) - rank(b) || String(a.equipmentCode).localeCompare(String(b.equipmentCode));
        });
        setRows(list.map((x) => ({
          id: String(x.id),
          no: String(x.equipmentCode || x.id),
          name: x.equipmentName || x.spec || "(未命名)",
          note: [x.isVendor ? "外协厂" : "", x.deptName || (x.isVendor ? "无部门" : "")].filter(Boolean).join(" · "),
          amount: "—",
          amountNote: [x.isVendor && x.careStatus === "abnormal" ? "保养异常" : "",
                       isUnset(Number(x.careDays)) ? "保养周期未设" : `保养周期 ${x.careDays} 天`].filter(Boolean).join(" · "),
          owner: "来源缺失",
          // 外协厂优先标「外协厂」（这是身份，不是保养状态），保养异常写进 note 追加位
          status: x.isVendor ? "外协厂" : x.careStatus === "abnormal" ? "保养异常" : "在用",
          tone: x.isVendor ? "info" : x.careStatus === "abnormal" ? "warn" : "done",
        })));
        setActive(String(list[0]?.id ?? ""));
      })
      .catch((e) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const set = (key, value) => { setForm((prev) => ({ ...prev, [key]: value })); setPreview(false); };
  const current = rows.find((item) => item.id === active) || rows[0] || null;
  const abnormal = rows.filter((r) => r.status === "保养异常").length;
  const vendors = rows.filter((r) => r.status === "外协厂").length;
  const unset = rows.filter((r) => r.amountNote === "保养周期未设").length;

  return (
    <WorkSurface
      eyebrow="设备工作区 / EQ-01 设备与日历"
      title="设备计划与现场状态"
      lead="计划占用、设备资格与现场实际状态分别核对；日历上的空档不等于设备可以排产。现有数据没有排产日历与复验台账，本页只给台账事实。"
      meta={["责任岗：来源缺失（现有设备台账无责任人）", `范围：现有数据 ${rows.length} 条设备记录`, "日期：以台账为准"]}
      back={{ href: "#maintenance-journey", label: "返回设备维修跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "设备记录", value: loading ? "…" : `${rows.length} 条`, note: "pubsbxx 全量", tone: "done" },
        { label: "保养异常", value: loading ? "…" : `${abnormal} 条`, note: "careStatus=abnormal", tone: abnormal ? "warn" : "done" },
        { label: "外协厂", value: loading ? "…" : `${vendors} 家`, note: "isVendor=true", tone: "info" },
        { label: "当日可用时段", value: "来源缺失", note: "现有数据没有设备排产日历", tone: "danger" },
      ]}
    >
      <Split
        main={
          <>
            <Queue
              title="设备台账与保养状态"
              note={loading ? "正在读取现有设备台账…" : error ? `读取失败：${error}` : "点选设备查看现场核对；可用时段与责任岗现有数据没有来源。"}
              rows={rows}
              value={active}
              onChange={setActive}
              columns={["设备编号", "设备与位置", "可用 / 排产", "责任岗", "状态"]}
              footer="「可用 / 排产」一列不填数字：现有数据没有排产日历，填任何时长都是编的。"
            />
            <Panel title="现场状态核对" note="本次填写只登记现场观察，不改变设备主数据、不修改排产、也不解除维修或复验状态。" aside={<span className="pw-owner">{current?.no || "—"}</span>}>
              <Fields
                items={[
                  { key: "state", label: "现场实际状态", type: "select", options: ["运行中", "停机待复验", "维修占用", "停机待件", "观察期运行"] },
                  { key: "at", label: "核对时间", placeholder: "2026-12-10 09:20" },
                  { key: "by", label: "核对人", placeholder: "现场班组长" },
                  { key: "note", label: "现场观察", type: "textarea", rows: 3, wide: true, placeholder: "记录防护、渗漏、异响等可见现象" },
                ]}
                values={form}
                onChange={set}
              />
              <Actions>
                <button type="button" className="pw-btn" onClick={() => setPreview(true)}>预览核对结果</button>
              </Actions>
              <PreviewBlock
                title="核对结果预览"
                tone={preview ? "warn" : undefined}
                empty="填写现场状态后生成预览。"
                note="现场核对结果只作为排产参考；是否可排产还要看设备资格与复验结论（现有数据没有复验台账，需现场确认）。"
                rows={preview ? [
                  ["设备", `${current?.no || "—"} · ${current?.name || "—"}`],
                  ["现场状态（填写）", form.state],
                  ["核对时间 / 核对人", `${form.at || "未填"} / ${form.by || "未填"}`],
                  ["台账保养状态", current ? `${current.status}（${current.amountNote}）` : "—"],
                  ["结论", "现场状态与台账分别记录；现有数据没有复验结论，不能据此判可排产"],
                ] : []}
              />
            </Panel>
          </>
        }
        side={
          <>
            <Panel title="当日时段" note={`${current?.name || ""} · 现有数据没有排产日历`}>
              <div className="pw-slot">
                <div><span>—</span><strong>—</strong><small>来源缺失：现有数据没有设备排产日历表，不编可用时段</small></div>
              </div>
            </Panel>
            <Notices
              items={[
                { title: "计划空档 ≠ 可用", text: "现有数据没有排产日历，看不到任何空档；不能把「没记录」当成「空闲可排」。", tone: "warn" },
                { title: "维修 / 复验无台账", text: "现有数据没有维修与复验记录，本页无法判断某台设备是否完修待复验。", tone: "danger" },
                { title: "保养周期未设的要补", text: `台账里 ${unset} 条是「保养周期未设」（careDays ≥ 36500），需设备岗补。`, tone: "info" },
                { title: "外协厂无部门", text: `${vendors} 家外协厂在台账里没有部门归属，排产时不能当自有产能。`, tone: "warn" },
              ]}
            />
          </>
        }
      />
    </WorkSurface>
  );
}
