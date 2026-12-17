/**
 * ProductSpecificationWorkspace.dev.test.tsx —— N08 ENG-01 产品规格与参数编制（node 环境 renderToStaticMarkup，无 DOM）
 *
 * 覆盖：
 *   ① 默认（入口态）渲染：根容器紧凑类、标题、四段定位、入口说明、抽屉默认隐藏、无禁词；
 *   ② 顶部节点条：客户与需求 → 产品规格与参数编制（当前 2/3）→ 路线 BOM 与整包审核发布，前后只读跳转；
 *   ③ 页内四段定位条：规格主档 / 草稿编制 / 参数值 / 发布，active 对应高亮；
 *   ④ 口径与来源抽屉：3 个真端点、6 类任务族、17 个准确身份、规则边界齐全；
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
  PRODUCT_SPEC_NODE_STEPS,
  PRODUCT_SPEC_STEPPER_GOAL,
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

describe('N08 · ENG-01 产品规格与参数编制', () => {
  it('默认（入口态）渲染：紧凑根类、标题、四段定位、入口说明、抽屉默认隐藏且无禁词', () => {
    const html = renderToStaticMarkup(<ProductSpecificationWorkspace />);
    expect(html).toContain('specification-workspace spec-compact');
    expect(html).toContain('产品规格与参数编制');
    expect(html).toContain('本页是入口');
    expect(html).toContain('进入规格编制工作区');
    expect(html).toContain('口径与来源</button>');
    expect(html).toContain('spec-stage-strip');
    expect(html).toContain('当前停留：规格主档');
    expect(html).not.toContain('data-testid="product-specification-drawer"');
    for (const word of BANNED) expect(html).not.toContain(word);
  });

  it('顶部节点条：客户与需求 → 产品规格与参数编制（当前 2/3）→ 路线 BOM 与整包审核发布，前后只读跳转', () => {
    const html = renderToStaticMarkup(<ProductSpecificationWorkspace />);
    expect(PRODUCT_SPEC_NODE_STEPS.map((s) => s.state)).toEqual(['done', 'current', 'todo']);
    expect(PRODUCT_SPEC_NODE_STEPS[1].label).toBe('编制规格与参数');
    expect(PRODUCT_SPEC_STEPPER_GOAL).toBe('接收客户需求 → 编制规格与参数 → 编路线BOM并整包发布');
    expect(PRODUCT_SPEC_STEPPER_HINT).toContain('ENG-01');
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 2/3');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('href="#/page/customer-demand"');
    expect(html).toContain('href="#/page/engineering-bundle"');
    expect(html).toContain('只读跳转，不可办理');
  });

  it('页内四段定位条：规格主档 → 草稿编制 → 参数值 → 发布，active 对应高亮且只定位不办理', () => {
    expect(PRODUCT_SPEC_STAGE_LABELS).toEqual(['规格主档', '草稿编制', '参数值', '发布']);
    for (const [i, label] of PRODUCT_SPEC_STAGE_LABELS.entries()) {
      const html = renderToStaticMarkup(<ProductSpecStageStrip active={i} />);
      expect(html).toContain(`当前停留：${label}`);
      expect((html.match(/aria-current="step"/g) || []).length).toBe(1);
      expect(html).toContain('只做定位，不办理');
    }
    // 越界钳到末段
    expect(renderToStaticMarkup(<ProductSpecStageStrip active={9} />)).toContain('当前停留：发布');
  });

  it('口径与来源抽屉：3 个真端点、6 类任务族、17 个准确身份、规则边界齐全且无禁词', () => {
    const drawer = renderToStaticMarkup(<ProductSpecificationDrawer onClose={() => {}} />);
    expect(drawer).toContain('data-testid="product-specification-drawer"');
    for (const title of ['数据来源（真实端点）', '六类任务族与口径（6 类）', '17 个准确身份与原结果落点', '规则与边界']) {
      expect(drawer).toContain(title);
    }
    expect(drawer).toContain('GET /api/tnet/page/spec-masters');
    expect(drawer).toContain('GET /api/tnet/page/productSpecification');
    expect(drawer).toContain('GET /api/tnet/page/engineering-change-summary');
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

  it('紧凑基线与窄屏修复：12px/1.45、抽屉、窄屏单元格高度还原、蓝系无绿色', () => {
    expect(CSS).toContain('.spec-compact{font-size:12px;line-height:1.45}');
    expect(CSS).toContain('.spec-drawer{position:fixed;top:0;right:0;bottom:0;');
    expect(CSS).toContain('.spec-stage-strip');
    expect(CSS).toContain('@media(max-width:820px)');
    expect(CSS).toContain('.spec-compact table tbody td{height:auto!important}');
    expect(CSS).toContain('#27489c');
    expect(CSS).toContain('#e8eefb');
    expect(CSS).toContain('#cfdcf2');
    const appended = CSS.slice(CSS.indexOf('N08 · ENG-01'));
    expect(appended).not.toMatch(/green/i);
  });
});
