// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68）：原页是编好的换表分段（旧表 16,220→18,420 kWh、新表起值 120 kWh、
// 检定证书 JZ-2026-1187、抄表员曹阳 / 能源管理员何静 / 计量检定顾超、换表单 HB-2026-007）。
// 库里 energy_meter 只有 1 条 LEGACY_DEFAULT 占位、energy_meter_binding 0 条 ——
// 没有任何真实计量点与读数，所以本页只留「换表怎么分段算」的规则与本地试算，不摆假表号与用量。
import React, { useState } from "react";
import { WorkSurface, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./meterReplacement.css";

export default function MeterReplacement({ onBack }) {
  const [form, setForm] = useState({ reading: "", at: "", note: "", start: "" });
  const [preview, setPreview] = useState(false);
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setPreview(false);
  };
  const num = (v) => { const x = Number(String(v).replace(/,/g, "")); return v !== "" && Number.isFinite(x) ? x : null; };
  const start = num(form.start);
  const reading = num(form.reading);
  const valid = start !== null && reading !== null && reading >= start;
  const seg = valid ? Math.round((reading - start) * 100) / 100 : null;

  return (
    <WorkSurface
      eyebrow="能源工作 / ENE-01 表计换表"
      title="换表分段读数"
      lead="换表当日的旧表末值与新表起值分别登记，用量按表计分段计算：旧表算到换表时点，新表从起值算起，两段不合并。本页没有真实表计与读数，只做规则说明与本地试算。"
      meta={["计量台账：0 个在用表（energy_meter 仅 1 条 LEGACY 占位）", "表计绑定：0 条", "检定证书：无记录"]}
      back={{ href: "#energy-journey", label: "返回能源跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "在用表计", value: "0 个", note: "台账只有占位记录" },
        { label: "真实读数", value: "0 条", note: "没有抄表记录" },
        { label: "换表作业单", value: "无", note: "库里没有换表记录" },
        { label: "检定证书", value: "无", note: "没有检定归档" },
      ]}
    >
      <Panel title="本地试算：新表段用量" note="试算只在本页按你填的两个数做减法，不读表计台账、不写任何记录。">
        <Fields
          items={[
            { key: "at", label: "换表/抄表时间", placeholder: "例如 2026-11-15 14:30" },
            { key: "start", label: "新表起值", unit: "kWh", type: "number", placeholder: "换表时新表的起始读数" },
            { key: "reading", label: "新表本期读数", unit: "kWh", type: "number", placeholder: "不小于起值" },
            { key: "note", label: "现场说明", wide: true, placeholder: "表盘、封印与换表后运行情况" },
          ]}
          values={form}
          onChange={set}
        />
        <Actions>
          <button type="button" className="pw-btn" onClick={() => setPreview(true)}>换算新表段用量</button>
          <a className="pw-btn is-ghost" href="#meter-reading-demo">查看抄表页（同样没有真实读数）</a>
        </Actions>
        <PreviewBlock
          title="分段用量预览"
          tone={preview ? (valid ? "info" : "warn") : undefined}
          empty="填入起值与本期读数后换算。"
          note="缺读期间不估算、不按 0 补；试填结果不写入任何表计记录。"
          rows={preview ? [
            ["起值 / 本期读数", `${form.start || "未填"} / ${form.reading || "未填"} kWh`],
            ["新表段用量", seg === null ? "待补（读数须不小于起值）" : `${seg.toLocaleString("zh-CN")} kWh`],
            ["旧表段用量", "需另填旧表两个读数（本页不代算，避免把两段混成一个数）"],
            ["本期合计", seg === null ? "待补" : `${seg.toLocaleString("zh-CN")} kWh（仅新表段）`],
            ["落账", "不落账：本系统还没有表计台账与抄表记录"],
          ] : []}
        />
      </Panel>
      <Notices
        title="换表怎么算才对"
        items={[
          { title: "换表不改旧读数", text: "旧表在换表时点的末值原样保留，新表从起值另开一段，不把两段合成一个读数。", tone: "warn" },
          { title: "缺读不按零", text: "某期没抄到就标缺读，分摊时该段注明缺读，不按 0 参与比例。", tone: "danger" },
          { title: "检定与铅封另存", text: "新表检定证书与铅封号分别归档；读数记录不能代替检定结论。", tone: "info" },
          { title: "换表日不重复计量", text: "换表当日用量只计入旧表末值，新表起值当日为 0 用量。", tone: "info" },
        ]}
      />
      <Facts rows={[["真实的表计台账", "energy_meter 1 条 LEGACY 占位（不是在用表）"], ["表计绑定", "energy_meter_binding 0 条"], ["老库表计", "energyMeterCata / Depart / Device / Recorder 均只有 schema 探针"], ["缺什么", "缺真实表计台账、抄表记录、检定归档三张表的数据"]]} />
    </WorkSurface>
  );
}
