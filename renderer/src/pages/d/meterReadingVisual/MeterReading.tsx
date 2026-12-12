// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./meterReading.css";

// 编造的 4 个计量点（含假表号与假读数）已按用户要求删除：
// 真库表计台账只有 1 条 LEGACY 占位、0 条绑定、0 条抄表读数。
const points = [];

export default function MeterReading({ onBack }) {
  const [active, setActive] = useState("");
  const [form, setForm] = useState({ reading: "", at: "", meter: "", note: "" });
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
      meta={["责任岗：抄表员", "计量点：真库无绑定", "时间：按现场抄表"]}
      back={{ href: "#energy-journey", label: "返回能源跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "表计台账", value: "1", note: "LEGACY 占位，不是真实表计" },
        { label: "表计绑定", value: "0", note: "没有绑定关系" },
        { label: "抄表读数", value: "0", note: "库里没有读数表" },
        { label: "可抄计量点", value: "0", note: "先建台账与绑定" },
      ]}
      >
      <Queue title="我的抄表任务" note="点选计量点后填写本次读数。" rows={points} value={active} onChange={setActive} columns={["计量点", "位置与表计", "上次读数", "责任岗", "状态"]} />
      <Panel title="填写本次读数" note="按表盘实际数字抄录，不做换算以外的修正。" aside={<span className="pw-count">倍率按表计台账</span>}>
        <Fields
          items={[
            { key: "meter", label: "表计编号", readOnly: true },
            { key: "at", label: "抄表时间", placeholder: "填写实际抄表时间" },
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
          note="用量为本期读数减期初读数再乘倍率；本次填写不改动历史读数。"
          rows={preview ? [
            ["表计", "按计量点台账读取"],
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
          { title: "缺读不按零", text: "未抄的时段保持缺读，不用 0 或估算值填充。", tone: "danger" },
          { title: "换表不改旧读数", text: "旧表末值与新表起值分别保留，本次只增加新表读数。", tone: "warn" },
          { title: "读数倒转要说明", text: "读数小于起值时先记录现场情况，由能源管理员确认后再计入用量。", tone: "danger" },
          { title: "抄表不发布分摊", text: "抄表只提供用量来源；分摊与成本由能源管理员、成本会计分别办理。", tone: "info" },
        ]}
      />
      <Facts rows={[["计量点状态", "真库没有计量点：表计台账只有 1 条 LEGACY 占位"], ["上次抄表", "无记录"], ["关联分摊", "没有可分摊的用量"]]} />
    </WorkSurface>
  );
}
