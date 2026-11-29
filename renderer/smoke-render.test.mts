// M1 步 6 冒烟（2026-11-29）：以 vitest 用例形态跑，复用 workspace 运行环境。
// 覆盖：3 页真渲染（quotation 动态 import 金丝雀 + 2 组件页 renderToStaticMarkup）。
import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

describe("M1 真渲染冒烟", () => {
  it("quotation 动态 import 跨包解析（评审风险3金丝雀）", async () => {
    const mod = await import("./src/pages/d/quotation/quotation.js");
    expect(Object.keys(mod).length).toBeGreaterThan(0);
    const api = // 从本文件（renderer/ 根）出发 2 级到 client/；quotation.tsx 里是 5 级（它在 src/pages/d/quotation/）
    await import("../packages/api-client/src/index.js");
    expect(Object.keys(api as object).length).toBeGreaterThan(0);
  });

  it("orderPreparation 页渲染非空", async () => {
    const mod = await import("./src/pages/d/orderPreparation/orderPreparation.js");
    const Comp = mod.OrderPreparationPage as React.ComponentType<Record<string, unknown>>;
    const html = renderToStaticMarkup(
      React.createElement(Comp, { api: { get: async () => ({ items: [], total: 0 }) }, batchId: "B-001" }),
    );
    expect(html.length).toBeGreaterThan(0);
  });

  it("periodClose 页渲染非空（另一数据形态）", async () => {
    const mod = await import("./src/pages/d/periodClose/periodClose.js");
    const Comp = (mod.PeriodClosePage ?? mod.PeriodClose) as React.ComponentType<Record<string, unknown>>;
    const html = renderToStaticMarkup(
      React.createElement(Comp, { settlementId: "ST-001", api: { get: async () => ({ items: [], total: 0 }) } }),
    );
    expect(html.length).toBeGreaterThan(0);
  });
});
