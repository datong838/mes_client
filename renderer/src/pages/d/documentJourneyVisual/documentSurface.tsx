// @ts-nocheck — 视觉稿移植（九十五节）
import React from "react";
import "./documentSurface.css";

const toneClass = (value) => (value ? ` is-${value}` : "");

export function DocumentSurface({ eyebrow, title, lead, meta = [], summary = [], actions, back, children }) {
  return (
    <main className="ds-page">
      <header className="ds-head">
        <div className="ds-head-main">
          <p className="ds-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          {lead ? <p className="ds-lead">{lead}</p> : null}
          {meta.length ? (
            <ul className="ds-meta">
              {meta.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="ds-head-side">
          {back ? (
            <a className="ds-back" href={back.href}>
              {back.label}
            </a>
          ) : null}
          {actions}
        </div>
      </header>
      {summary.length ? (
        <section className="ds-summary" aria-label="当前对象概况">
          {summary.map((item) => (
            <div key={item.label} className={toneClass(item.tone)}>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              {item.note ? <small>{item.note}</small> : null}
            </div>
          ))}
        </section>
      ) : null}
      <div className="ds-body">{children}</div>
    </main>
  );
}

export function DocumentSplit({ main, side }) {
  return (
    <div className="ds-split">
      <div className="ds-main">{main}</div>
      <div className="ds-side">{side}</div>
    </div>
  );
}

export function DocumentQueue({ title, note, rows, value, onChange, columns = ["单号", "对象", "数量 / 读数", "责任岗", "状态"], footer }) {
  return (
    <section className="ds-card">
      <header className="ds-card-head">
        <div>
          <h2>{title}</h2>
          {note ? <p>{note}</p> : null}
        </div>
        <span className="ds-count">{rows.length} 项</span>
      </header>
      <div className="ds-table">
        <div className="ds-tr ds-th" aria-hidden="true">
          {columns.map((column) => (
            <span key={column}>{column}</span>
          ))}
        </div>
        {rows.map((row) => (
          <button type="button" key={row.id} className={`ds-tr${value === row.id ? " is-active" : ""}`} aria-pressed={value === row.id} onClick={() => onChange && onChange(row.id)}>
            <span className="ds-no" data-label="单号">{row.no}</span>
            <span className="ds-name" data-label="对象">
              <strong>{row.name}</strong>
              {row.note ? <small>{row.note}</small> : null}
            </span>
            <span className="ds-amount" data-label="数量">
              {row.amount}
              {row.amountNote ? <small>{row.amountNote}</small> : null}
            </span>
            <span className="ds-owner" data-label="责任岗">{row.owner}</span>
            <span className={`ds-state${toneClass(row.tone)}`} data-label="状态">{row.status}</span>
          </button>
        ))}
      </div>
      {footer ? <p className="ds-card-note">{footer}</p> : null}
    </section>
  );
}

export function DocumentPanel({ title, note, aside, children, footer }) {
  return (
    <section className="ds-card">
      <header className="ds-card-head">
        <div>
          <h2>{title}</h2>
          {note ? <p>{note}</p> : null}
        </div>
        {aside}
      </header>
      <div className="ds-card-body">{children}</div>
      {footer ? <div className="ds-card-foot">{footer}</div> : null}
    </section>
  );
}

export function DocumentFields({ items, values, onChange }) {
  return (
    <div className="ds-fields">
      {items.map((field) => {
        const id = `ds-${field.key}`;
        const common = {
          id,
          value: values[field.key] === undefined ? "" : values[field.key],
          onChange: (event) => onChange && onChange(field.key, event.target.value),
        };
        return (
          <label className={`ds-field${field.wide ? " is-wide" : ""}`} key={field.key} htmlFor={id}>
            <span>
              {field.label}
              {field.unit ? <em>{field.unit}</em> : null}
            </span>
            {field.type === "textarea" ? (
              <textarea rows={field.rows || 3} placeholder={field.placeholder} {...common} />
            ) : field.type === "select" ? (
              <select {...common}>
                {(field.options || []).map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            ) : (
              <input type={field.type || "text"} placeholder={field.placeholder} {...common} />
            )}
            {field.hint ? <small>{field.hint}</small> : null}
          </label>
        );
      })}
    </div>
  );
}

export function DocumentPreview({ title = "预览", rows = [], note, tone, empty, children }) {
  const filled = children || rows.length;
  return (
    <div className={`ds-preview${toneClass(tone)}`}>
      <strong>{title}</strong>
      {filled ? (
        <>
          {rows.length ? (
            <dl>
              {rows.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {children}
          {note ? <p className="ds-preview-note">{note}</p> : null}
        </>
      ) : (
        <p className="ds-preview-empty">{empty || "尚无可预览内容。"}</p>
      )}
    </div>
  );
}

export function DocumentNotices({ title = "例外与结果", note = "以下情形各自独立判定，不能用前一步的结果替代。", items = [] }) {
  return (
    <section className="ds-card">
      <header className="ds-card-head">
        <div>
          <h2>{title}</h2>
          <p>{note}</p>
        </div>
      </header>
      <ul className="ds-notices">
        {items.map((item) => (
          <li key={item.title} className={`ds-notice${toneClass(item.tone)}`}>
            <strong>{item.title}</strong>
            <p>{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DocumentFacts({ rows }) {
  return (
    <dl className="ds-facts">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DocumentActions({ children }) {
  return <div className="ds-actions">{children}</div>;
}
