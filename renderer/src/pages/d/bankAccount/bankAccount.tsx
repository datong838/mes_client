import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export type BankAccountStatus = 'PENDING' | 'VERIFIED' | 'DISABLED';

export type PayUse = 'RECEIVE' | 'PAY' | 'BOTH';

export interface BankAccount {
  id: string;
  accountName: string;
  accountNo: string;
  bankName: string;
  branchName: string;
  payUse: PayUse;
  status: BankAccountStatus;
  verifiedAt: string | null;
  createdAt: string;
}

export interface BankAccountListResult {
  items: BankAccount[];
  total: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface BankAccountApi {
  list(params: { keyword?: string; payUse?: PayUse | ''; page: number; pageSize: number }): Promise<BankAccountListResult>;
  create(input: CreateBankAccountInput): Promise<BankAccount>;
  activateVerified(id: string): Promise<BankAccount>;
}

export interface CreateBankAccountInput {
  accountName: string;
  accountNo: string;
  bankName: string;
  branchName: string;
  payUse: PayUse;
}

export const BANK_ACCOUNT_BASE_PATH = '/api/tnet/bank-account';

/**
 * 2026-12-04 实测两条写通道都不通：
 *  - `POST bank-account/create`            → `404 NOT_MAPPED_REST`（契约无此映射）
 *  - `POST bank-account/activate-verified` → `501 NOT_IMPLEMENTED`（契约在、handler 未实现）
 * 所以新增/激活都改为如实降级：按钮置灰 + 页内说明来源缺失；后端补齐后改 true 即恢复。
 */
export const BANK_ACCOUNT_WRITE_AVAILABLE = false;
export const BANK_ACCOUNT_WRITE_UNAVAILABLE =
  '后端当前只提供银行账户查询接口，新增（404 未映射）与激活（501 未实现）都不可用（来源缺失）——本页只读。';

export function createBankAccountApi(http: HttpClientLike): BankAccountApi {
  return {
    async list(params) {
      const query: Record<string, string | number | undefined> = {
        page: params.page,
        pageSize: params.pageSize,
      };
      if (params.keyword) query.keyword = params.keyword;
      if (params.payUse) query.payUse = params.payUse;
      // 服务端只暴露集合根路径（/api/tnet/bank-account），没有 /list 子路径
      return http.get<BankAccountListResult>(BANK_ACCOUNT_BASE_PATH, query);
    },
    async create(input) {
      return http.post<BankAccount>(`${BANK_ACCOUNT_BASE_PATH}/create`, input);
    },
    async activateVerified(id) {
      return http.post<BankAccount>(`${BANK_ACCOUNT_BASE_PATH}/activate-verified`, { id });
    },
  };
}

export interface ValidationIssue {
  field: string;
  message: string;
}

export const ACCOUNT_NO_PATTERN = /^[0-9]{8,32}$/;

export function validateCreateInput(input: CreateBankAccountInput): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const accountName = input.accountName.trim();
  const accountNo = input.accountNo.trim();
  const bankName = input.bankName.trim();
  const branchName = input.branchName.trim();

  if (accountName.length < 2 || accountName.length > 64) {
    issues.push({ field: 'accountName', message: '账户名称长度需在 2-64 个字符之间' });
  }
  if (!ACCOUNT_NO_PATTERN.test(accountNo)) {
    issues.push({ field: 'accountNo', message: '银行账号必须为 8-32 位数字' });
  }
  if (bankName.length < 2 || bankName.length > 64) {
    issues.push({ field: 'bankName', message: '开户银行长度需在 2-64 个字符之间' });
  }
  if (branchName.length > 64) {
    issues.push({ field: 'branchName', message: '开户支行长度不能超过 64 个字符' });
  }
  if (input.payUse !== 'RECEIVE' && input.payUse !== 'PAY' && input.payUse !== 'BOTH') {
    issues.push({ field: 'payUse', message: '收付用途非法' });
  }
  return issues;
}

export const PAY_USE_LABEL: Record<PayUse, string> = {
  RECEIVE: '收款',
  PAY: '付款',
  BOTH: '收付两用',
};

/** 服务端回的老状态原值（active/disabled…）→ 中文；认不出的仍按原值展示 */
export const RAW_STATUS_LABEL: Record<string, string> = {
  active: '启用',
  disabled: '停用',
  closed: '停用',
};

export const STATUS_LABEL: Record<BankAccountStatus, string> = {
  PENDING: '待验证',
  VERIFIED: '已验证',
  DISABLED: '已停用',
};

export function maskAccountNo(accountNo: string): string {
  if (accountNo.length <= 8) return accountNo;
  return `${accountNo.slice(0, 4)}****${accountNo.slice(-4)}`;
}

export interface BankAccountPageProps {
  api: BankAccountApi;
}

const EMPTY_FORM: CreateBankAccountInput = {
  accountName: '',
  accountNo: '',
  bankName: '',
  branchName: '',
  payUse: 'RECEIVE',
};

export function BankAccountPage({ api }: BankAccountPageProps): JSX.Element {
  const [items, setItems] = useState<BankAccount[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [keyword, setKeyword] = useState<string>('');
  const [payUseFilter, setPayUseFilter] = useState<PayUse | ''>('');
  const [page, setPage] = useState<number>(1);
  const pageSize = 10;
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [form, setForm] = useState<CreateBankAccountInput>(EMPTY_FORM);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [notice, setNotice] = useState<string>('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api.list({ keyword, payUse: payUseFilter, page, pageSize });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      const e = err as ApiErrorShape;
      setError(e && e.message ? e.message : '加载银行账户失败');
    } finally {
      setLoading(false);
    }
  }, [api, keyword, payUseFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting) return;
      const found = validateCreateInput(form);
      setIssues(found);
      if (found.length > 0) return;
      if (!BANK_ACCOUNT_WRITE_AVAILABLE) {
        setError(BANK_ACCOUNT_WRITE_UNAVAILABLE);
        return;
      }
      setSubmitting(true);
      setNotice('');
      try {
        await api.create({
          accountName: form.accountName.trim(),
          accountNo: form.accountNo.trim(),
          bankName: form.bankName.trim(),
          branchName: form.branchName.trim(),
          payUse: form.payUse,
        });
        setForm(EMPTY_FORM);
        setNotice('银行账户已提交');
        await load();
      } catch (err) {
        const e = err as ApiErrorShape;
        setError(e && e.message ? e.message : '提交银行账户失败');
      } finally {
        setSubmitting(false);
      }
    },
    [api, form, load, submitting],
  );

  const onActivate = useCallback(
    async (id: string) => {
      setError('');
      if (!BANK_ACCOUNT_WRITE_AVAILABLE) {
        setError(BANK_ACCOUNT_WRITE_UNAVAILABLE);
        return;
      }
      try {
        await api.activateVerified(id);
        setNotice('账户已激活验证');
        await load();
      } catch (err) {
        const e = err as ApiErrorShape;
        setError(e && e.message ? e.message : '激活账户失败');
      }
    },
    [api, load],
  );

  return (
    <div className="bank-account-page" data-testid="bank-account-page">
      <ProtoPage
        eyebrow="FIN-09 / 银行账户与收付用途"
        title="银行账户与收付用途"
        hint={
          <>
            维护企业银行账户并配置收款 / 付款用途。<strong>账号是资金流向的唯一标识</strong>——账号错了，钱会打到别人账上，
            事后追回要走法律程序。
          </>
        }
        tabs={[
          { label: '银行账户', path: '/finance/bank-account', current: true },
          { label: '客户信用', path: '/finance/customer-credit' },
          { label: '工资偏差', path: '/finance/payroll-variance' },
          { label: '结算来源', path: '/finance/settlement-source' },
          { label: '发票匹配', path: '/finance/invoice-match' },
        ]}
        steps={[
          { title: '发货通知', owner: '销售' },
          { title: '装车出库', owner: '仓库' },
          { title: '运费交接', owner: '物流' },
          { title: '对账开票', owner: '财务' },
          { title: '收付款', owner: '财务', state: 'current' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '账户', value: `${total} 个` },
              {
                label: '待激活',
                value: `${items.filter((i) => i.status === 'PENDING').length} 个`,
                tone: 'amber',
              },
              {
                label: '已启用',
                value: `${items.filter((i) => i.status !== 'PENDING').length} 个`,
                tone: 'green',
              },
            ]}
          />
        }
        notice={
          notice ? (
            <div className="notice">
              <span>{notice}</span>
            </div>
          ) : undefined
        }
      >
        <div className="toolbar">
        <input
          aria-label="关键字"
          placeholder="账户名称 / 账号 / 银行"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="收付用途"
          value={payUseFilter}
          onChange={(e) => {
            setPayUseFilter(e.target.value as PayUse | '');
            setPage(1);
          }}
        >
          <option value="">全部用途</option>
          <option value="RECEIVE">收款</option>
          <option value="PAY">付款</option>
          <option value="BOTH">收付两用</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          刷新
        </button>
        </div>

      {error ? (
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
      ) : null}

        <ProtoSection
          title="银行账户清单"
          meta={`共 ${total} 个`}
          lead={
            <>
              账号做了脱敏展示。收付用途决定这个账户能收还是能付——「收款」账户不能用来付款，混用会让流水对不上。
              <br />
              <strong>收付用途与开户支行是「能拆就拆、不能拆就空」</strong>：老表只有账户全称与简称，
              没有单独的支行列；收付用途字段（note）10 行全为 null，所以这两列大多显示「来源缺失」。
            </>
          }
        >
          <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>账户名称</th>
              <th>银行账号</th>
              <th>开户银行</th>
              <th>开户支行</th>
              <th>收付用途</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && !loading ? (
              <tr>
                <td colSpan={7}>暂无银行账户</td>
              </tr>
            ) : null}
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.accountName}</td>
                <td>{maskAccountNo(item.accountNo)}</td>
                <td>{item.bankName}</td>
                <td>{item.branchName || '来源缺失'}</td>
                <td>{PAY_USE_LABEL[item.payUse] ?? (item.payUse ? String(item.payUse) : '—')}</td>
                {/* 服务端回的是老系统状态原值（active 等），不在新枚举里就按原值显示，不吞成空白 */}
                <td>
                  {STATUS_LABEL[item.status as BankAccountStatus]
                    ?? RAW_STATUS_LABEL[String(item.status)]?.replace('启用', '启用')
                    ?? (item.status ? String(item.status) : '—')}
                </td>
                <td>
                  {item.status === 'PENDING' ? (
                    <button
                      type="button"
                      disabled={!BANK_ACCOUNT_WRITE_AVAILABLE}
                      title={BANK_ACCOUNT_WRITE_AVAILABLE ? undefined : BANK_ACCOUNT_WRITE_UNAVAILABLE}
                      onClick={() => void onActivate(item.id)}
                    >
                      {BANK_ACCOUNT_WRITE_AVAILABLE ? '激活验证' : '激活（后端未实现）'}
                    </button>
                  ) : (
                    <span>-</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
          </div>
        <div className="bank-account-page__pager">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            上一页
          </button>
          <span>
            {page} / {totalPages}（共 {total} 条）
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            下一页
          </button>
        </div>
        </ProtoSection>

        <ProtoSection title="新增银行账户" bleed={false} meta="名称 / 账号 / 开户行">
        {!BANK_ACCOUNT_WRITE_AVAILABLE && (
          <p className="source-missing-note" data-testid="bank-account-write-unavailable">
            {BANK_ACCOUNT_WRITE_UNAVAILABLE}
          </p>
        )}
        <form onSubmit={(e) => void onSubmit(e)}>
          <label>
            账户名称
            <input
              name="accountName"
              value={form.accountName}
              onChange={(e) => setForm({ ...form, accountName: e.target.value })}
            />
          </label>
          <label>
            银行账号
            <input
              name="accountNo"
              value={form.accountNo}
              onChange={(e) => setForm({ ...form, accountNo: e.target.value })}
            />
          </label>
          <label>
            开户银行
            <input
              name="bankName"
              value={form.bankName}
              onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            />
          </label>
          <label>
            开户支行
            <input
              name="branchName"
              value={form.branchName}
              onChange={(e) => setForm({ ...form, branchName: e.target.value })}
            />
          </label>
          <label>
            收付用途
            <select
              name="payUse"
              value={form.payUse}
              onChange={(e) => setForm({ ...form, payUse: e.target.value as PayUse })}
            >
              <option value="RECEIVE">收款</option>
              <option value="PAY">付款</option>
              <option value="BOTH">收付两用</option>
            </select>
          </label>
          {issues.length > 0 ? (
            <ul className="bank-account-page__issues">
              {issues.map((issue) => (
                <li key={issue.field}>{issue.message}</li>
              ))}
            </ul>
          ) : null}
          <button
            type="submit"
            disabled={!BANK_ACCOUNT_WRITE_AVAILABLE || submitting}
            title={BANK_ACCOUNT_WRITE_AVAILABLE ? undefined : BANK_ACCOUNT_WRITE_UNAVAILABLE}
          >
            {submitting ? '提交中…' : `提交${BANK_ACCOUNT_WRITE_AVAILABLE ? '' : '（后端未提供接口）'}`}
          </button>
        </form>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="2 条">
          <p>
            <strong>新账户要激活才算可用。</strong> 登记只是录入，激活验证（打款试卡或银行回执）之后才能用于收付。未激活的账户不参与自动匹配。
          </p>
          <p>
            <strong>收付用途不能混。</strong> 一个账户标「收款」就只能收；混用会让资金流水与应收应付对不上，月末对账时最费时间。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default BankAccountPage;
