import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useApi } from "../lib/auth";
import { CATEGORIES, SEVERITIES, STATUSES } from "../lib/constants";
import { IssueCard, Select, State } from "../components/ui";

export default function Issues({ path, heading, initialSort = "newest" }) {
  const { t } = useTranslation();
  const [f, setF] = useState({ status: "", category: "", severity: "", sort: initialSort, overdue: "", q: "", page: 1 });
  const [text, setText] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setF((p) => (p.q === text ? p : { ...p, q: text, page: 1 })), 300);
    return () => clearTimeout(id);
  }, [text]);
  const set = (k) => (v) => setF({ ...f, [k]: v, page: 1 });
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v !== ""));
  const r = useApi(`${path}?${qs}`);
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">{t(heading)}</h1>
      <div className="mb-5 grid grid-cols-2 gap-3 rounded-xl bg-peacock-50 p-4 lg:grid-cols-5">
        <label className="col-span-2 block lg:col-span-1"><span className="label">{t("search")}</span><input className="field" type="search" maxLength={100} value={text} onChange={(e) => setText(e.target.value)} /></label>
        <Select label={t("status")} value={f.status} onChange={set("status")} options={["open", ...STATUSES]} prefix="s_" any />
        <Select label={t("category")} value={f.category} onChange={set("category")} options={CATEGORIES} prefix="c_" any />
        <Select label={t("severity")} value={f.severity} onChange={set("severity")} options={SEVERITIES} prefix="v_" any />
        <label className="block"><span className="label">{t("sortBy")}</span>
          <select className="field" value={f.sort} onChange={(e) => set("sort")(e.target.value)}>{["newest", "upvotes", "due"].map((o) => <option key={o} value={o}>{t(o)}</option>)}</select></label>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={!!f.overdue} onChange={(e) => set("overdue")(e.target.checked ? "true" : "")} />{t("overdue")}</label>
      </div>
      <State {...r} empty={!r.data?.issues.length} />
      {!r.loading && <div className="space-y-3">{r.data?.issues.map((i) => <IssueCard key={i._id} issue={i} />)}</div>}
      {r.data?.pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button className="btn-light" disabled={f.page <= 1} onClick={() => setF({ ...f, page: f.page - 1 })}>{t("prev")}</button>
          <span className="tabular-nums">{f.page} / {r.data.pages}</span>
          <button className="btn-light" disabled={f.page >= r.data.pages} onClick={() => setF({ ...f, page: f.page + 1 })}>{t("next")}</button>
        </div>
      )}
    </>
  );
}
