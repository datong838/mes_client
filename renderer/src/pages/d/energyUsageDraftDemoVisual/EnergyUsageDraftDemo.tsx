// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Split, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./energyUsageDraftDemo.css";

const points = [
  { id: "dl01", no: "DL-2026-01", name: "挤压车间用电", note: "起值 12,000 kWh", amount: "本期核对中", amountNote: "上期 11,240 kWh", owner: "能源管理员 何静", status: "待核对", tone: "warn" },
  { id: "dl03", no: "DL-2026-03", name: "时效车间用电", note: "起值 4,200 kWh", amount: "4,860 kWh", amountNote: "较上期 +8.1%", owner: "能源管理员 何静", status: "已核对", tone: "done" },
  { id: "dl09", no: "DL-2026-09", name: "公共与空压站", note: "起值 1,000 kWh", amount: "1,120 kWh", amountNote: "较上期 +12.0%", owner: "能源主管 罗成", status: "差异待查", tone: "danger" },
];

export default function EnergyUsageDraftDemo({ onBack }) {
  const [active, setActive] = useState("dl01");
  const [form, setForm] = useState({ reading: "", at: "2026-11-14", reason: "待核对", note: "" });
  const [preview, setPreview] = useState(false);
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setPreview(false);
  };
  const value = Number(String(form.reading).replace(/,/g, ""));
  const base = 12000;
  const valid = form.reading !== "" && Number.isFinite(value) && value >= base;
  const usage = valid ? value - base : 0;
  const delta = valid ? Math.round(((usage - 11240) / 11240) * 1000) / 10 : 0;
  const current = points.find((item) => item.id === active) || points[0];

  return (
    <WorkSurface
      eyebrow="能源工作 / ENE-01 用量核对"
      title="核对本期用电量"
      lead="用起值与本期读数核对用量，再与上期、产量比对解释差异。本次填写只形成核对草稿，不保存读数、不发布分摊、不进入成本。"
      meta={["责任岗：能源管理员 何静", "期间：2026-11-01 至 2026-11-14", "一厂 3 个计量点"]}
      back={{ href: "#energy-journey", label: "返回能源跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "待核对计量点", value: "1 个", note: "DL-2026-01 挤压车间", tone: "warn" },
        { label: "已核对", value: "1 个", note: "时效 4,860 kWh", tone: "done" },
        { label: "差异待查", value: "1 个", note: "空压站 +12.0%", tone: "danger" },
        { label: "本期合计", value: "11,980 kWh", note: "三表合计" },
      ]}
    >
      <Split
        main={
          <>
            <Queue title="本期计量点" note="点选计量点后核对用量。" rows={points} value={active} onChange={setActive} columns={["计量点", "位置", "本期用量 / 对比", "责任岗", "状态"]} footer="用量按起值与读数计算；缺读与差异标记不因核对而消除。" />
            <Panel title="核对用量" note="本期读数需不小于起值；差异原因要写清依据。" aside={<span className="pw-owner">{current.no}</span>}>
              <Fields
                items={[
                  { key: "reading", label: "本期读数", unit: "kWh", type: "number", placeholder: "不小于 12,000" },
                  { key: "at", label: "抄表日期", type: "date" },
                  { key: "reason", label: "差异原因", type: "select", options: ["待核对", "产量增加", "设备空转或待机", "计量异常", "上期读数有误"] },
                  { key: "note", label: "核对说明", type: "textarea", rows: 3, wide: true, placeholder: "写明产量、开动班次或异常时段" },
                ]}
                values={form}
                onChange={set}
              />
              <Actions>
                <button type="button" className="pw-btn" onClick={() => setPreview(true)}>预览用量与差异</button>
                <a className="pw-btn is-ghost" href="#energy-sharing-demo">查看分摊比例</a>
              </Actions>
              <PreviewBlock
                title="用量与差异预览"
                tone={preview ? (valid ? (Math.abs(delta) > 10 ? "warn" : "info") : "warn") : undefined}
                empty="填写本期读数后预览。"
                note="预览只在本页显示；核对结论不替代分摊发布与成本确认。"
                rows={preview ? [
                  ["计量点", `${current.no} · ${current.name}`],
                  ["起值 / 本期读数", `${base.toLocaleString("zh-CN")} / ${form.reading || "未填"} kWh`],
                  ["本期用量", valid ? `${usage.toLocaleString("zh-CN")} kWh` : "待补"],
                  ["与上期对比", valid ? `${delta > 0 ? "+" : ""}${delta}%（上期 11,240 kWh）` : "待补"],
                  ["差异原因", form.reason],
                  ["是否需要说明", valid && Math.abs(delta) > 10 ? "是，超过 10%，需能源主管复核" : "否，处于常规波动范围"],
                ] : []}
              />
            </Panel>
          </>
        }
        side={
          <>
            <Panel title="对照资料" note="用量差异需要产量与开动记录支撑。">
              <Facts
                rows={[
                  ["本期产量", "挤压 486 t（MO-2026-1187 等 6 单）"],
                  ["上期产量", "452 t"],
                  ["单位电耗", "24.7 kWh/t（上期 24.9）"],
                  ["开动班次", "两班 13 天，停机 17.8 h"],
                  ["同期异常", "11-13 二车间换表，分表缺读 1 次"],
                ]}
              />
            </Panel>
            <Notices
              items={[
                { title: "核对不改分摊", text: "用量核对结论不直接改分摊比例；分摊按已发布口径另行确认。", tone: "warn" },
                { title: "低于起值先查表", text: "读数小于起值时先核对表计与抄表时间，不按 0 或用估算值替代。", tone: "danger" },
                { title: "跨期抄表要说明", text: "11-14 抄表跨入次日 02:00 的用电计入本期，需在说明中写明。", tone: "info" },
                { title: "空压站差异待查", text: "DL-2026-09 较上期 +12.0%，在查明前不并入车间分摊。", tone: "danger" },
              ]}
            />
          </>
        }
      />
    </WorkSurface>
  );
}
