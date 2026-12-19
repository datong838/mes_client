import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ProtoPage } from './ProtoLayout';

/**
 * S01 · 共享组件层统一脱码（方案 §4 管理与公共域：ProtoLayout 改一处全站生效）
 * eyebrow 传入「段码 / 业务名」时渲染为纯业务名；单号示例与无码文本不受影响。
 * 渲染断言沿用项目惯例 renderToStaticMarkup（零 DOM API）。
 */

describe('S01 ProtoPage eyebrow 脱码（共享组件层）', () => {
  it('「WH-04 / 发货台账」渲染为「发货台账」（去段码）', () => {
    const html = renderToStaticMarkup(
      <ProtoPage eyebrow="WH-04 / 发货台账" title="发货台账">x</ProtoPage>
    );
    expect(html).toMatch(/<small class="eyebrow">发货台账<\/small>/);
    expect(html).not.toContain('WH-04');
  });

  it('「HR-05 / 员工任职与岗位资格」渲染为「员工任职与岗位资格」', () => {
    const html = renderToStaticMarkup(
      <ProtoPage eyebrow="HR-05 / 员工任职与岗位资格" title="任职资格">x</ProtoPage>
    );
    expect(html).not.toContain('HR-05');
    expect(html).toContain('员工任职与岗位资格');
  });

  it('无码 eyebrow 原样渲染（负样例：不误伤）', () => {
    const html = renderToStaticMarkup(
      <ProtoPage eyebrow="客户结算与授信" title="结算">x</ProtoPage>
    );
    expect(html).toContain('客户结算与授信');
  });

  it('不传 eyebrow 不渲染该行（对抗：空值安全）', () => {
    const html = renderToStaticMarkup(<ProtoPage title="无眉页">x</ProtoPage>);
    expect(html).not.toContain('eyebrow');
  });
});
