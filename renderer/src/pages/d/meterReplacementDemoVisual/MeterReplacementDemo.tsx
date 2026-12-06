// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./meterReplacementDemo.css";

const segments = [
  { id: "s1", no: "DB-2026-01", name: "旧表 · 11-01 期初读数", note: "换表前第一段起点", amount: "16,220 kWh", amountNote: "已确认", owner: "抄表员 曹阳", status: "已记录", tone: "done" },
  { id: "s2", no: "DB-2026-01", name: "旧表 · 11-15 换表前末值", note: "换表作业时抄见", amount: "18,420 kWh", amountNote: "本段 2,200 kWh", owner: "能源管理员 何静", status: "已确认", tone: "done" },
  { id: "s3", no: "DB-2026-02", name: "新表 · 11-15 起值", note: "检定证书 JZ-2026-1187", amount: "120 kWh", amountNote: "分段起点", owner: "计量检定 顾超", status: "已确认", tone: "done" },
  { id: "s4", no: "DB-2026-02", name: "新表 · 11-25 后续读数", note: "换表后第一次抄表未完成", amount: "缺读", amountNote: "待补抄", owner: "抄表员 曹阳", status: "缺读待补", tone: "danger" },
];

export default function MeterReplacementDemo({ onBack }) {
  const [active, setActive] = useState("s3");
  const [form, setForm] = useState({ reading: "", at: "2026-11-25 10:00", note: "" });
  const [preview, setPreview] = useState(false);
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setPreview(false);
  };
  const value = Number(String(form.reading).replace(/,/g, ""));
  const valid = form.reading !== "" && Number.isFinite(value) && value >= 120;
  const seg = valid ? Math.round((value - 120) * 100) / 100 : 0;
  const total = valid ? 2200 + seg : null;

  return (
    <WorkSurface
      eyebrow="能源工作 / ENE-01 表计换表"
      title="换表分段读数"
      lead="换表当日的旧表末值与新表起值分别登记，用量按表计分段计算。查看与试填都不会改写旧表历史读数，也不合并两段用量。"
      meta={["计量点：二车间用电（DB-2026-01 → DB-2026-02）", "换表日期：2026-11-15", "检定证书：JZ-2026-1187"]}
      back={{ href: "#energy-journey", label: "返回能源跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "旧表末值", value: "18,420 kWh", note: "11-15 换表时抄见", tone: "done" },
        { label: "旧表段用量", value: "2,200 kWh", note: "16,220 → 18,420" },
        { label: "新表起值", value: "120 kWh", note: "检定后启用", tone: "info" },
        { label: "新表段", value: "缺读", note: "11-25 未抄", tone: "danger" },
      ]}
      >
      <Queue title="分段读数记录" note="点选一条查看原始值与来源。" rows={segments} value={active} onChange={setActive} columns={["表计", "分段与日期", "读数", "记录岗", "状态"]} footer="两条表计记录各自独立，换表日不重复计用量；检定证书与铅封记录另行归档。" />
      <Panel title="试填新表后续读数" note="试填只在本页换算分段用量，不改表计记录、不替换缺读状态。" aside={<span className="pw-count">NEW · DB-2026-02</span>}>
        <Fields
          items={[
            { key: "at", label: "抄表时间", placeholder: "2026-11-25 10:00" },
            { key: "reading", label: "新表读数", unit: "kWh", type: "number", placeholder: "不小于起值 120" },
            { key: "note", label: "现场说明", wide: true, placeholder: "表盘、封印与换表后运行情况" },
          ]}
          values={form}
          onChange={set}
        />
        <Actions>
          <button type="button" className="pw-btn" onClick={() => setPreview(true)}>换算分段用量</button>
          <a className="pw-btn is-ghost" href="#meter-reading-demo">登记正式抄表</a>
        </Actions>
        <PreviewBlock
          title="分段用量预览"
          tone={preview ? (valid ? "info" : "warn") : undefined}
          empty="输入新表读数后换算。"
          note="缺读期间不估算、不按 0 补；试填结果不写入表计记录。"
          rows={preview ? [
            ["表计", "DB-2026-02 · 新表"],
            ["起值 / 试填读数", `120 kWh / ${form.reading || "未填"}`],
            ["新表段用量", valid ? `${seg.toLocaleString("zh-CN")} kWh` : "待补"],
            ["旧表段用量", "2,200 kWh（18,420 − 16,220）"],
            ["本期合计", total ? `${total.toLocaleString("zh-CN")} kWh` : "待补"],
            ["缺读处理", "11-13 至 11-24 无读数，保留缺读，不用估算值填补"],
          ] : []}
        />
      </Panel>
      <Notices
        title="例外与结果"
        items={[
          { title: "换表不改旧读数", text: "旧表 16,220 与 18,420 kWh 原样保留；新表从 120 kWh 起算，不并入旧表。", tone: "warn" },
          { title: "缺读不按零", text: "11-25 未抄，新表段显示缺读；分摊时该段标注缺读，不按 0 参与比例。", tone: "danger" },
          { title: "检定与铅封另存", text: "新表检定证书 JZ-2026-1187 与铅封号分别归档，读数记录不代替检定结论。", tone: "info" },
          { title: "换表日不重复计量", text: "11-15 当日用量只计入旧表末值，新表起值当日为 0 用量。", tone: "info" },
        ]}
      />
      <Facts rows={[["换表作业单", "HB-2026-007 · 11-15 14:30 完成"], ["旧表去向", "已封存待检（编号 DB-2026-01）"], ["新表倍率", "80（与旧表一致）"], ["当前分摊", "11 月电费分摊待发布"]]} />
    </WorkSurface>
  );
}
