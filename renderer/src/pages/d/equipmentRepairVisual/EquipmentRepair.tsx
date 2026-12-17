// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useEffect, useState } from "react";
import { WorkSurface, Split, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./equipmentRepair.css";

// 2026-12-11 Q93：原来这里是 3 条编造工单（编号、挤压机编号、停机时长、
// 复验员与维修员姓名、已领加热管数量）。真库 maintenance_order 仅 迁移占位，
// 没有真实工单 —— 列表改为读 page/equipment-maintenance-reality，空则空态。
const REALITY_API = "/api/tnet/page/equipment-maintenance-reality";
const EMPTY_JOB = { id: "", no: "未取得", name: "现有数据没有待复验工单 · 未取得", note: "现有数据 无记录", amount: "未取得", amountNote: "未取得", owner: "未指定责任岗", status: "未取得", tone: "info" };

const verifyItems = [
  { key: "heatUp", label: "空载升温至 480℃ 用时", unit: "min × 10", placeholder: "按实测填写", hint: "现有数据没有该项检验标准，本页不判定合格" },
  { key: "deltaT", label: "三区最大温差", unit: "℃", placeholder: "按实测填写", hint: "现有数据没有该项检验标准，本页不判定合格" },
  { key: "leak", label: "液压与气路泄漏", type: "select", options: ["未见泄漏", "轻微渗漏", "明显泄漏"] },
  { key: "guard", label: "防护罩与门锁", type: "select", options: ["已复位并闭锁", "已复位未闭锁", "未复位"] },
  { key: "result", label: "复验结论", type: "select", options: ["合格，可进入复机确认", "不合格，退回维修", "需继续观察", "尚不能判定"] },
  { key: "remark", label: "复验说明", type: "textarea", rows: 3, placeholder: "记录实测过程、仪表编号和异常现象" },
];

export default function EquipmentRepair({ onBack }) {
  const [real, setReal] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch(REALITY_API, {headers: {Accept: "application/json"}})
      .then(r => r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)))
      .then(d => { if (alive) setReal(d); })
      .catch(e => { if (alive) setReal({error: String((e && e.message) || e)}); });
    return () => { alive = false; };
  }, []);
  const orders = Array.isArray(real?.orders) ? real.orders : [];
  const equipments = Array.isArray(real?.equipments) ? real.equipments : [];
  const queue = orders.map(o => ({
    id: o.orderNo, no: o.orderNo,
    name: `${o.equipmentCode || "未取得"} · ${o.failureCode || "现象未取得"}`,
    note: o.reportedAt ? `报障 ${o.reportedAt.slice(0, 16).replace("T", " ")}` : "报障时刻未取得",
    amount: "未取得", amountNote: "停机时长与领件未取得",
    owner: "未指定责任岗", status: o.status || "未取得", tone: "info",
  }));
  const hasOrder = queue.length > 0;
  const [active, setActive] = useState("");
  const [form, setForm] = useState({ heatUp: "", deltaT: "", leak: "未见泄漏", guard: "未复位", result: "尚不能判定", remark: "" });
  const [showPreview, setShowPreview] = useState(false);
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setShowPreview(false);
  };
  const current = queue.find((item) => item.id === active) || queue[0] || EMPTY_JOB;
  const minutes = Number(form.heatUp) * 10;
  // 2026-12-11 Q93：真库没有任何检验标准来源（无 quality_plan_item / inspection 标准表），
  // 因此本页不替业务判定「数值合格」，只如实记录实测值。
  const standardKnown = false;
  const numericOk = standardKnown && minutes > 0 && minutes <= 45 && Number(form.deltaT) > 0 && Number(form.deltaT) <= 8;
  // 明显异常不能被「合格」盖过：泄漏与防护是复机前的硬条件。原来只校验数值项，
  // 选「明显泄漏 + 未复位」照样显示复验合格（客户复审「设备复验先修项」）。
  const leakOk = form.leak === "未见泄漏";
  const guardOk = form.guard === "已复位并闭锁";
  const unmet = [
    ...(standardKnown ? (numericOk ? [] : ["实测值超出标准"]) : ["检验标准未取得：现有数据没有该项标准，不能判合格"]),
    ...(leakOk ? [] : [`泄漏：${form.leak}`]),
    ...(guardOk ? [] : [`防护罩与门锁：${form.guard}`]),
  ];
  const wantsPass = form.result === "合格，可进入复机确认";
  const pass = wantsPass && unmet.length === 0;
  const conclusion = !hasOrder
    ? "无法判定 · 现有数据没有待复验工单"
    : pass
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
      meta={["责任岗：未指定（现有数据没有复验责任指派）", `设备：${equipments[0]?.code || "未取得"}（现有设备台账）`, `工单：${hasOrder ? current.no : "未取得"}`]}
      back={{ href: "#maintenance-journey", label: "返回设备维修跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "维修状态", value: hasOrder ? "按原工单核对" : "未取得", note: hasOrder ? "完工时刻按原记录" : "现有数据 无记录维修工单", tone: "done" },
        { label: "停机时长", value: "未取得", note: "现有数据没有停机记录（equipment_downtime 0）" },
        { label: "复验状态", value: "未取得", note: "现有数据没有复验记录", tone: "info" },
        { label: "复机状态", value: "未取得", note: "需复验合格后确认", tone: "warn" },
      ]}
    >
      <Split
        main={
          <>
            <Queue title="待复验与回退工单" note="选择工单后在其下方填写复验记录。" rows={queue} value={active} onChange={setActive} columns={["工单号", "设备与现象", "停机 / 领件", "责任岗", "状态"]} footer="同一工单的维修记录与复验记录分别留存，复验不覆盖维修内容。" />
            <Panel title="独立复验" note="按实测填写；本次填写只生成待提交的复验草稿，不修改设备状态、不改变停机记录、不触发复机。" aside={<span className="pw-owner">{current.no}</span>}>
              <Facts
                rows={[
                  ["设备与位置", hasOrder ? `${current.name.split(" · ")[0]}（位置未取得）` : "未取得"],
                  ["故障与处理", hasOrder ? current.name.split(" · ")[1] || "未取得" : "未取得"],
                  ["维修人 / 复验人", "未取得（现有数据没有维修与复验指派）"],
                  ["备件领用", "未取得（现有数据没有备件使用记录）"],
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
                  ["独立复验", !hasOrder ? "无法判定（无工单）" : pass ? "合格（本次填写）" : "未合格"],
                  ["设备资格", "未取得（equipment_qualification_control 无记录）"],
                  ["现场首件", "未取得（无复机记录）"],
                  ["当前占用", "未取得（resource_actual_state 无记录）"],
                ]}
              />
            </Panel>
            <Notices
              title="例外与结果"
              items={[
                { title: "完修 ≠ 复机", text: "完修后复机时间仍为空时，完修记录不能作为排产依据。", tone: "warn" },
                { title: "复验不合格回退", text: "首轮实测超标准即退回维修，首轮复验记录保留、不覆盖。", tone: "danger" },
                { title: "备件未到不记完修", text: "备件缺件时工单保持维修中，不记完成、不改保养计划日期。", tone: "danger" },
                { title: "复机后观察期", text: "复机后连续 3 炉留样观察；观察期内出现同类异常，直接回到复验环节。", tone: "info" },
              ]}
            />
          </>
        }
      />
    </WorkSurface>
  );
}
