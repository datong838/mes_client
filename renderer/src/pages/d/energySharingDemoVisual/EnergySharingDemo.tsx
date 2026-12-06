// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from "react";
import { WorkSurface, Queue, Panel, Fields, PreviewBlock, Notices, Facts, Actions } from "../maintenanceJourneyVisual/equipmentSurface";
import "./energySharingDemo.css";

const total = 12000;
const price = 0.68;
const rows = [
  { id: "press", no: "FT-2026-011", name: "挤压车间 · 分表 7,500 kWh", note: "按分表读数 62.5%", amount: "62.5%", amountNote: "7,500 kWh", owner: "能源管理员 何静", status: "比例待确认", tone: "warn" },
  { id: "aging", no: "FT-2026-012", name: "时效车间 · 分表 3,500 kWh", note: "按分表读数 29.2%", amount: "29.2%", amountNote: "3,500 kWh", owner: "能源管理员 何静", status: "比例待确认", tone: "warn" },
  { id: "common", no: "FT-2026-013", name: "公共与损耗 · 总表差额", note: "照明、空压站与线损", amount: "8.3%", amountNote: "1,000 kWh", owner: "能源主管 罗成", status: "待批准", tone: "info" },
];

const format = (value) => value.toLocaleString("zh-CN", { maximumFractionDigits: 2 });

export default function EnergySharingDemo({ onBack }) {
  const [active, setActive] = useState("press");
  const [form, setForm] = useState({ press: "62.5", aging: "29.2", basis: "按分表读数比例", unit: "0.68", diff: "单列公共与损耗，不再按比例摊" });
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
      meta={["期间：2026-11-01 至 2026-11-14", "范围：一厂总表 DB-2026-01A", "总表用量：12,000 kWh"]}
      back={{ href: "#energy-journey", label: "返回能源跟进" }}
      actions={<button type="button" className="pw-back" onClick={() => onBack && onBack()}>返回上一页</button>}
      summary={[
        { label: "待分摊用量", value: "12,000 kWh", note: "总表已核对" },
        { label: "口径", value: "分表读数", note: "挤压 7,500 / 时效 3,500", tone: "info" },
        { label: "总表与分表差", value: "1,000 kWh", note: "8.3% · 公共与损耗", tone: "warn" },
        { label: "状态", value: "未发布", note: "待能源主管批准", tone: "warn" },
      ]}
      >
      <Queue title="分摊对象" note="点选车间查看比例依据。" rows={rows} value={active} onChange={setActive} columns={["分摊单", "车间与依据", "比例", "责任岗", "状态"]} footer="比例来自分表读数；公共与损耗单列，不按车间比例二次摊入。" />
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
      <Facts rows={[["分摊单", "FT-2026-011 / 012 / 013"], ["上期口径", "2026-10：挤压 60% / 时效 38% / 公共 2%"], ["成本期间", "2026-11（未结账）"], ["关联计量点", "DB-2026-01A、DB-2026-03A、DB-2026-02B"]]} />
    </WorkSurface>
  );
}
