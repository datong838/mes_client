// @ts-nocheck — 视觉稿移植（九十五节）
import React from "react";
import "./equipmentSurface.css";

const toneClass = (value) => (value ? ` is-${value}` : "");

export function WorkSurface({ eyebrow, title, lead, meta = [], summary = [], actions, narrow, split = false, back = { href: "#workbench", label: "返回我的工作" }, children }) {
  return (
    <main className={`pw-page${narrow ? " is-narrow" : ""}`}>
      <header className="pw-head">
        <div className="pw-head-main">
          <p className="pw-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          {lead ? <p className="pw-lead">{lead}</p> : null}
          {meta.length ? <ul className="pw-meta">{meta.map((item) => <li key={item}>{item}</li>)}</ul> : null}
        </div>
        <div className="pw-head-side">
          {back ? <a className="pw-back" href={back.href}>{back.label}</a> : null}
          {actions}
        </div>
      </header>
      {summary.length ? (
        <section className="pw-summary" aria-label="当前对象概况">
          {summary.map((item) => (
            <div key={item.label} className={toneClass(item.tone)}>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              {item.note ? <small>{item.note}</small> : null}
            </div>
          ))}
        </section>
      ) : null}
      <div className={`pw-body${split ? " is-split" : ""}`}>{children}</div>
    </main>
  );
}

export function Split({ main, side }) {
  return (
    <div className="pw-split">
      <div className="pw-main">{main}</div>
      <div className="pw-side">{side}</div>
    </div>
  );
}

export function Queue({ title, note, count, rows, value, onChange, columns = ["单号", "对象", "数量 / 读数", "责任岗", "状态"], footer, fold = false }) {
  const Wrap = fold ? "details" : "section", Head = fold ? "summary" : "header";
  return (
    <Wrap className="pw-card" {...(fold ? {} : {})}>
      <Head className="pw-card-head">
        <div>
          <h2>{title}</h2>
          {note ? <p>{note}</p> : null}
        </div>
        <span className="pw-count">{count || `${rows.length} 项`}</span>
      </Head>
      <div className="pw-table">
        <div className="pw-tr pw-th" aria-hidden="true">{columns.map((column) => <span key={column}>{column}</span>)}</div>
        {rows.map((row) => (
          <button type="button" key={row.id} className={`pw-tr${value === row.id ? " is-active" : ""}`} aria-pressed={value === row.id} onClick={() => onChange && onChange(row.id)}>
            <span className="pw-no" data-label="单号">{row.no}</span>
            <span className="pw-name" data-label="对象"><strong>{row.name}</strong>{row.note ? <small>{row.note}</small> : null}</span>
            <span className="pw-amount" data-label="数量">{row.amount}{row.amountNote ? <small>{row.amountNote}</small> : null}</span>
            <span className="pw-owner" data-label="责任岗">{row.owner}</span>
            <span className={`pw-state${toneClass(row.tone)}`} data-label="状态">{row.status}</span>
          </button>
        ))}
      </div>
      {footer ? <p className="pw-card-note">{footer}</p> : null}
    </Wrap>
  );
}

export function Panel({ title, note, aside, children, footer, id }) {
  return (
    <section className="pw-card" id={id}>
      <header className="pw-card-head">
        <div>
          <h2>{title}</h2>
          {note ? <p>{note}</p> : null}
        </div>
        {aside}
      </header>
      <div className="pw-card-body">{children}</div>
      {footer ? <div className="pw-card-foot">{footer}</div> : null}
    </section>
  );
}

export function Fields({ items, values, onChange, disabled }) {
  return (
    <div className="pw-fields">
      {items.map((field) => {
        if (field.type === "note") return <p className="pw-field-note" key={field.key}>{field.label}</p>;
        const id = `pw-${field.key}`;
        const common = { id, value: values[field.key] === undefined ? "" : values[field.key], disabled: disabled || field.readOnly, onChange: (event) => onChange && onChange(field.key, event.target.value) };
        return (
          <label className={`pw-field${field.wide ? " is-wide" : ""}`} key={field.key} htmlFor={id}>
            <span>{field.label}{field.unit ? <em>{field.unit}</em> : null}</span>
            {field.type === "textarea"
              ? <textarea rows={field.rows || 3} placeholder={field.placeholder} {...common} />
              : field.type === "select"
                ? <select {...common}>{(field.options || []).map((option) => <option key={option} value={option}>{option}</option>)}</select>
                : <input type={field.type || "text"} inputMode={field.type === "number" ? "decimal" : undefined} placeholder={field.placeholder} {...common} />}
            {field.hint ? <small>{field.hint}</small> : null}
          </label>
        );
      })}
    </div>
  );
}

export function PreviewBlock({ title = "预览", rows = [], note, tone, empty, children }) {
  const filled = children || rows.length;
  return (
    <div className={`pw-preview${toneClass(tone)}`}>
      <strong>{title}</strong>
      {filled ? (
        <>
          {rows.length ? <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : null}
          {children}
          {note ? <p className="pw-preview-note">{note}</p> : null}
        </>
      ) : <p className="pw-preview-empty">{empty || "尚无可预览内容。"}</p>}
    </div>
  );
}

export function Notices({ title = "例外与结果", note = "以下情形各自独立判定，不能用前一步的结果替代。", items = [] }) {
  return (
    <section className="pw-card">
      <header className="pw-card-head">
        <div>
          <h2>{title}</h2>
          <p>{note}</p>
        </div>
      </header>
      <ul className="pw-notices">
        {items.map((item) => (
          <li key={item.title} className={`pw-notice${toneClass(item.tone)}`}>
            <strong>{item.title}</strong>
            <p>{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Facts({ rows }) {
  return <dl className="pw-facts">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

export function Actions({ children }) {
  return <div className="pw-actions">{children}</div>;
}
