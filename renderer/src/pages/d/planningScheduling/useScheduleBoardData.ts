/**
 * useScheduleBoardData —— 排程台真实数据层（2026-12-14，P16 §22.4 A2–A6）
 *
 * 唯一数据源：GET /api/tnet/page/schedule-board
 *   · 时间/人员/班组/订单/数量全部来自真库（labor_entry / team / employee /
 *     production_report / work_operation / production_order），无一处编造。
 *   · 本 hook 只做「端点 → 组件既有结构」的映射，不改变 ScheduleBoard 的任何 JSX。
 *
 * 映射说明（UI 结构不动，只换数据）：
 *   · scheduleLines 原为「6 条产线」，新 MES 无产线实体 → 用 9 个真实班组充当一行，
 *     name 写成「挤压A班（02010101）」，workshop 记班组所属车间名（端点未返回时留空）。
 *   · blocks：start 取真实小时（0–23），end 按同员工相邻记录间隔推算（无则记 +1 小时，
 *     仅用于绘制视觉宽度，不冒充排程时间）。
 *   · scheduleCrews 原为「4 个班组」，同样映射 9 个真实班组；members 为真员工。
 *   · skills 原为「会/需带教/不会」，真实库无技能评级 → 键取班组名，
 *     值「会」表示该员工在本班组有报工记录（做过），无记录则该键不出现（组件显示「不涉及」）。
 *     这是加工数据，不是编造。
 */
import {useEffect, useState} from 'react';

export interface SbBlock {
  id: string;
  start: number;
  end: number;
  order: string;
  employeeName: string;
  task: string;
  state: string;
  note: string;
  // 2026-12-15：按设备台机维度需要（老库仅挤压/精切报工带设备，其余为空）
  equipmentCode?: string | null;
  equipmentName?: string | null;
  opName?: string | null;
  orderNo?: string | null;
  qty?: number | null;
  employeeCode?: string | null;
  minutes?: number | null;
  shift?: string | null;
  reportId?: string | null;
  reportNo?: string | null;
}

export interface SbLine {
  id: string;
  name: string;
  workshop: string;
  crew: string;
  load: number;
  blocks: SbBlock[];
}

export interface SbMember {
  id: string;
  name: string;
  role: string;
  skills: Record<string, string>;
  proficiency?: {
    days: number; totalMinutes: number; avgMinutesPerDay: number;
    qualifiedPcs: number | null; badPcs: number | null; reworkPcs: number | null; scrapPcs: number | null;
  } | null;
  tasks: Array<{s: number; e: number; o: string; r: string}>;
}

export interface SbCrew {
  id: string;
  name: string;
  window: string;
  capability: number;
  hint: string;
  members: SbMember[];
}

export interface SbUnreported {
  employeeCode: string;
  employeeName: string;
  department: string;
  position: string;
  hiredOn: string;
  days90: number;
  hours90: number;
  avgMinutesPerDay: number;
  topProcesses: string;
  lastReportDate: string | null;
  qualifiedPcs: number | null;
  badPcs: number | null;
  reworkPcs: number | null;
  scrapPcs: number | null;
}

export interface SbSummary {
  blocks: number;
  employees: number;
  teams: number;
  orders: number;
  withTime: number;
}

interface SbState {
  lines: SbLine[];
  crews: SbCrew[];
  summary: SbSummary | null;
  date: string | null;
  note: string;
  loading: boolean;
  error: string | null;
}

/** 班次窗口：两班制（业务规则），用于班组卡片的 window 文案。 */
const WINDOW_TEXT = '08:00–16:00 / 16:00–24:00';

export function useScheduleBoardData(date?: string): SbState & {unreported: SbUnreported[]; unreportedNote: string; dates: string[]} {
  const [state, setState] = useState<SbState>({
    lines: [], crews: [], summary: null, date: null, note: '', loading: true, error: null,
  });
  const [unreported, setUnreported] = useState<SbUnreported[]>([]);
  const [unreportedNote, setUnreportedNote] = useState('');
  const [dates, setDates] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/schedule-board/dates?days=7').then((res) => (res.ok ? res.json() : { dates: [] })).then((json: any) => {
      if (!alive) return;
      setDates(Array.isArray(json?.dates) ? json.dates : []);
    }).catch(() => { if (alive) setDates([]); });
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    let alive = true;
    const u = `/api/tnet/page/unreported-workers${date ? `?date=${encodeURIComponent(date)}` : ''}`;
    fetch(u).then((res) => (res.ok ? res.json() : { items: [] })).then((json: any) => {
      if (!alive) return;
      setUnreported(Array.isArray(json?.items) ? json.items : []);
      setUnreportedNote(String(json?.note ?? ''));
    }).catch(() => { if (alive) { setUnreported([]); setUnreportedNote(''); } });
    return () => { alive = false; };
  }, [date]);

  useEffect(() => {
    let alive = true;
    setState((prev) => ({...prev, loading: true, error: null}));
    const url = `/api/tnet/page/schedule-board${date ? `?date=${encodeURIComponent(date)}` : ''}`;
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (!alive) return;
        const teams = Array.isArray(json?.teams) ? json.teams : [];

        const lines: SbLine[] = teams.map((t: any) => {
          const teamName: string = t.teamName ?? '未归组';
          const teamCode: string = t.teamCode ?? '';
          // 横轴为 00:00–24:00，实际时刻都落在轴内；仅剔除异常值（超出 0–23 的小时）。
          const inShift = (x: any) => {
            const h = Number(x.hour);
            return Number.isFinite(h) && h >= 0 && h < 24;
          };
          const blocks: SbBlock[] = (t.blocks ?? []).filter(inShift).map((b: any) => {
            // 2026-12-15：start 用 小时+分钟/60（原只取 hour 且 ||8 会把 0 点当成 8 点、00:30 显示成 00:00）
            const rawHour = Number(b.hour);
            const start = (Number.isFinite(rawHour) ? rawHour : 8) + (Number(b.startMinute) || 0) / 60;
            // 只有「同员工相邻记录间隔」是实测值；没有就按 1 小时画宽度并标注，不冒充排程时间
            const hours = b.minutes == null ? 1 : Math.max(0.25, Number(b.minutes) / 60);
            const qty = b.qty == null ? '数量未取得' : `${b.qty} 件`;
            return {
              id: String(b.id),
              start,
              end: Math.min(24, start + hours),
              order: b.orderNo ?? '订单未关联',
              employeeName: b.employeeName ?? b.employeeCode ?? '',
              // 2026-12-14（P16 R2）：工序名来自 opName（operation_type.code = sequence_no-1 解码，实测当日 100%），此前恒为 null 导致甘特块无工序维度
              task: b.opName ? `${b.opName} · ${qty} · ${b.employeeName}` : `${qty} · ${b.employeeName}`,
              // 报工记录都是已发生的事实；不做「进行中/逾期」的猜测
              state: 'done',
              note: b.minutes == null
                ? `${b.employeeName} ${qty}${b.opName ? ` · ${b.opName}` : ''}（当日末条，无后继记录推算时长）`
                : `${b.employeeName} ${qty}${b.opName ? ` · ${b.opName}` : ''}，约 ${Math.round(Number(b.minutes))} 分钟`,
              equipmentCode: b.equipmentCode ?? null,
              equipmentName: b.equipmentName ?? null,
              opName: b.opName ?? null,
              orderNo: b.orderNo ?? null,
              qty: b.qty == null ? null : Number(b.qty),
              employeeCode: b.employeeCode ?? null,
              minutes: b.minutes == null ? null : Number(b.minutes),
              shift: b.shift ?? null,
              reportId: b.reportId ?? null,
              reportNo: b.reportNo ?? null,
            };
          });
          const load = (t.blocks ?? []).reduce((sum: number, b: any) => {
            const hours = b.minutes == null ? 1 : Math.max(0.25, Number(b.minutes) / 60);
            return sum + hours;
          }, 0);
          return {
            id: teamCode || teamName,
            name: `${teamName}${teamCode ? `（${teamCode}）` : ''}`,
            workshop: teamName.replace(/[A-Za-z0-9]+班$/, '') || teamName,
            crew: teamName,
            load: Math.round(load * 10) / 10,
            blocks,
          };
        });

        const crews: SbCrew[] = teams.map((t: any) => {
          const teamName: string = t.teamName ?? '未归组';
          const teamCode: string = t.teamCode ?? '';
          const members: SbMember[] = (t.members ?? []).map((m: any) => {
            const tasks = (t.blocks ?? [])
              .filter((b: any) => b.employeeId === m.employeeId)
              .map((b: any) => {
                const start = (Number(b.hour) || 0) + (Number(b.startMinute) || 0) / 60;
                const hours = b.minutes == null ? 1 : Math.max(0.25, Number(b.minutes) / 60);
                return {s: start, e: Math.min(24, start + hours), o: b.opName ? `${b.opName} · ${b.orderNo}` : (b.orderNo ?? '—'), r: teamCode};
              });
            // 该员工确有报工 → 在本班组「做过」；无记录则不写该键（组件显示「不涉及」）
            const skills: Record<string, string> = tasks.length ? {[teamName]: '会'} : {};
            return {id: String(m.employeeId), name: m.employeeName, role: '员工', skills, tasks, proficiency: m.proficiency ?? null};
          });
          return {
            id: teamCode || teamName,
            name: teamName,
            window: WINDOW_TEXT,
            capability: 8,
            hint: '',
            members,
          };
        });

        setState({
          lines,
          crews,
          summary: json?.summary ?? null,
          date: json?.date ?? null,
          note: json?.note ?? '',
          loading: false,
          error: null,
        });
      })
      .catch((err) => {
        if (!alive) return;
        setState({lines: [], crews: [], summary: null, date: null, note: '', loading: false, error: String(err?.message ?? err)});
      });
    return () => { alive = false; };
  }, [date]);

  return {...state, unreported, unreportedNote, dates};
}

export interface SbPlanAssignment {
  id: string;
  date: string;
  shift: string;
  shiftStart: string;
  shiftEnd: string;
  team: string;
  teamCode: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  orderId: string;
  orderNo: string;
  dueAt: string | null;
  priority: number;
  seqNo: number;
  opCode: string;
  opName: string;
  qty: number;
  hours: number;
  start: string;
  end: string;
  rate: number;
  rateSource: string;
  skillMinutes: number;
  borrow: boolean;
  mustSchedule: boolean;
}

export interface SbPlanDraftMeta {
  id: string;
  title?: string;
  headline?: string;
  planDate?: string | null;
  baselineDate?: string | null;
  createdAt?: string | null;
  changeCount?: number;
}

export interface SbPlanState {
  loading: boolean;
  available: boolean;
  date: string | null;
  summary: any;
  assignments: SbPlanAssignment[];
  ruleVersion?: string;
  generatedAt?: string;
  note: string;
  error: string | null;
  /** 2026-12-15：草案查看——draft=SC-DRAFT-… 时返回的草案元信息 */
  draft?: SbPlanDraftMeta | null;
  /** 2026-12-16：未来排期读到的是已发布的正式排期时，带发布信息（草案号/发布人/时间） */
  release?: { draftId: string | null; draftTitle: string; publishedAt: string | null; publishedBy: string; publishedByCode: string; note: string } | null;
  warnings?: string[];
  changeCount?: number;
}

/** 未来排班计划：GET /api/tnet/page/schedule-plan?date=YYYY-MM-DD[&draft=SC-DRAFT-…]（确定性规则每日生成，落 records_data；带 draft 返回草案的整合排期） */
export function useSchedulePlan(date?: string, draftId?: string, reloadKey = 0): SbPlanState {
  const [state, setState] = useState<SbPlanState>({
    loading: true, available: false, date: date ?? null, summary: null, assignments: [], note: '', error: null, draft: null,
  });
  useEffect(() => {
    if (!date) {
      setState({ loading: false, available: false, date: null, summary: null, assignments: [], note: '', error: null, draft: null });
      return;
    }
    let alive = true;
    setState((s) => ({ ...s, loading: true, date }));
    const url = `/api/tnet/page/schedule-plan?date=${encodeURIComponent(date)}${draftId ? `&draft=${encodeURIComponent(draftId)}` : ''}`;
    fetch(url)
      .then((res) => (res.ok ? res.json() : { available: false }))
      .then((json: any) => {
        if (!alive) return;
        setState({
          loading: false,
          available: !!json?.available,
          date: json?.date ?? date,
          summary: json?.summary ?? null,
          assignments: Array.isArray(json?.assignments) ? json.assignments : [],
          ruleVersion: json?.ruleVersion,
          generatedAt: json?.generatedAt,
          note: String(json?.note ?? ''),
          error: null,
          draft: json?.draft ?? null,
          release: json?.release ?? null,
          warnings: Array.isArray(json?.warnings) ? json.warnings : [],
          changeCount: Number(json?.changeCount ?? json?.draft?.changeCount ?? 0),
        });
      })
      .catch((err) => {
        if (!alive) return;
        setState({ loading: false, available: false, date, summary: null, assignments: [], note: '', error: String(err?.message ?? err), draft: null });
      });
    return () => { alive = false; };
  }, [date, draftId, reloadKey]);
  return state;
}
