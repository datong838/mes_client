import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { toBusinessError, httpStatusText, IDEMPOTENCY_MESSAGE } from './errorCopy';

/**
 * H14 · 服务端校验消息-请求编号与字段名不外露（方案 §3.1/§3.2）
 * 断言：① 错误文案映射（字段名/幂等键/枚举 → 业务句）
 *       ② 客户端错误通道（liveClient 不拼原始报文 / api/client 过映射 / mobile 错误条不露 code）
 *       ③ 服务端 31 个 page 文件校验消息不再含字段名句式
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const R = join(HERE, '..');
const SERVER = join(HERE, '../../../../cloud/server/src/page');

describe('H14 校验消息 → 业务提示映射', () => {
  it('docId 不能为空 → 请先选择要确认的文件', () => {
    expect(toBusinessError('docId 不能为空')).toBe('请先选择要确认的文件');
  });

  it('幂等键/requestId/idempotencyKey 各类 → 本次提交缺少提交编号…', () => {
    for (const raw of [
      'requestId 不能为空（幂等键）',
      'idempotencyKey 不能为空（幂等键）',
      '缺少 requestId（幂等键）',
      'idempotencyKey 不能为空',
    ]) {
      expect(toBusinessError(raw), raw).toBe(IDEMPOTENCY_MESSAGE);
    }
  });

  it('幂等键已用于排程发布 → 请勿重复提交', () => {
    expect(toBusinessError('幂等键 abc-123 已用于其它排程发布请求')).toBe('这次排程发布已经提交过，请勿重复提交');
  });

  it('payload 前缀三态（审批）', () => {
    expect(toBusinessError('payload.id 不能为空')).toBe('缺少要审批的记录');
    expect(toBusinessError('payload.action 非法：x')).toBe('审批动作不在可选范围内');
    expect(toBusinessError('payload 不能为空')).toBe('提交内容不能为空');
  });

  it('字段名不能为空 → 请填写/请选择 表单项名', () => {
    expect(toBusinessError('area 不能为空')).toBe('请填写区域');
    expect(toBusinessError('observer 不能为空')).toBe('请填写观察人');
    expect(toBusinessError('deviceId 不能为空')).toBe('请选择设备');
    expect(toBusinessError('templateId 不能为空')).toBe('请选择模板');
    expect(toBusinessError('demandIds 不能为空')).toBe('请选择要转单的需求');
    expect(toBusinessError('status 取值非法：x')).toBe('状态不在可选范围内');
    expect(toBusinessError('shift 非法：99')).toBe('班次不在可选范围内');
    expect(toBusinessError('riskLevel 非法：x')).toBe('风险等级不在可选范围内');
    expect(toBusinessError('format 非法：pdf')).toBe('输出格式不在可选范围内');
  });

  it('入库/出库方式 -> 可选业务名', () => {
    expect(toBusinessError('入库方式非法：99（01 材料采购 / 02 材料回收）')).toBe('入库方式不在可选范围内（可选：材料采购、材料回收）');
    expect(toBusinessError('出库类型非法：99。合法值：01=生产领用')).toBe('出库类型不在可选范围内（可选：生产领用、盘亏、报废、转卖、部门领用、部门调拨）');
  });

  it('幂等：业务句原样返回；未知字段给兜底句', () => {
    expect(toBusinessError('请填写区域')).toBe('请填写区域');
    expect(toBusinessError('请先选择要确认的文件')).toBe('请先选择要确认的文件');
    expect(toBusinessError('someUnknownField 不能为空')).toBe('请填写必填项');
    expect(toBusinessError(toBusinessError('docId 不能为空'))).toBe('请先选择要确认的文件');
  });

  it('HTTP 状态说明不出现英文', () => {
    for (const st of [400, 401, 403, 404, 409, 500, 503]) {
      expect(httpStatusText(st)).not.toMatch(/[A-Za-z]/);
    }
  });
});

describe('H14 客户端错误通道', () => {
  it('liveClient 不再拼 `HTTP ${status} ${text}`、不再露「响应不是 JSON」', () => {
    const src = readFileSync(join(R, 'lib/liveClient.ts'), 'utf-8');
    expect(src).not.toContain('HTTP ${res.status} ${text.slice(0, 160)}');
    expect(src).not.toContain('响应不是 JSON：');
    expect(src).toContain('toBusinessError');
    expect(src).toContain('系统返回内容无法识别，请稍后重试');
    expect(src).toContain('请求未成功（');
  });

  it('api/client.ts extractMessage 过 toBusinessError 映射', () => {
    const src = readFileSync(join(R, 'api/client.ts'), 'utf-8');
    const fn = src.slice(src.indexOf('function extractMessage'), src.indexOf('export class ApiClient'));
    expect(fn).toContain('toBusinessError(candidate)');
    expect(fn).toContain('toBusinessError(payload)');
  });

  it('mobileApprovals 错误条不渲染 [code]（code 放 data-error-code）', () => {
    const src = readFileSync(join(R, 'pages/m/mobileApprovals/mobileApprovals.tsx'), 'utf-8');
    expect(src).not.toContain('[{error.code}] {error.message}');
    expect(src).toContain('data-error-code={error.code}');
  });

  it('mobilePick 错误条不渲染 [code]', () => {
    const src = readFileSync(join(R, 'pages/m/mobilePick/mobilePick.tsx'), 'utf-8');
    expect(src).not.toContain('[${e.code}] ${e.message}');
  });
});

describe('H14 服务端 31 文件校验消息无字段名句式', () => {
  const FIELD_PATTERN = /[A-Za-z][A-Za-z0-9.]*\s*(不能为空|取值非法|非法：)|幂等键/;
  const files = readdirSync(SERVER).filter((f) => f.endsWith('.page.ts'));
  // 只针对方案点名的 31 个文件（有 `不能为空|非法：|幂等键` 的）
  const scope = files.filter((f) => {
    const lines = readFileSync(join(SERVER, f), 'utf-8').split('\n');
    return lines.some((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*') && /不能为空|非法：|幂等键/.test(l) && !/收货明细不能为空|导入草稿不能为空|消息内容不能为空|跟进说明不能为空|提交内容不能为空/.test(l));
  });

  it('点名 31 文件逐文件：无非注释行的字段名句式/幂等键', () => {
    const bad: Array<[string, string]> = [];
    for (const f of scope) {
      const lines = readFileSync(join(SERVER, f), 'utf-8').split('\n');
      lines.forEach((l, i) => {
        if (l.trim().startsWith('//') || l.trim().startsWith('*') || l.trim().startsWith('/*')) return;
        const m = l.match(FIELD_PATTERN);
        if (m) bad.push([f, `${i + 1}: ${m[0]}`]);
      });
    }
    expect(bad, bad.slice(0, 5).map((b) => b.join(' ')).join(' | ')).toEqual([]);
  });

  it('关键文件抽查：customer-confirm / mobile-approvals / schedule-drafts / material-inbound', () => {
    expect(readFileSync(join(SERVER, 'customer-confirm.page.ts'), 'utf-8')).toContain('请先选择要确认的文件');
    expect(readFileSync(join(SERVER, 'mobile-approvals.page.ts'), 'utf-8')).toContain('缺少要审批的记录');
    expect(readFileSync(join(SERVER, 'mobile-approvals.page.ts'), 'utf-8')).toContain('审批动作不在可选范围内');
    expect(readFileSync(join(SERVER, 'schedule-drafts.page.ts'), 'utf-8')).toContain('这次排程发布已经提交过，请勿重复提交');
    expect(readFileSync(join(SERVER, 'material-inbound.page.ts'), 'utf-8')).toContain('入库方式不在可选范围内（可选：材料采购、材料回收）');
  });
});
