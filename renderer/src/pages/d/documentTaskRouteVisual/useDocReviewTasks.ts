// useDocReviewTasks.ts —— 文档评审任务（2026-12-14，P16 §34）
//
// 真源：GET /api/tnet/page/knowledgeTask
//   服务端 page/document-flow.page.ts:226 —— 从老库 docFileDetails 取 fileState='待审' 的真实文档，
//   叠加新 kind knowledgeTask 的处理记录，返回 id/flowId/caption/fileName/version/publishedBy/uploadedAt/status/taskType。
//   实测 18 条（全部 taskType=review、status=open，来自流程 2023050001）。
// 写端点：POST /api/tnet/page/knowledgeTask/{id}/accept 与 /reject
//   accept 不传体；reject 必须带 reason（服务端 MISSING_REASON 400）；
//   状态机：只有 open/assigned 能接受或驳回，重复接受返回 replayed，其它状态 409 INVALID_TRANSITION。
//
// 本 hook 不编造任务：库里没有待审文档就是空集，页面走空态。
import { useCallback, useEffect, useState } from 'react';

const API = '/api/tnet/page/knowledgeTask';

export interface DocReviewTask {
  id: string;
  flowId: string;
  caption: string;
  fileName: string;
  version: string;
  publishedBy: string;
  uploadedAt: string;
  status: string;
  taskType: string;
  rejectReason: string | null;
}

export interface DocReviewTasksState {
  loading: boolean;
  error: string;
  tasks: DocReviewTask[];
  total: number;
  /** 本地操作反馈（接受/驳回结果），不做成假成功 */
  message: string;
  accepting: string;
  reload: () => void;
  accept: (id: string) => Promise<void>;
  reject: (id: string, reason: string) => Promise<void>;
}

const normalize = (x: Record<string, unknown>): DocReviewTask => ({
  id: String(x.id ?? ''),
  flowId: String(x.flowId ?? ''),
  caption: String(x.caption ?? ''),
  fileName: String(x.fileName ?? ''),
  version: String(x.version ?? ''),
  publishedBy: String(x.publishedBy ?? ''),
  uploadedAt: String(x.uploadedAt ?? ''),
  status: String(x.status ?? 'open'),
  taskType: String(x.taskType ?? ''),
  rejectReason: x.rejectReason == null ? null : String(x.rejectReason),
});

export function useDocReviewTasks(): DocReviewTasksState {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tasks, setTasks] = useState<DocReviewTask[]>([]);
  const [total, setTotal] = useState(0);
  const [message, setMessage] = useState('');
  const [accepting, setAccepting] = useState('');
  const [seq, setSeq] = useState(0);

  const reload = useCallback(() => setSeq((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    fetch(`${API}?pageSize=200`, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        if (!alive) return;
        const items = Array.isArray(d?.items) ? d.items : [];
        setTasks(items.map(normalize));
        setTotal(Number(d?.total) || items.length);
      })
      .catch((e) => { if (alive) setError(String((e as Error)?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [seq]);

  const post = async (id: string, action: 'accept' | 'reject', body: Record<string, unknown>) => {
    const res = await fetch(`${API}/${encodeURIComponent(id)}/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(String(data?.message || ('HTTP ' + res.status)));
    return data;
  };

  const accept = async (id: string) => {
    setAccepting(id);
    setMessage('');
    try {
      const r = await post(id, 'accept', {});
      setMessage(`${id}：已接受评审任务（状态 ${String(r?.status || 'accepted')}）${r?.replayed ? '，此前已接受过，本次未重复写入' : ''}。`);
      reload();
    } catch (e) {
      setMessage(`${id}：接受失败（${String((e as Error)?.message || e)}），未写入。`);
    } finally {
      setAccepting('');
    }
  };

  const reject = async (id: string, reason: string) => {
    const why = reason.trim();
    if (!why) { setMessage(`${id}：驳回必须填写原因，未提交。`); return; }
    setAccepting(id);
    setMessage('');
    try {
      const r = await post(id, 'reject', { reason: why });
      setMessage(`${id}：已驳回（状态 ${String(r?.status || 'rejected')}），原因已记录。`);
      reload();
    } catch (e) {
      setMessage(`${id}：驳回失败（${String((e as Error)?.message || e)}），未写入。`);
    } finally {
      setAccepting('');
    }
  };

  return { loading, error, tasks, total, message, accepting, reload, accept, reject };
}

/** 状态中文（服务端只返回 open/accepted/rejected） */
export function reviewStatusLabel(status: string): { text: string; tone: string } {
  if (status === 'accepted') return { text: '已接受', tone: 'done' };
  if (status === 'rejected') return { text: '已驳回', tone: 'danger' };
  if (status === 'assigned') return { text: '已领取', tone: 'warn' };
  return { text: '待审', tone: 'warn' };
}
