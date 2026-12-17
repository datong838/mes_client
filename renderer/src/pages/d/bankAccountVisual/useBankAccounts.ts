/**
 * 银行账户真实数据（2026-12-10）
 *
 * 来源：GET /api/tnet/bank-account —— 老库 pubBankAccount 全量 **10 行**
 *   （期初账号 / 纸质承兑 / 电子承兑 / 现金 / 张家港农商行凤凰支行 / 中行人民币·欧元·美元 …）
 *
 * 老库这 10 行**没有**的字段，页面一律写「来源缺失」，不编：
 *   ① 完整账号：accountNo 就是内部编号（00000 / 001 / 10659），不是银行账号；
 *   ② 用途 payUse、开户支行 branchName：10 行全空；
 *   ③ 余额、账户管理员、授权范围、最近核对日、本期期间：老库无对应表/字段。
 */
import { useEffect, useState } from 'react';

export interface BankAccountRow {
  id: string;
  accountName: string;
  accountNo: string;
  bankName: string;
  branchName: string;
  payUse: string;
  status: string;
  statusRaw: string;
}

export interface BankAccountView {
  id: string;
  code: string;
  name: string;
  bank: string;
  masked: string;
  purpose: string;
  status: string;
  tone: string;
  manager: string;
  checked: string;
  limit: string;
  amount: string;
  period: string;
  pending: string;
  note: string;
}

const MISSING = '来源缺失';

function toView(r: BankAccountRow): BankAccountView {
  const active = r.status === 'active';
  return {
    id: r.id,
    code: `账户 ${r.id}`,
    name: r.accountName || MISSING,
    bank: [r.bankName, r.branchName].filter(Boolean).join(' · ') || MISSING,
    // 老库只有内部编号，没有银行账号；把「编号」当账号显示会让人以为这是真账号
    masked: `内部编号 ${r.accountNo || r.id}（现有数据没有银行账号字段）`,
    purpose: r.payUse || `${MISSING}（现有用途字段 10 行全空）`,
    status: active ? '使用中' : '停用',
    tone: active ? 'done' : 'wait',
    manager: `${MISSING}（现有数据没有账户管理员字段）`,
    checked: MISSING,
    limit: `${MISSING}（现有数据没有授权范围字段）`,
    amount: `${MISSING}（现有数据没有账户余额）`,
    period: '—',
    pending: active ? '用途、余额与授权范围需按银行原件核对' : '该账户已停用',
    note: active
      ? '账户存在且在使用；用途、授权范围与余额现有数据没有记录，承接单据前须按原件核对。'
      : '该账户在现有数据标记为停用；停用账户不承接新的收付款用途。',
  };
}

export function useBankAccounts() {
  const [rows, setRows] = useState<BankAccountView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch('/api/tnet/bank-account?pageSize=200')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        const list = (d?.items || d?.rows || []) as BankAccountRow[];
        setRows(list.map(toView));
      })
      .catch((e: any) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  return { rows, loading, error };
}
