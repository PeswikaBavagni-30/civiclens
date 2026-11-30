import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { ArrowLeft, ThumbsUp } from "lucide-react";
import api, { errorText, formData, imageUrl } from "../lib/api";
import { useApi, useAuth } from "../lib/auth";
import { SEVERITIES } from "../lib/constants";
import { Select, SeverityPill, State, StatusPill } from "../components/ui";

function AssignForm({ issue, act }) {
  const { t } = useTranslation();
  const r = useApi("/users/officers");
  const [officerId, setId] = useState("");
  const list = r.data?.officers.filter((o) => o.department === issue.category) || [];
  return (
    <div className="flex flex-wrap gap-2">
      <select aria-label={t("chooseOfficer")} className="field flex-1" value={officerId} onChange={(e) => setId(e.target.value)}>
        <option value="">{t("chooseOfficer")}</option>{list.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
      </select>
      <button className="btn" disabled={!officerId} onClick={() => act(() => api.put(`/issues/${issue._id}/assign`, { officerId }))}>{t("assign")}</button>
    </div>
  );
}
function StaffActions({ issue, user, act, busy }) {
  const { t } = useTranslation();
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState(null);
  const [severity, setSeverity] = useState(issue.severity);
  const admin = user.role === "admin";
  const mine = admin || issue.assignedToMe;
  const move = (status, extra) => act(() => api.put(`/issues/${issue._id}/status`, formData({ status, note, ...extra })));
  const s = issue.status;
  const canAssign = admin && ["verified", "assigned", "in_progress", "reopened"].includes(s);
  const canStart = mine && issue.assignee && ["assigned", "reopened"].includes(s);
  const canResolve = mine && s === "in_progress";
  const canReject = admin && ["submitted", "verified"].includes(s);
  if (!(canAssign || canStart || canResolve || canReject)) return null;
  return (
    <section className="card space-y-3 bg-peacock-50">
      <h2 className="font-bold">{t("actions")}</h2>
      <label className="block"><span className="label">{t("note")}</span><input className="field" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      {canAssign && <AssignForm issue={issue} act={act} />}
      {admin && s === "submitted" && <Select label={t("severity")} value={severity} onChange={setSeverity} options={SEVERITIES} prefix="v_" />}
      {canResolve && <label className="block"><span className="label">{t("proof")}</span><input className="field" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files[0] || null)} /></label>}
      <div className="flex flex-wrap gap-2">
        {admin && s === "submitted" && <button className="btn-green" disabled={busy} onClick={() => move("verified", { severity })}>{t("verify")}</button>}
        {canStart && <button className="btn" disabled={busy} onClick={() => move("in_progress")}>{t("start")}</button>}
        {canResolve && <button className="btn-green" disabled={busy || !photo} onClick={() => move("resolved", { image: photo })}>{t("resolve")}</button>}
        {canReject && <button className="btn-light" disabled={busy || !note.trim()} onClick={() => move("rejected")}>{t("reject")}</button>}
      </div>
    </section>
  );
}
function Feedback({ issue, act, busy }) {
  const { t } = useTranslation();
  const [note, setNote] = useState("");
  const send = (action) => act(() => api.post(`/issues/${issue._id}/feedback`, { action, note: note || undefined }));
  return (
    <section className="card space-y-3 bg-leaf-50">
      <h2 className="font-bold">{t("isFixed")}</h2>
      <label className="block"><span className="label">{t("note")}</span><input className="field" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <div className="flex flex-wrap gap-2"><button className="btn-green" disabled={busy} onClick={() => send("confirm")}>{t("confirm")}</button>
        <button className="btn-light" disabled={busy || !note.trim()} onClick={() => send("reopen")}>{t("reopen")}</button></div>
    </section>
  );
}
export default function IssueDetail() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const nav = useNavigate();
  const r = useApi(`/issues/${id}`);
  const [busy, setBusy] = useState(false);
  const act = async (fn) => {
    setBusy(true);
    try { await fn(); toast.success(t("saved")); } catch (e) { toast.error(errorText(e)); } finally { setBusy(false); r.reload(); }
  };
  if (r.loading || !r.data) return <State {...r} />;
  const { issue, timeline } = r.data;
  const date = (d) => new Date(d).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" });
  const { lat, lng } = issue.location;
  const facts = [["category", t(`c_${issue.category}`)], ["due", issue.dueAt && date(issue.dueAt)], ["reporter", issue.reporter], ["assignee", issue.assignee]];
  return (
    <>
      <button className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-peacock-700" onClick={() => nav(-1)}><ArrowLeft size={16} aria-hidden />{t("back")}</button>
      <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap gap-2"><StatusPill status={issue.status} /><SeverityPill severity={issue.severity} />
            {issue.overdue && <span className="pill bg-peacock-900 text-white">{t("overdue")}</span>}
            {issue.escalated && <span className="pill bg-peacock-800 text-white">{t("escalated")}</span>}</div>
          <h1 className="break-words text-2xl font-bold">{issue.title}</h1>
          <p className="whitespace-pre-wrap break-words">{issue.description}</p>
          {(issue.image || issue.resolvedImage) && <div className="grid gap-4 sm:grid-cols-2">
            {[["before", issue.image], ["after", issue.resolvedImage]].map(([k, src]) => src && <figure key={k}><img src={imageUrl(src)} alt={`${t(k)}: ${issue.title}`} className="max-h-80 w-full rounded-xl object-cover" /><figcaption className="mt-1 text-sm">{t(k)}</figcaption></figure>)}
          </div>}
          <dl className="grid gap-3 sm:grid-cols-2">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-sm text-peacock-700">{t(k)}</dt><dd className="font-semibold">{v}</dd></div>)}
            <div><dt className="text-sm text-peacock-700">{t("location")}</dt><dd><a className="font-semibold underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`}>{lat.toFixed(5)}, {lng.toFixed(5)}</a></dd></div></dl>
          {user.role === "user" && !issue.mine && <button className={issue.upvoted ? "btn-green" : "btn-light"} aria-pressed={issue.upvoted} disabled={busy} onClick={() => act(() => api.post(`/issues/${id}/upvote`, {}))}><ThumbsUp size={16} aria-hidden />{t(issue.upvoted ? "supported" : "support")} · {issue.upvotes}</button>}
        </div>
        <div className="space-y-5">
          {user.role !== "user" && <StaffActions key={issue.status} issue={issue} user={user} act={act} busy={busy} />}
          {issue.mine && issue.status === "resolved" && <Feedback issue={issue} act={act} busy={busy} />}
          <section className="card"><h2 className="mb-4 font-bold">{t("timeline")}</h2>
            <ol className="space-y-4 border-l-2 border-leaf-400 pl-4">{timeline.map((e) => (
              <li key={e.id}><p className="font-semibold">{e.to ? t(`s_${e.to}`) : t("escalated")}</p>
                <p className="text-xs text-peacock-700">{date(e.at)} · {e.actor || t(`r_${e.role}`)}</p>{e.note && <p className="mt-1 break-words text-sm">{e.note}</p>}</li>))}</ol>
          </section>
        </div>
      </div>
    </>
  );
}
