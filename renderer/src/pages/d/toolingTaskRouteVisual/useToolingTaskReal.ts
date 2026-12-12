// 工装任务路线：老库真实模具与任务（2026-12-10 · 10 页接线 W2）
// GET /api/tnet/tooling-task-route → { molds[], tasks[], total, note }
// 端点自带 note：「老库无模具任务表；tasks 来自新实体 toolingTask，molds 来自 mjsyjl 使用记录」——必须显示出来
import {useEffect, useState} from 'react';

const API = '/api/tnet/tooling-task-route';

export interface ToolingReal {
  loading: boolean;
  moldCount: number;
  taskCount: number;
  note: string;
  error: string;
}

export function useToolingTaskReal(): ToolingReal {
  const [s, setS] = useState<ToolingReal>({loading: true, moldCount: 0, taskCount: 0, note: '', error: ''});
  useEffect(() => {
    let alive = true;
    fetch(`${API}?pageSize=1`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        setS({
          loading: false,
          moldCount: Number(d.total ?? (d.molds || []).length),
          taskCount: (d.tasks || []).length,
          note: d.note || '',
          error: '',
        });
      })
      .catch((e: any) => { if (alive) setS((p) => ({...p, loading: false, error: String(e.message || e)})); });
    return () => { alive = false; };
  }, []);
  return s;
}
