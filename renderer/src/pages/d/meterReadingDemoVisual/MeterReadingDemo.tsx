// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./meterReadingDemo.css";

const points = [
  { id: "db02", no: "DB-2026-02B", name: "二车间用电 · 新表", note: "11-13 换表，起值 120 kWh", amount: "起值 120", amountNote: "倍率 80", owner: "抄表员 曹阳", status: "缺读待补", tone: "danger" },
  { id: "sb04", no: "SB-2026-004", name: "一车间自来水", note: "今日 09:10 已抄", amount: "3,482 m³", amountNote: "较上期 +12", owner: "抄表员 曹阳", status: "已抄", tone: "done" },
  { id: "qb02", no: "QB-2026-002", name: "热处理天然气", note: "今日 09:25 已抄", amount: "28,640 m³", amountNote: "较上期 +1,120", owner: "抄表员 曹阳", status: "已抄", tone: "done" },
  { id: "db01", no: "DB-2026-01A", name: "一车间用电 · 三段母排", note: "11-13 已抄，倍率 80", amount: "18,420 kWh", amountNote: "本期已确认", owner: "能源管理员 何静", status: "已核对", tone: "done" },
];

export default function MeterReadingDemo({ onBack }) {
  const [active, setActive] = useState("db02");
  const [form, setForm] = useState({ reading: "", at: "2026-11-14 09:40", meter: "DB-2026-02B", note: "" });
  const [preview, setPreview] = useState(false);
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setPreview(false);
  };
  const value = Number(String(form.reading).replace(/,/g, ""));
  const base = 120;
  const valid = form.reading !== "" && Number.isFinite(value) && value >= base;
  const usage = valid ? Math.round((value - base) * 100) / 100 : 0;
  const reverse = form.reading !== "" && Number.isFinite(value) && value < base;

  return (
    <WorkSurface
      narrow
      eyebrow="能源工作 / 现场抄表"
      title="现场抄表读数"
      lead="按表计原值登记本期读数。本次填写只形成抄表记录，不改历史读数、不覆盖换表前的旧表末值，缺读不按 0 计量。"
      meta={["抄表员 曹阳", "二车间配电室 · DB-2026-02B", "11-14 09:40"]}
      back={{ href: "#energy-journey", label: "返回能源跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "今日待抄", value: "1 点", note: "DB-2026-02B 换表后", tone: "warn" },
        { label: "今日已抄", value: "3 点", note: "水、气、电各 1" },
        { label: "缺读", value: "1 次", note: "11-13 换表当日" },
        { label: "本期用电", value: "12,000 kWh", note: "一车间已确认" },
      ]}
      >
      <Queue title="我的抄表任务" note="点选计量点后填写本次读数。" rows={points} value={active} onChange={setActive} columns={["计量点", "位置与表计", "上次读数", "责任岗", "状态"]} />
      <Panel title="填写本次读数" note="按表盘实际数字抄录，不做换算以外的修正。" aside={<span className="pw-count">倍率 80</span>}>
        <Fields
          items={[
            { key: "meter", label: "表计编号", readOnly: true },
            { key: "at", label: "抄表时间", placeholder: "2026-11-14 09:40" },
            { key: "reading", label: "本次读数", unit: "kWh", type: "number", placeholder: "输入表盘原值" },
            { key: "note", label: "现场说明", wide: true, placeholder: "表盘异常、封印状态或其他现场情况" },
          ]}
          values={form}
          onChange={set}
        />
        <Actions>
          <button type="button" className="pw-btn" onClick={() => setPreview(true)}>预览本次用量</button>
          <a className="pw-btn is-ghost" href="#meter-replacement-demo">查看换表分段</a>
        </Actions>
        <PreviewBlock
          title="读数与用量预览"
          tone={preview ? (reverse ? "danger" : "info") : undefined}
          empty="输入本次读数后生成预览。"
          note="用量为本期读数减新表起值；本次填写不会改动旧表末值 18,420 kWh。"
          rows={preview ? [
            ["表计", "DB-2026-02B · 二车间用电"],
            ["新表起值（保留）", `${base} kWh`],
            ["本次读数（填写）", form.reading || "未填"],
            ["本段用量", valid ? `${usage.toLocaleString("zh-CN")} kWh` : "待补"],
            ["读数校验", reverse ? "读数小于起值，需说明表计倒转或换表情况" : valid ? "读数不小于起值，可提交" : "未填写或格式不符"],
            ["提交后状态", "已抄待核对（不改历史与分摊）"],
          ] : []}
        />
      </Panel>
      <Notices
        title="例外与结果"
        items={[
          { title: "缺读不按零", text: "11-13 换表当日未抄，该段保持缺读，不用 0 或估算值填充。", tone: "danger" },
          { title: "换表不改旧读数", text: "旧表末值 18,420 kWh 与新表起值 120 kWh 分别保留，本次只增加新表读数。", tone: "warn" },
          { title: "读数倒转要说明", text: "读数小于起值时先记录现场情况，由能源管理员确认后再计入用量。", tone: "danger" },
          { title: "抄表不发布分摊", text: "抄表只提供用量来源；分摊与成本由能源管理员、成本会计分别办理。", tone: "info" },
        ]}
      />
      <Facts rows={[["计量点状态", "换表后第 2 次抄表"], ["上次抄表", "2026-11-13 15:20 · 起值 120 kWh"], ["关联分摊", "11 月电费分摊待发布（2 份）"]]} />
    </WorkSurface>
  );
}
