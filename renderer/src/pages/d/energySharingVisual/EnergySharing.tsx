// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./energySharing.css";

// 2026-12-10（Q68）：原来写死总表 12,000 kWh、单价 0.68、三行分摊（FT-2026-011/012/013、
// 7,500 / 3,500 / 1,000 kWh、62.5% / 29.2% / 8.3%、何静 / 罗成）。
// 库里 energy-sharing/shares 实测 total 0、energy_allocation_run 0 —— 没有任何可用分摊与分享记录，
// 所以只保留试算器（比例与单价由办理人自己填），不预置任何用量与分摊行。
const total = null;
const price = null;
const rows = [];
const format = (value) => value.toLocaleString("zh-CN", { maximumFractionDigits: 2 });

export default function EnergySharing({ onBack }) {
  const [active, setActive] = useState("press");
  const [form, setForm] = useState({ press: "", aging: "", basis: "按分表读数比例", unit: "", diff: "单列公共与损耗，不再按比例摊" });
  const [preview, setPreview] = useState(false);
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setPreview(false);
  };
  const pressRate = Number(form.press);
  const agingRate = Number(form.aging);
  const commonRate = Math.round((100 - pressRate - agingRate) * 100) / 100;
  const valid = Number.isFinite(pressRate) && Number.isFinite(agingRate) && pressRate > 0 && agingRate > 0 && commonRate >= 0;
  const energyOf = (rate) => Math.round(total * rate) / 100;

  return (
    <WorkSurface
      eyebrow="能源工作 / ENE-02 分摊"
      title="能源分摊比例与成本"
      lead="分摊先确定比例与依据，再由成本岗按单价计算金额。比例、用量与金额三列分开确认，本页试算不发布分摊、不生成成本凭证。"
      meta={["分摊分享记录：0 条（energy-sharing/shares 实测）", "分摊运行：0 次（energy_allocation_run）", "表计台账：1 条 LEGACY 占位"]}
      back={{ href: "#energy-journey", label: "返回能源跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "待分摊用量", value: "无记录", note: "没有真实总表读数" },
        { label: "口径", value: "未定", note: "没有分表读数可依据" },
        { label: "总表与分表差", value: "无法计算", note: "两侧都没有数据" },
        { label: "状态", value: "无可分摊", note: "一次分摊都没跑过", tone: "warn" },
      ]}
      >
      <Queue title="分摊对象" note="点选车间查看比例依据。" rows={rows.length?rows:[{id:"none",no:"—",name:"没有分摊对象",note:"库里没有真实计量点与分摊单",amount:"—",amountNote:"—",owner:"能源岗",status:"无记录",tone:"warn"}]} value={active} onChange={setActive} columns={["分摊单", "车间与依据", "比例", "责任岗", "状态"]} footer="比例来自分表读数；公共与损耗单列，不按车间比例二次摊入。" />
      <Panel title="试算比例与金额" note="比例改动只影响本页试算；单价由成本岗确认，不在本页定价。" aside={<span className="pw-count">未发布</span>}>
        <Fields
          items={[
            { key: "press", label: "挤压车间比例", unit: "%", type: "number" },
            { key: "aging", label: "时效车间比例", unit: "%", type: "number" },
            { key: "unit", label: "参考单价", unit: "元/kWh", type: "number", hint: "仅用于金额试算，实际单价由成本岗按合同价确认" },
            { key: "basis", label: "比例依据", type: "select", options: ["按分表读数比例", "按设备运行小时", "按产量", "按约定固定比例"] },
            { key: "diff", label: "总表差额处理", type: "select", options: ["单列公共与损耗，不再按比例摊", "按车间比例摊入", "暂不摊，待查明"] },
          ]}
          values={form}
          onChange={set}
        />
        <Actions>
          <button type="button" className="pw-btn" onClick={() => setPreview(true)}>试算分摊结果</button>
          <a className="pw-btn is-ghost" href="#energy-allocation">进入分摊工作区</a>
        </Actions>
        <PreviewBlock
          title="分摊试算"
          tone={preview ? (valid ? "info" : "warn") : undefined}
          empty="填写比例后试算；比例合计不足 100% 的部分归入公共与损耗。"
          note="试算只在本页显示，不写回分摊单，不影响成本金额与月结。"
          rows={preview ? [
            ["挤压车间", `${form.press || 0}% · ${format(energyOf(pressRate))} kWh · ${format(Math.round(energyOf(pressRate) * Number(form.unit || 0) * 100) / 100)} 元`],
            ["时效车间", `${form.aging || 0}% · ${format(energyOf(agingRate))} kWh · ${format(Math.round(energyOf(agingRate) * Number(form.unit || 0) * 100) / 100)} 元`],
            ["公共与损耗", `${format(commonRate)}% · ${format(energyOf(commonRate))} kWh · 不摊入车间`],
            ["比例合计 / 用量合计", `${format(pressRate + agingRate + commonRate)}% / ${format(total)} kWh`],
            ["差额处理", form.diff],
            ["金额口径", `参考单价 ${form.unit || "未填"} 元/kWh；正式金额由成本岗按结算单价重算`],
          ] : []}
        />
      </Panel>
      <Notices
        title="例外与结果"
        items={[
          { title: "比例 ≠ 成本", text: "比例与用量确认后，金额仍需成本岗按结算单价计算；本页金额只是试算。", tone: "warn" },
          { title: "总表差额要单列", text: "总表比分表多 1,000 kWh（照明、空压站与线损），单列公共与损耗，不二次摊入车间。", tone: "danger" },
          { title: "缺读车间不参与比例", text: "任一分表缺读时，该车间比例标注缺读，不用估算用量补位。", tone: "danger" },
          { title: "发布需批准", text: "分摊发布由能源主管批准；批准后修改需留版本，不覆盖已发布口径。", tone: "info" },
        ]}
      />
      <Facts rows={[["分摊单", "无（库里没有分摊记录）"], ["上期口径", "无历史分摊版本"], ["成本期间", "无分摊可进成本"], ["关联计量点", "0 个在用表"]]} />
    </WorkSurface>
  );
}
