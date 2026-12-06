// @ts-nocheck — 视觉稿移植（九十六节）
import React, { useState } from "react";
import { WorkSurface, Split, Panel, Fields, PreviewBlock, Notices, Facts, Actions, Queue } from "../maintenanceJourney/equipmentSurface";
import "../orderJourneyVisual/orderJourney.css";

const total = 12000;
const unit = 0.68;
const bases = {
  "按分表读数": [
    { name: "挤压车间", no: "FT-2026-011", rate: 62.5, note: "分表 7,500 kWh", owner: "能源管理员 何静" },
    { name: "时效车间", no: "FT-2026-012", rate: 29.2, note: "分表 3,500 kWh", owner: "能源管理员 何静" },
    { name: "公共与损耗", no: "FT-2026-013", rate: 8.3, note: "差额 1,000 kWh", owner: "能源主管 罗成" },
  ],
  "按设备运行小时": [
    { name: "挤压车间", no: "FT-2026-011", rate: 58.4, note: "运行 1,120 h", owner: "能源管理员 何静" },
    { name: "时效车间", no: "FT-2026-012", rate: 32.1, note: "运行 616 h", owner: "能源管理员 何静" },
    { name: "公共与损耗", no: "FT-2026-013", rate: 9.5, note: "空压站 24 h 运行", owner: "能源主管 罗成" },
  ],
};

const money = (value) => value.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const extraTodos = [
  { id: "SD-2026-0114", no: "SD-2026-0114", name: "二车间换表缺读待补", note: "DB-2026-02B 换表缺读 1 次", amount: "缺读 1 次", amountNote: "本期不参与比例调整", owner: "计量岗 赵工", status: "待补读", tone: "danger" },
  { id: "FT-2026-010", no: "FT-2026-010", name: "上期已发布口径留档核对", note: "10 月：挤压 60% / 时效 38% / 公共 2%", amount: "留档 1 版", amountNote: "本期生成新版本，不覆盖历史", owner: "能源主管 罗成", status: "待留档", tone: "info" },
];

export default function EnergyAllocationPreview({ onOpen, onBack }) {
  const [basis, setBasis] = useState("按分表读数");
  const [preview, setPreview] = useState(true);
  const [picked, setPicked] = useState("FT-2026-011");
  const list = bases[basis];
  const todoRows = [
    ...list.map((item) => ({
      id: item.no,
      no: item.no,
      name: `${item.name} · ${basis}`,
      note: item.note,
      amount: `${item.rate}% · ${Math.round(total * item.rate) / 100} kWh`,
      amountNote: item.name === "公共与损耗" ? "差额单列，不摊入车间" : `暂估 ${money((Math.round(total * item.rate) / 100) * unit)} 元`,
      owner: item.owner,
      status: "待主管复核",
      tone: "info",
    })),
    ...extraTodos,
  ];
  const pickTodo = (id) => {
    setPicked(id);
    const hit = Object.keys(bases).find((key) => bases[key].some((row) => row.no === id));
    if (hit) { setBasis(hit); setPreview(false); }
  };

  return (
    <WorkSurface
      eyebrow="能源工作台 / 用量分摊"
      title="能源分摊结果预览"
      lead="同一期间、同一总表用量下，切换口径查看比例、用量与金额的前后差异。预览不发布分摊，也不生成成本凭证。"
      meta={["期间：2026-11-01 至 2026-11-14", "总表：DB-2026-01A · 12,000 kWh", "状态：未发布"]}
      back={{ href: "#energy-journey", label: "返回能源跟进" }}
      actions={
        <>
          <button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回能源跟进</button>
          <a className="pw-back" href="#energy-allocation" onClick={() => onOpen && onOpen("energy-allocation")}>进入分摊工作区</a>
        </>
      }
      summary={[
        { label: "总表用量", value: "12,000 kWh", note: "已核对" },
        { label: "参考单价", value: "0.68 元/kWh", note: "结算单价待成本岗确认" },
        { label: "分摊对象", value: "3 项", note: "2 车间 + 公共与损耗" },
        { label: "发布状态", value: "未发布", note: "待能源主管批准", tone: "warn" },
      ]}
    >
      <Split
        main={
          <>
            <Queue
              title="当前待办能源分摊"
              note="本页填写与切换只改本预览，不改设备状态、不改读数、不发布文件、不下发指标。"
              count="5 项"
              rows={todoRows}
              value={picked}
              onChange={pickTodo}
            />
            <Panel title="选择计算方式" note="口径变更只影响本页对比，不修改已发布分摊。" aside={<span className="pw-count">{basis}</span>}>
              <div className="pw-actions" role="tablist" aria-label="分摊口径">
                {Object.keys(bases).map((item) => (
                  <button key={item} type="button" role="tab" aria-selected={basis === item} className={`pw-btn${basis === item ? "" : " is-ghost"}`} onClick={() => { setBasis(item); setPreview(false); }}>
                    {item}
                  </button>
                ))}
              </div>
              <Fields
                items={[
                  { key: "unit", label: "参考单价", unit: "元/kWh", readOnly: true },
                  { key: "diff", label: "总表差额", type: "select", options: ["单列公共与损耗", "按车间比例摊入"], readOnly: true },
                ]}
                values={{ unit: String(unit), diff: "单列公共与损耗" }}
                onChange={() => {}}
              />
              <Actions>
                <button type="button" className="pw-btn" onClick={() => setPreview(true)}>生成对比预览</button>
              </Actions>
            </Panel>
            <Panel title="分摊明细" note="比例、用量、金额分列，避免用比例直接顶替金额。">
              <div className="pw-table">
                <div className="pw-tr pw-th" aria-hidden="true"><span>分摊单</span><span>对象与依据</span><span>比例 / 用量</span><span>金额</span><span>责任岗</span></div>
                {list.map((item) => {
                  const energy = Math.round(total * item.rate) / 100;
                  return (
                    <div className="pw-tr" key={item.no}>
                      <span className="pw-no">{item.no}</span>
                      <span className="pw-name"><strong>{item.name}</strong><small>{item.note}</small></span>
                      <span className="pw-amount">{item.rate}%<small>{energy.toLocaleString("zh-CN")} kWh</small></span>
                      <span className="pw-amount">{item.name === "公共与损耗" ? "不摊入" : `${money(energy * unit)} 元`}</span>
                      <span className="pw-owner">{item.owner}</span>
                    </div>
                  );
                })}
              </div>
              <PreviewBlock
                title={preview ? `对比结论 · ${basis}` : "对比结论"}
                empty="切换口径后生成对比预览。"
                note="对比结果仅用于核对；正式分摊需能源主管批准后发布。"
                rows={preview ? [
                  ["口径", basis],
                  ["挤压车间", `${list[0].rate}% · ${Math.round(total * list[0].rate) / 100} kWh · ${money((total * list[0].rate * unit) / 100)} 元`],
                  ["时效车间", `${list[1].rate}% · ${Math.round(total * list[1].rate) / 100} kWh · ${money((total * list[1].rate * unit) / 100)} 元`],
                  ["公共与损耗", `${list[2].rate}% · ${Math.round(total * list[2].rate) / 100} kWh · 单列不摊`],
                  ["与" + (basis === "按分表读数" ? "运行小时" : "分表读数") + "口径差异", basis === "按分表读数" ? "挤压 +4.1 个百分点、时效 −2.9 个百分点" : "挤压 −4.1 个百分点、时效 +2.9 个百分点"],
                  ["发布条件", "能源主管批准 + 差额查明（空压站 +12.0%）"],
                ] : []}
              />
            </Panel>
          </>
        }
        side={
          <>
            <Panel title="本次预览范围" note="只含一厂总表，不含二厂。">
              <Facts
                rows={[
                  ["期间", "2026-11-01 至 2026-11-14"],
                  ["计量点", "DB-2026-01A（倍率 80）"],
                  ["缺口", "二车间 DB-2026-02B 换表缺读 1 次"],
                  ["成本期间", "2026-11 未结账"],
                  ["上期已发布", "10 月：挤压 60% / 时效 38% / 公共 2%"],
                ]}
              />
            </Panel>
            <Notices
              items={[
                { title: "比例 ≠ 金额", text: "金额按结算单价由成本岗计算，本页 0.68 元/kWh 仅用于对比。", tone: "warn" },
                { title: "缺读不参与比例", text: "DB-2026-02B 换表缺读，二车间用量不参与本期比例调整。", tone: "danger" },
                { title: "差额先查后摊", text: "空压站用电较上期 +12.0%，查明前公共与损耗保持单列。", tone: "danger" },
                { title: "已发布口径不改写", text: "10 月已发布分摊保留原版本；本期调整产生新版本，不覆盖历史。", tone: "info" },
              ]}
            />
          </>
        }
      />
    </WorkSurface>
  );
}
