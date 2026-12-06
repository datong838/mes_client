// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./mobileRepairDraftDemo.css";

const mine = [
  { id: "wx041", no: "WX-2026-041", name: "挤压机 EX-01 · 液压压力不稳", note: "07:40 报障，08:05 已接责", amount: "停机 2.4 h", amountNote: "到场 08:20", owner: "维修员 周敏", status: "维修中", tone: "info" },
  { id: "wx033", no: "WX-2026-033", name: "挤压机 EX-05 · 500h 保养", note: "缺 42CrMo 密封组件", amount: "缺件 1 项", amountNote: "未领到", owner: "维修员 周敏", status: "待领件", tone: "warn" },
];

export default function MobileRepairDraftDemo({ onBack }) {
  const [form, setForm] = useState({ part: "液压管路接头与密封件", measure: "更换 O 型圈 4 件，复紧接头至 28 N·m", spare: "O 型圈 φ32 × 4（SP-2026-0431）", hours: "1.6", end: "10:35" });
  const [preview, setPreview] = useState(false);
  const [active, setActive] = useState("wx041");
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setPreview(false);
  };
  const ready = form.part.trim() && form.measure.trim() && Number(form.hours) > 0;

  return (
    <WorkSurface
      narrow
      eyebrow="设备工作 / 移动维修"
      title="填写维修记录"
      lead="在设备旁记录维修部位、处理措施与更换件。本次填写只形成记录草稿，不改设备状态、不结束工单，完修后仍需独立复验。"
      meta={["维修员 周敏", "一厂挤压车间 · 3 号位", "11-14 10:40"]}
      back={{ href: "#maintenance-journey", label: "返回维修跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "本人工单", value: "2 单", note: "1 单维修中" },
        { label: "本次停机", value: "2.4 h", note: "08:20 到场" },
        { label: "领用备件", value: "4 件", note: "O 型圈 φ32" },
        { label: "复验", value: "待安排", note: "非本人复验", tone: "warn" },
      ]}
      >
      <Queue title="我的工单" note="点选要记录的工单。" rows={mine} value={active} onChange={setActive} columns={["工单号", "设备与现象", "停机", "责任岗", "状态"]} />
      <Panel title="WX-2026-041 · 挤压机 EX-01" note="字段按现场实际填写，未填写的项目不会按默认值提交。" aside={<span className="pw-count">记录草稿</span>}>
        <Fields
          items={[
            { key: "part", label: "维修部位", wide: true, placeholder: "例如 液压管路接头" },
            { key: "measure", label: "处理措施", type: "textarea", rows: 3, wide: true, placeholder: "写明拆检、更换、复紧等实际动作" },
            { key: "spare", label: "更换件与数量", wide: true, placeholder: "例如 O 型圈 φ32 × 4（SP-2026-0431）" },
            { key: "hours", label: "本次工时", unit: "h", type: "number" },
            { key: "end", label: "维修结束时间", type: "time" },
          ]}
          values={form}
          onChange={set}
        />
        <Actions>
          <button type="button" className="pw-btn" onClick={() => setPreview(true)}>预览维修记录</button>
          <a className="pw-btn is-ghost" href="#equipment-repair-demo">查看复验要求</a>
        </Actions>
        <PreviewBlock
          title="维修记录预览"
          tone={preview ? "info" : undefined}
          empty="填写维修部位、处理措施和工时后生成预览。"
          note="预览仅在本机显示；提交后工单状态变为待复验，设备仍不可排产。"
          rows={preview && ready ? [
            ["工单 / 设备", "WX-2026-041 · 挤压机 EX-01"],
            ["维修部位", form.part],
            ["处理措施", form.measure],
            ["更换件", form.spare || "无"],
            ["工时 / 结束时间", `${form.hours} h / ${form.end || "未填"}`],
            ["提交后状态", "待复验（设备不可排产）"],
          ] : []}
        />
      </Panel>
      <Notices
        title="例外与结果"
        items={[
          { title: "完修 ≠ 复机", text: "提交记录后只代表维修工作结束；复验由其他岗位完成，复机另行确认。", tone: "warn" },
          { title: "备件未到不记完修", text: "WX-2026-033 缺 42CrMo 密封组件，记录保持待领件，工时不计入本次维修。", tone: "danger" },
          { title: "记录不代替现场措施", text: "断电挂牌、防护复位等现场动作需实际完成，页面只记录结果。", tone: "info" },
          { title: "离线补录要写实际时间", text: "断网补录时按实际维修时间填写，不按补录时间顺延停机时长。", tone: "info" },
        ]}
      />
      <Facts rows={[["工单当前状态", "维修中 · 待提交记录"], ["设备可用性", "不可排产（复验未做）"], ["生产单影响", "MO-2026-1187 挂起 2.4 h"]]} />
    </WorkSurface>
  );
}
