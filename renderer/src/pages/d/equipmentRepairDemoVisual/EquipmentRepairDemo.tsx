// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Split, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./equipmentRepairDemo.css";

const queue = [
  { id: "wx038", no: "WX-2026-038", name: "挤压机 EX-02 · 加热区温差 18℃", note: "11-14 08:10 完修", amount: "停机 17.8 h", amountNote: "已领 2 支加热管", owner: "复验员 赵岩", status: "待复验", tone: "info" },
  { id: "wx036", no: "WX-2026-036", name: "挤压机 EX-03 · 压力波动超差", note: "首轮复验不合格", amount: "退回 1 次", amountNote: "第 2 轮维修", owner: "维修员 周敏", status: "回退维修", tone: "danger" },
  { id: "wx041", no: "WX-2026-041", name: "挤压机 EX-01 · 液压压力不稳", note: "11-14 07:40 报障", amount: "停机 5.5 h", amountNote: "未领件", owner: "维修员 周敏", status: "待接责", tone: "warn" },
];

const verifyItems = [
  { key: "heatUp", label: "空载升温至 480℃ 用时", unit: "min × 10", placeholder: "例如 42", hint: "标准 ≤ 45 min（10 分钟为单位录入 4.2）" },
  { key: "deltaT", label: "三区最大温差", unit: "℃", placeholder: "例如 6", hint: "标准 ≤ 8℃" },
  { key: "leak", label: "液压与气路泄漏", type: "select", options: ["未见泄漏", "轻微渗漏", "明显泄漏"] },
  { key: "guard", label: "防护罩与门锁", type: "select", options: ["已复位并闭锁", "已复位未闭锁", "未复位"] },
  { key: "result", label: "复验结论", type: "select", options: ["合格，可进入复机确认", "不合格，退回维修", "需继续观察", "尚不能判定"] },
  { key: "remark", label: "复验说明", type: "textarea", rows: 3, placeholder: "记录实测过程、仪表编号和异常现象" },
];

// 设备编号跟着所选工单走：原来页头写死 EX-02 / WX-2026-038，
// 切到另外两张工单显示的还是这台设备（复审：三张工单两张显示错设备）。
const eqOf = item => {
  const hit = String(item?.name || "").match(/EX-(\d+)/);
  return hit ? `EQ-2026-${hit[1].padStart(3, "0")}` : "设备待核";
};
export default function EquipmentRepairDemo({ onBack }) {
  const [active, setActive] = useState("wx038");
  const [form, setForm] = useState({
    heatUp: "4.2",
    deltaT: "6",
    leak: "未见泄漏",
    guard: "已复位并闭锁",
    result: "合格，可进入复机确认",
    remark: "空载 42 min 达温，三区温差 6℃，红外测温仪 IR-2026-07 复核",
  });
  const [showPreview, setShowPreview] = useState(false);
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setShowPreview(false);
  };
  const current = queue.find((item) => item.id === active) || queue[0];
  const minutes = Number(form.heatUp) * 10;
  const numericOk = minutes > 0 && minutes <= 45 && Number(form.deltaT) > 0 && Number(form.deltaT) <= 8;
  // 明显异常不能被「合格」盖过：泄漏与防护是复机前的硬条件。原来只校验数值项，
  // 选「明显泄漏 + 未复位」照样显示复验合格（客户复审「设备复验先修项」）。
  const leakOk = form.leak === "未见泄漏";
  const guardOk = form.guard === "已复位并闭锁";
  const unmet = [
    ...(numericOk ? [] : ["实测值超出标准：升温 ≤45 min、三区温差 ≤8℃"]),
    ...(leakOk ? [] : [`泄漏：${form.leak}`]),
    ...(guardOk ? [] : [`防护罩与门锁：${form.guard}`]),
  ];
  const wantsPass = form.result === "合格，可进入复机确认";
  const pass = wantsPass && unmet.length === 0;
  const conclusion = pass
    ? "复验合格 · 待复机确认"
    : wantsPass
      ? `不能判合格 · ${unmet.length} 项未满足`
      : form.result === "不合格，退回维修"
        ? "复验不合格 · 退回维修"
        : "需继续观察 · 暂不复机";

  return (
    <WorkSurface
      eyebrow="设备工作区 / EQ-03 复验复机"
      title="设备维修与独立复验"
      lead="维修记录、独立复验与复机确认分别办理：完修只是维修工作结束，复验合格也不等于已复机。"
      meta={["责任岗：复验员 赵岩", `设备：${current.name.split(" · ")[0]}（${eqOf(current)}）`, `工单：${current.no}`]}
      back={{ href: "#maintenance-journey", label: "返回设备维修跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "维修状态", value: "已完修", note: "11-14 08:10 提交", tone: "done" },
        { label: "停机时长", value: "17.8 h", note: "影响 MO-2026-1187" },
        { label: "复验状态", value: "待复验", note: "复验人非本次维修人", tone: "info" },
        { label: "复机状态", value: "未复机", note: "需复验合格后确认", tone: "warn" },
      ]}
    >
      <Split
        main={
          <>
            <Queue title="待复验与回退工单" note="选择工单后在其下方填写复验记录。" rows={queue} value={active} onChange={setActive} columns={["工单号", "设备与现象", "停机 / 领件", "责任岗", "状态"]} footer="同一工单的维修记录与复验记录分别留存，复验不覆盖维修内容。" />
            <Panel title="独立复验" note="按实测填写；本次填写只生成待提交的复验草稿，不修改设备状态、不改变停机记录、不触发复机。" aside={<span className="pw-owner">{current.no}</span>}>
              <Facts
                rows={[
                  ["设备与位置", "挤压机 EX-02 · 二车间 3 号位"],
                  ["故障与处理", "加热区温差 18℃；更换加热管 2 支（SP-2026-0431），紧固接线端子"],
                  ["维修人 / 复验人", "维修员 陈磊 / 复验员 赵岩（非同一人）"],
                  ["备件领用", "SP-2026-0431 × 2；退库 0"],
                ]}
              />
              <Fields items={verifyItems} values={form} onChange={set} />
              <Actions>
                <button type="button" className="pw-btn" onClick={() => setShowPreview(true)}>生成复验结论预览</button>
                <button type="button" className="pw-btn is-ghost" onClick={() => setForm({ heatUp: "", deltaT: "", leak: "未见泄漏", guard: "未复位", result: "尚不能判定", remark: "" })}>清空为待测状态</button>
              </Actions>
              <PreviewBlock
                title="复验结论预览"
                tone={showPreview ? (pass ? "done" : "warn") : undefined}
                empty="填写实测值后生成预览；未填写的项目不会按合格处理。"
                note="预览仅在本页显示，提交后仍需复机确认与现场首件核对。"
                rows={showPreview ? [
                  ["工单", `${current.no} · ${current.name.split(" · ")[0]}`],
                  ["升温用时 / 温差", `${form.heatUp || "未填"} × 10 min / ${form.deltaT || "未填"} ℃`],
                  ["泄漏 / 防护", `${form.leak} / ${form.guard}`],
            ["未满足项", unmet.length ? unmet.join("；") : "无"],
                  ["复验结论", conclusion],
                  ["复机条件", pass ? "已满足复验项，仍需设备主管确认复机时间" : "未满足，不得安排生产"],
                ] : []}
              />
            </Panel>
          </>
        }
        side={
          <>
            <Panel title="复机条件" note="三项同时满足才可安排生产。">
              <Facts
                rows={[
                  ["独立复验", pass ? "合格（本次填写）" : "未合格"],
                  ["设备资格", "有效至 2027-03-31（EQ-2026-002）"],
                  ["现场首件", "未开始，复机后 2 h 内确认"],
                  ["当前占用", "已释放，生产计划未回填"],
                ]}
              />
            </Panel>
            <Notices
              title="例外与结果"
              items={[
                { title: "完修 ≠ 复机", text: "WX-2026-038 已完修，复机时间仍为空；完修记录不能作为排产依据。", tone: "warn" },
                { title: "复验不合格回退", text: "WX-2026-036 首轮空载压力波动 0.9 MPa（标准 ≤0.5），退回维修，首轮复验记录保留。", tone: "danger" },
                { title: "备件未到不记完修", text: "EX-05 保养缺 42CrMo 密封组件，工单保持维修中，不记完成、不改保养计划日期。", tone: "danger" },
                { title: "复机后观察期", text: "复机后连续 3 炉留样观察；观察期内出现同类异常，直接回到复验环节。", tone: "info" },
              ]}
            />
          </>
        }
      />
    </WorkSurface>
  );
}
