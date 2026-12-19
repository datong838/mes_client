/**
 * 空态文案统一口径（2026-12-05）
 *
 * 问题：全站 267 个页面文件里「暂无数据」出现了 91 次，但「空」至少有 6 种原因：
 *   1. 还没查（缺必填条件 / 需点查询）        → 说「暂无数据」是撒谎
 *   2. 查了，确实 0 条                        → 「暂无数据」正确
 *   3. 查了，当前筛选条件下 0 条               → 要说「当前条件下」，否则用户以为全库没有
 *   4. 后端根本没提供这个接口（404/501）       → 要说「来源缺失」，不能让人以为业务为空
 *   5. 无权限（403）                          → 要说「无权查看」，不能让人以为没数据
 *   6. 查询失败（5xx / 网络）                  → 要说「查询失败」，不能静默成空
 *
 * 用法（表格行 / 段落都适用，只取文案）：
 *   <td>{emptyText(queried ? 'empty' : 'idle', { subject: '生产任务', condition: '选择产线与班次' })}</td>
 *
 * 判定纪律：只有真的发起过查询并拿到 200，才允许说「暂无」。
 */

export type EmptyReason =
  | 'idle'
  | 'empty'
  | 'filtered'
  | 'no-contract'
  | 'forbidden'
  | 'failed';

export interface EmptyTextOptions {
  /** 主语，如「生产任务」「验收记录」 */
  subject: string;
  /** 前提条件，仅 idle 用。如「选择产线与班次」「输入模具编号」 */
  condition?: string;
}

export function emptyText(reason: EmptyReason, opts: EmptyTextOptions): string {
  const { subject, condition } = opts;
  switch (reason) {
    case 'idle':
      return condition
        ? `尚未查询：请先${condition}，再点「查询」`
        : '尚未查询：请先在上方选择条件，再点「查询」';
    case 'empty':
      return `暂无${subject}`;
    case 'filtered':
      return `当前条件下暂无${subject}，清除筛选或换条件再试`;
    case 'no-contract':
      return `暂未开放${subject}查询（来源缺失），此处空白不代表没有数据`;
    case 'forbidden':
      return `当前账号无权查看${subject}，需管理员授权`;
    case 'failed':
      return `查询失败，暂时无法显示${subject}`;
  }
}

/** HTTP 状态码 → 空态原因。200 由调用方自己判「空」还是「有」。 */
export function reasonFromStatus(status: number): EmptyReason {
  if (status === 403) return 'forbidden';
  if (status === 404 || status === 501) return 'no-contract';
  return 'failed';
}

/** 把 fetch 抛出的 `HTTP 404 ...` 之类错误换成给人看的一句话。 */
export function explainHttpError(message: string, subject = '数据'): string {
  const m = /HTTP (\d{3})/.exec(message);
  if (!m) {
    // H06 §2.1-②：网络错误（Failed to fetch 等英文原文）不直接回显，给业务兜底句
    return '查询暂时无法完成，请稍后重试或到对应工作区核对原始记录';
  }
  const status = Number(m[1]);
  return emptyText(reasonFromStatus(status), { subject });
}
