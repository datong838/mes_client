// @ts-nocheck — 视觉稿移植（八十八节）
import React from "react";
import "./platformSurface.css";

const toneClass = (value) => (value ? ` is-${value}` : "");

/* P21 平台治理（文控 / 知识 / 主资料 / 权限 / 终端）共享表层：
   为各复杂工作区补“首屏待办 + 例外与结果”两层，结构与 ds- / pw- / ms- 保持一致。 */

export function PlatformTodo({ title = "当前待办", note, rows = [], value, onChange, columns = ["编号", "对象与依据", "数量 / 读数 / 金额", "责任岗", "状态"], footer, empty = "当前没有待办事项。", fold = false, dense = false }) {
  const Wrap = fold ? "details" : "section", Head = fold ? "summary" : "header";
  return (
    <Wrap className={`pf-card pf-todo${dense ? " is-dense" : ""}`} aria-label={title}>
      <Head className="pf-card-head">
        <div>
          <h2>{title}</h2>
          {note ? <p>{note}</p> : null}
        </div>
        <span className="pf-count">{rows.length} 项</span>
      </Head>
      {rows.length ? (
        <div className="pf-table">
          <div className="pf-tr pf-th" aria-hidden="true">
            {columns.map((column) => (
              <span key={column}>{column}</span>
            ))}
          </div>
          {rows.map((row) => (
            <button type="button" key={row.id} className={`pf-tr${value === row.id ? " is-active" : ""}`} aria-pressed={value === row.id} onClick={() => onChange && onChange(row.id)}>
              <span className="pf-no" data-label="编号">{row.no}</span>
              <span className="pf-name" data-label="对象">
                <strong>{row.name}</strong>
                {row.note ? <small>{row.note}</small> : null}
              </span>
              <span className="pf-amount" data-label="数量">
                {row.amount}
                {row.amountNote ? <small>{row.amountNote}</small> : null}
              </span>
              <span className="pf-owner" data-label="责任岗">{row.owner}</span>
              <span className={`pf-state${toneClass(row.tone)}`} data-label="状态">{row.status}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="pf-empty">{empty}</p>
      )}
      {footer ? <p className="pf-card-note">{footer}</p> : null}
    </Wrap>
  );
}

export function PlatformExceptions({ title = "例外与结果", note = "以下情形各自独立判定，不能用前一步的结果替代。", items = [] }) {
  return (
    <section className="pf-card pf-exceptions" aria-label={title}>
      <header className="pf-card-head">
        <div>
          <h2>{title}</h2>
          <p>{note}</p>
        </div>
      </header>
      <ul className="pf-notices">
        {items.map((item) => (
          <li key={item.title} className={`pf-notice${toneClass(item.tone)}`}>
            <strong>{item.title}</strong>
            <p>{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
