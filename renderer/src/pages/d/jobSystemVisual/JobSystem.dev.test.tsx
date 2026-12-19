/**
 * JobSystem.dev.test.tsx —— P13 职务体系页（/page/job-system）
 * 覆盖：title 与侧栏统一「职务体系」；空态去「调整系数」死指引；真数 0 空态；无域号码/样板话；请求路径保留。
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import JobSystem from './JobSystem';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'JobSystem.tsx'), 'utf-8');
const DOMAINS = readFileSync(join(HERE, '../../../routes/domains.tsx'), 'utf-8');
const BANNED = ['临时', '测试', '示例', 'mock', 'Mock'];

describe('P13 · 职务体系（/page/job-system）', () => {
  it('空态不再指不存在的「调整系数」按钮，改为可理解的说明', () => {
    const html = renderToStaticMarkup(<JobSystem />);
    expect(html).toContain('职务体系');
    expect(html).not.toContain('调整系数');
    expect(html).not.toContain('调整系数');
    expect(html).not.toContain('新增第一条');
    expect(SRC).toContain('还没有维护过职务系数；系数调整入口在职务办理流程中，本页先查看现有职务。');
  });

  it('标题与侧栏统一为「职务体系」（path 不变），页面去 HR-02 域号码', () => {
    const idx = DOMAINS.indexOf("path: '/page/job-system'");
    expect(idx).toBeGreaterThan(0);
    expect(DOMAINS.slice(idx, idx + 120)).toContain("title: '职务体系'");
    expect(DOMAINS.slice(idx, idx + 160)).toContain('render: () => <JobSystem />');
    expect(SRC).not.toContain('HR-02');
    expect(SRC).not.toContain('作业体系');
    const html = renderToStaticMarkup(<JobSystem />);
    expect(html).toContain('人事 · 计件系数');
    expect(html).not.toContain('HR-02');
  });

  it('真数 0 态与请求路径保留（不造数、不改取数逻辑）', () => {
    const html = renderToStaticMarkup(<JobSystem />);
    expect(html).toContain('职务数');
    expect(html).toContain('在岗人数');
    expect(html).toContain('计件职务');
    expect(html).toContain('系数变动');
    expect(html).toContain('正在读取职务系数');
    expect(SRC).toContain("const API = '/api/tnet/job-factor'");
    expect(SRC).toContain('`${API}/list?pageSize=200`');
    expect(SRC).toContain('`${API}/upsert`');
    for (const w of BANNED) expect(html).not.toContain(w);
  });
});
