// @ts-nocheck — 视觉稿移植（九十六节）
import React, { useState } from "react";
import { WorkSurface, Split, Panel, Fields, PreviewBlock, Notices, Facts, Actions, Queue } from "../maintenanceJourney/equipmentSurface";
import "../orderJourneyVisual/orderJourney.css";

// 2026-12-10（Q68）：原来写死总表 12,000 kWh、参考单价 0.68 元/kWh、三行分摊（FT-2026-011/012/013、
// 62.5%/29.2%/8.3%、能源管理员何静 / 主管罗成）与两条待办（SD-2026-0114、上期 60/38/2%）。
// 库里 energy_allocation_run 0 行、energy_allocation_line 0 行，表计也只有 1 条 LEGACY 占位 ——
// 没有任何真实总表读数、分表读数与已发布分摊，所以本页只留「怎么摊」的规则与空态。
const total = null;
const unit = null;
const bases = {
  "按分表读数": [],
  "按设备运行小时": [],
};

const money = (value) => value.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const extraTodos = [];


export default function EnergyAllocationPreview({ onOpen, onBack }) {
  const [basis, setBasis] = useState("按分表读数");
  const [preview, setPreview] = useState(true);
  const [picked, setPicked] = useState("");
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
      meta={["分摊运行记录：0 次（energy_allocation_run）", "分摊行：0 条（energy_allocation_line）", "表计台账：1 条 LEGACY 占位"]}
      back={{ href: "#energy-journey", label: "返回能源跟进" }}
      actions={
        <>
          <button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回能源跟进</button>
          <a className="pw-back" href="#energy-allocation" onClick={() => onOpen && onOpen("energy-allocation")}>进入分摊工作区</a>
        </>
      }
      summary={[
        { label: "总表用量", value: "无记录", note: "没有真实总表读数" },
        { label: "参考单价", value: "无记录", note: "结算单价需成本岗给" },
        { label: "分摊对象", value: "0 项", note: "没有在用计量点" },
        { label: "发布状态", value: "无可发布", note: "一次分摊都没跑过", tone: "warn" },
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
                {list.length===0 && (
                  <div className="pw-tr"><span className="pw-name" style={{gridColumn:"1 / -1"}}><strong>没有分摊明细可列</strong><small>energy_allocation_run 与 energy_allocation_line 都是 0 行：既没有总表用量，也没有分表读数或运行小时，算不出比例、用量与金额。</small></span></div>
                )}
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
                  ["明细", "空：没有总表与分表读数，两种口径都算不出比例"],
                  ["发布条件", "先有分摊运行记录，再谈批准与发布"],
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
                  ["期间", "未指定（没有分摊运行）"],
                  ["计量点", "0 个在用表（台账仅 LEGACY 占位）"],
                  ["缺口", "缺真实总表与分表读数"],
                  ["成本期间", "无分摊可进成本"],
                  ["上期已发布", "无历史分摊版本"],
                ]}
              />
            </Panel>
            <Notices
              items={[
                { title: "比例 ≠ 金额", text: "金额按结算单价由成本岗计算，本页没有单价可引用。", tone: "warn" },
                { title: "缺读不参与比例", text: "有缺读的计量段不参与本期比例调整，分摊时该段标注缺读，不按 0 补。", tone: "danger" },
                { title: "差额先查后摊", text: "总表与分表之差未查明前，公共与损耗保持单列，不摊进车间。", tone: "danger" },
                { title: "已发布口径不改写", text: "已发布的分摊保留原版本；本期调整产生新版本，不覆盖历史。", tone: "info" },
              ]}
            />
          </>
        }
      />
    </WorkSurface>
  );
}
