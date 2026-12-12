// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Split, Queue, Panel, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./energyReviewWalkthrough.css";

const stages = [];

const focus = {
  replace: ["旧表读数原样保留", "新表起值与检定证书对应", "换表日用量只计一次"],
  reading: ["缺读段标注缺读，不填 0", "读数小于起值时先查表计", "抄表时间跨期需说明"],
  sharing: ["比例来自分表读数", "公共与损耗单列", "金额由成本岗按真实单价确认"],
  cost: ["成本单只接已确认用量", "结算单价与参考单价分开", "经营指标回填不覆盖计量原文"],
};

export default function EnergyReviewWalkthrough({ onOpen, onBack }) {
  const [active, setActive] = useState("reading");
  const current = stages.find((item) => item.id === active) || stages[0] || null;

    if (!current) {
    return (
      <WorkSurface
        eyebrow="业务路线 / 能源与成本"
        title="从抄表到成本交接"
        lead="沿一张真实单据链看待核点：换表分段、缺读处理、分摊口径与成本接入各自确认，核对时可逐项指出尚未确定的部分。"
        meta={["核对范围：一厂电、天然气", "参与岗位：能源、现场、成本", "期间以真实计量周期为准"]}
        back={{ href: "#energy-journey", label: "返回能源跟进" }}
        summary={[
          { label: "待核环节", value: "0 项", note: "真库 energy_reading / energy_allocation 0 行，本页不预置演练环节", tone: "warn" },
        ]}
      >
        <Notices
          items={[
            { id: "empty", tone: "info", title: "真库无能源计量与分摊记录", body: "energy_meter 仅 1 行 LEGACY 锚点；读数、用量、分摊与成本交接在真库均为 0 行。有真实来源后按原环节办理。" },
          ]}
        />
      </WorkSurface>
    );
  }
return (
    <WorkSurface
      eyebrow="业务路线 / 能源与成本"
      title="从抄表到成本交接"
      lead="沿一张真实单据链看待核点：换表分段、缺读处理、分摊口径与成本接入各自确认，核对时可逐项指出尚未确定的部分。"
      meta={["核对范围：一厂电、天然气", "参与岗位：能源、现场、成本", "期间：2026-11"]}
      back={{ href: "#energy-journey", label: "返回能源跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "待核环节", value: "0 项", note: "真库 energy_reading / energy_allocation 0 行", tone: "warn" },
      ]}
    >
      <Split
        main={
          <>
            <Queue title="当前待办与核对环节" note="每环节列出当前数据与尚未确认的事项；编号可在原单据中逐条回查。" rows={stages} value={active} onChange={setActive} columns={["单号", "环节与当前数据", "数量 / 用量", "责任岗", "状态"]} footer="核对环节之间的数据不自动关联，进入对应页面需重新选择计量点或期间。" />
            <Panel title={current.name} note="本环节在核对时需要确认的要点。" aside={<a className="pw-back" href={current.href} onClick={() => onOpen && onOpen(current.href.slice(1))}>{current.action}</a>}>
              <Facts rows={[["当前数据", current.note], ["数量 / 用量", `${current.amount}（${current.amountNote}）`], ["责任岗", current.owner], ["状态", current.status]]} />
              <ul className="pw-notices">
                {focus[active].map((item) => <li key={item} className="pw-notice is-info"><strong>{item}</strong><p>核对时请确认该项在页面上可核对、可追溯，且不被下一步结果替代。</p></li>)}
              </ul>
            </Panel>
          </>
        }
        side={
          <>
            <Panel title="核对未确定事项" note="如实保留待定状态。">
              <Facts
                rows={[
                  ["新表 11-25 读数", "缺读，待现场补抄"],
                  ["空压站用电 +12.0%", "原因待查，未并入分摊"],
                  ["11 月结算单价", "待财务确认"],
                  ["二车间换表后分摊", "缺读期间不参与比例"],
                ]}
              />
            </Panel>
            <Notices
              items={[
                { title: "记录可追溯", text: "每条读数保留抄表人、时间与来源表计，核对可逐条打开原值。", tone: "info" },
                { title: "缺读不当零", text: "缺读段在页面上明确标注，不显示 0 kWh，也不显示估算值。", tone: "danger" },
                { title: "比例与成本分离", text: "比例与用量确认后，金额仍需成本会计按结算单价计算。", tone: "warn" },
              ]}
            />
            <Actions>
              <a className="pw-btn" href="#energy-journey" onClick={() => onOpen && onOpen("energy-journey")}>回到能源跟进</a>
            </Actions>
          </>
        }
      />
    </WorkSurface>
  );
}
