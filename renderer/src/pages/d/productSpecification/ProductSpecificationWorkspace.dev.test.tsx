/**
 * ProductSpecificationWorkspace.dev.test.tsx —— N08 ENG-01 产品规格与参数编制（node 环境 renderToStaticMarkup，无 DOM）
 *
 * P01 方案（2026-12-19）：子链路去重 / 四段定位降级只读分区说明 / 数据说明去接口口径
 * 覆盖：
 *   ① 默认（入口态）渲染：根容器紧凑类、标题、页头只读边界说明条、只读分区说明、抽屉默认隐藏、无禁词、无接口路径；
 *   ② 子链路去重：不再渲染「子链路·本页办理动作」节点条，常量/引用已删除；
 *   ③ 页内四段降级：规格主档 · 草稿编制 · 参数值 · 发布，一行只读分区说明，无圆点/箭头/步骤高亮；
 *   ④ 口径与来源抽屉：业务化数据来源 + 设计核查接口明细、6 类任务族、17 个准确身份、规则边界齐全；
 *   ⑤ 真实请求路径：spec-masters / productSpecification / engineering-change-summary 三端点实查；
 *   ⑥ 紧凑基线：12px/1.45、抽屉、窄屏单元格高度还原、蓝系无绿色。
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import ProductSpecificationWorkspace, {
  PRODUCT_SPEC_STEPPER_HINT,
  PRODUCT_SPEC_STAGE_LABELS,
  ProductSpecStageStrip,
  ProductSpecificationDrawer,
} from './ProductSpecificationWorkspace';
import identities from './actions.json';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'ProductSpecificationWorkspace.tsx'), 'utf-8');
const MASTER = readFileSync(join(HERE, 'useSpecMaster.ts'), 'utf-8');
const ENG = readFileSync(join(HERE, '..', 'engineeringChangeVisual', 'useEngineeringChangeSummary.ts'), 'utf-8');
const CSS = readFileSync(join(HERE, 'productSpecification.css'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

describe('N08 · ENG-01 产品规格与参数编制（P01 收敛）', () => {
  it('默认（入口态）渲染：紧凑根类、标题、页头边界说明条、只读分区说明、抽屉默认隐藏且无禁词无接口路径', () => {
    const html = renderToStaticMarkup(<ProductSpecificationWorkspace />);
    expect(html).toContain('specification-workspace spec-compact');
    expect(html).toContain('产品规格与参数编制');
    expect(html).toContain('本页是入口');
    expect(html).toContain('进入规格编制工作区');
    expect(html).toContain('口径与来源</button>');
    expect(html).toContain('data-testid="spec-boundary-bar"');
    expect(html).toContain('spec-stage-strip');
    expect(html).toContain('当前：规格主档');
    expect(html).not.toContain('本页四段');
    expect(html).not.toContain('aria-current="step"');
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('本页办理动作');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('GET ');
    expect(html).not.toContain('/api/');
    expect(html).not.toContain('data-testid="product-specification-drawer"');
    for (const word of BANNED) expect(html).not.toContain(word);
  });

  it('子链路去重：不画本页子链路节点条，页头一句话说清本页边界', () => {
    expect(SRC).not.toContain('PRODUCT_SPEC_NODE_STEPS');
    expect(SRC).not.toContain('PRODUCT_SPEC_STEPPER_GOAL');
    expect(SRC).not.toContain('NodeStepper');
    expect(PRODUCT_SPEC_STEPPER_HINT).toContain('ENG-01');
    expect(PRODUCT_SPEC_STEPPER_HINT).toContain('ENG-02');
    expect(PRODUCT_SPEC_STEPPER_HINT).toContain('10,473');
    expect(PRODUCT_SPEC_STEPPER_HINT).toContain('329,493');
    expect(PRODUCT_SPEC_STEPPER_HINT).toContain('参数定义 0 行');
    expect(PRODUCT_SPEC_STEPPER_HINT).toContain('保存与整包发布在 ENG-02');
    const html = renderToStaticMarkup(<ProductSpecificationWorkspace />);
    expect(html).toContain('本页只办 ENG-01');
    expect(html).toContain('保存与整包发布在 ENG-02');
    expect(html).not.toContain('接收客户需求');
    expect(html).not.toContain('编路线BOM并整包发布');
  });

  it('页内四段降级为一行只读分区说明：规格主档 · 草稿编制 · 参数值 · 发布，当前段用文字标注，无圆点/高亮步骤', () => {
    expect(PRODUCT_SPEC_STAGE_LABELS).toEqual(['规格主档', '草稿编制', '参数值', '发布']);
    for (const [i, label] of PRODUCT_SPEC_STAGE_LABELS.entries()) {
      const html = renderToStaticMarkup(<ProductSpecStageStrip active={i} />);
      expect(html).toContain('规格主档 · 草稿编制 · 参数值 · 发布');
      expect(html).toContain('本页仅编制草稿');
      expect(html).toContain('只读分区说明');
      expect(html).toContain(`当前：${label}`);
      expect((html.match(/当前：/g) || []).length).toBe(1);
      expect(html).not.toContain('<ol');
      expect(html).not.toContain('aria-current');
      expect(html).not.toContain('spec-stage-no"');
      expect(html).not.toContain('is-on');
      expect(html).not.toContain('step');
    }
    // 越界钳到末段
    expect(renderToStaticMarkup(<ProductSpecStageStrip active={9} />)).toContain('当前：发布');
  });

  it('口径与来源抽屉：数据来源业务化，接口明细只在设计核查区，6 类任务族/17 身份/规则边界齐全且无禁词', () => {
    const drawer = renderToStaticMarkup(<ProductSpecificationDrawer onClose={() => {}} />);
    expect(drawer).toContain('data-testid="product-specification-drawer"');
    for (const title of ['数据来源', '六类任务族与口径（6 类）', '17 个准确身份与原结果落点', '规则与边界']) {
      expect(drawer).toContain(title);
    }
    expect(drawer).toContain('规格主档汇总（单位 52 / 物料 6,317 / 规格 10,473 / 版本 329,493 / 客户 648 / 换算 17 / 图纸 2 / 参数定义 0）');
    expect(drawer).toContain('设计核查');
    const devIdx = drawer.indexOf('<details');
    expect(devIdx).toBeGreaterThan(0);
    const businessPart = drawer.slice(0, devIdx);
    expect(businessPart).not.toContain('GET ');
    expect(businessPart).not.toContain('/api/');
    expect(businessPart).not.toContain('product_spec');
    expect(businessPart).not.toContain('wlmz');
    const devPart = drawer.slice(devIdx);
    expect(devPart).toContain('GET /api/tnet/page/spec-masters');
    expect(devPart).toContain('GET /api/tnet/page/productSpecification');
    expect(devPart).toContain('GET /api/tnet/page/engineering-change-summary');
    for (const name of ['技术规格正文', '物料身份', '客户产品规格身份', '工程参数固定定义', '计量单位身份', '物料专用单位换算']) {
      expect(drawer).toContain(name);
    }
    expect(identities.length).toBe(17);
    for (const item of identities as Array<{ code: string }>) {
      expect(drawer).toContain(item.code);
    }
    expect(drawer).toContain('参数定义 0 行');
    expect(drawer).toContain('10,473');
    expect(drawer).toContain('不设默认值');
    for (const word of BANNED) expect(drawer).not.toContain(word);
  });

  it('真实请求路径：三端点分别接在 useSpecMaster / useEngineeringChangeSummary 并由页面调用', () => {
    expect(SRC).toContain('useSpecMasterSummary()');
    expect(SRC).toContain('useSpecMasters()');
    expect(SRC).toContain('useEngineeringChangeSummary()');
    expect(MASTER).toContain("const MASTERS_API = '/api/tnet/page/spec-masters'");
    expect(MASTER).toContain("const SPEC_API = '/api/tnet/page/productSpecification'");
    expect(ENG).toContain("'/api/tnet/page/engineering-change-summary'");
    // 本页仍不接写端点（保存草稿/发布为待业务落库项）
    expect(SRC).not.toContain('method:');
  });

  it('紧凑基线与窄屏修复：12px/1.45、抽屉、只读分区条、窄屏单元格高度还原、蓝系无绿色', () => {
    expect(CSS).toContain('.spec-compact{font-size:12px;line-height:1.45}');
    expect(CSS).toContain('.spec-drawer{position:fixed;top:0;right:0;bottom:0;');
    expect(CSS).toContain('.spec-stage-strip');
    expect(CSS).toContain('.spec-boundary-bar');
    expect(CSS).toContain('@media(max-width:820px)');
    expect(CSS).toContain('.spec-compact table tbody td{height:auto!important}');
    expect(CSS).toContain('#27489c');
    expect(CSS).toContain('#e8eefb');
    expect(CSS).toContain('#cfdcf2');
    const appended = CSS.slice(CSS.indexOf('N08 · ENG-01'));
    expect(appended).not.toMatch(/green/i);
  });

  it('第二十五轮：页头带上下游入口（上游客户工程确认、下一环节路线与用料编制）', () => {
    const html = renderToStaticMarkup(<ProductSpecificationWorkspace />);
    expect(html).toContain('href="#/page/customer-engineering"');
    expect(html).toContain('href="#/page/engineering-bundle"');
    expect(html).toContain('← 上游依据：客户工程确认协同');
    expect(html).toContain('下一环节：路线与用料编制 →');
  });
});
