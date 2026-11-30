import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { AlertTriangle, ThumbsUp } from "lucide-react";
import { imageUrl } from "../lib/api";
import { DONE } from "../lib/constants";

export function Logo({ light }) {
  return (
    <span className={`flex items-center gap-2 text-xl font-bold ${light ? "text-white" : "text-peacock-800"}`}>
      <img src="/favicon.svg" alt="" className="h-8 w-8" />CivicLens
    </span>
  );
}
export function StatusPill({ status }) {
  const { t } = useTranslation();
  const tone = DONE.includes(status) ? "bg-leaf-100 text-leaf-700" : ["rejected", "reopened"].includes(status)
    ? "bg-white text-peacock-900 ring-1 ring-peacock-200" : "bg-peacock-100 text-peacock-800";
  return <span className={`pill ${tone}`}>{t(`s_${status}`)}</span>;
}
export function SeverityPill({ severity }) {
  const { t } = useTranslation();
  const tone = { critical: "bg-peacock-900 text-white", high: "bg-peacock-700 text-white", medium: "bg-peacock-50 text-peacock-800", low: "bg-leaf-50 text-leaf-700" }[severity];
  return <span className={`pill ${tone}`}>{t(`v_${severity}`)}</span>;
}
export function Stat({ label, value, green }) {
  return (
    <div className="card">
      <p className="text-sm text-peacock-700">{label}</p>
      <p className={`mt-1 text-3xl font-bold tabular-nums ${green ? "text-leaf-600" : "text-peacock-700"}`}>{value}</p>
    </div>
  );
}
export function State({ loading, error, empty, reload }) {
  const { t } = useTranslation();
  if (error) return <div className="card text-center" role="alert"><p className="mb-3">{t("loadFail")}</p><button className="btn-light" onClick={reload}>{t("retry")}</button></div>;
  if (loading) return <div className="space-y-3" aria-busy="true">{[1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-peacock-50" />)}</div>;
  if (empty) return <p className="card text-center text-peacock-700">{t("none")}</p>;
  return null;
}
export function IssueCard({ issue }) {
  const { t, i18n } = useTranslation();
  return (
    <Link to={`/issues/${issue._id}`} className="card flex gap-4 transition hover:border-peacock-500">
      {issue.image && <img src={imageUrl(issue.image)} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-lg object-cover" />}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={issue.status} /><SeverityPill severity={issue.severity} />
          {issue.overdue && <span className="pill bg-peacock-900 text-white"><AlertTriangle size={12} aria-hidden />{t("overdue")}</span>}
        </div>
        <h3 className="mt-2 break-words font-semibold">{issue.title}</h3>
        <p className="line-clamp-2 break-words text-sm text-peacock-800">{issue.description}</p>
        <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-peacock-700">
          <span>{t(`c_${issue.category}`)}</span><span>{new Date(issue.createdAt).toLocaleDateString(i18n.language)}</span>
          <span className="inline-flex items-center gap-1"><ThumbsUp size={12} aria-label={t("support")} />{issue.upvotes}</span>
        </p>
      </div>
    </Link>
  );
}
export function Select({ label, value, onChange, options, prefix, any }) {
  const { t } = useTranslation();
  return (
    <label className="block"><span className="label">{label}</span>
      <select className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        {any && <option value="">{t("all")}</option>}
        {options.map((o) => <option key={o} value={o}>{t(`${prefix}${o}`)}</option>)}
      </select>
    </label>
  );
}
