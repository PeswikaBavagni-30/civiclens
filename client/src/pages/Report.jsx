import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { LocateFixed, Sparkles, ThumbsUp } from "lucide-react";
import api, { errorText, formData } from "../lib/api";
import { CATEGORIES, SEVERITIES } from "../lib/constants";
import { Select, StatusPill } from "../components/ui";
import LocationPicker from "../components/LocationPicker";

export default function Report() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const [f, setF] = useState({ title: "", description: "", category: "Sanitation", severity: "medium" });
  const [image, setImage] = useState(null);
  const [location, setLocation] = useState(null);
  const [ai, setAi] = useState(null);
  const [dups, setDups] = useState(null);
  const [busy, setBusy] = useState("");
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  const run = async (name, fn) => {
    setBusy(name);
    try { await fn(); } catch (e) { toast.error(errorText(e)); } finally { setBusy(""); }
  };
  const suggest = () => run("ai", async () => {
    const { data } = await api.post("/issues/triage", formData({ title: f.title, description: f.description, image }));
    setAi(data);
    setF((p) => ({ ...p, category: data.suggestion.category, severity: data.suggestion.severity }));
  });
  const gps = () => {
    const fail = () => toast.error(t("gpsFail"));
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition((p) => setLocation({ lat: p.coords.latitude, lng: p.coords.longitude }), fail, { enableHighAccuracy: true, timeout: 10000 });
  };
  const send = async () => {
    const { data } = await api.post("/issues", formData({ ...f, image, location: JSON.stringify(location), triageToken: ai?.triageToken }));
    toast.success(t("submitted"));
    nav(`/issues/${data.issue._id}`);
  };
  const submit = (e) => {
    e.preventDefault();
    if (!location) return toast.error(t("needPin"));
    run("send", async () => {
      if (!dups) {
        const { data } = await api.post("/issues/duplicates", { title: f.title, description: f.description, location });
        if (data.duplicates.length) return setDups(data.duplicates);
      }
      await send();
    });
  };
  const support = (id) => run("send", async () => {
    await api.post(`/issues/${id}/upvote`, { keep: true });
    nav(`/issues/${id}`);
  });
  const changed = (k) => (e) => { setDups(null); setAi(null); set(k)(e.target.value); };
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">{t("report")}</h1>
      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <label className="block"><span className="label">{t("title")}</span><input className="field" required minLength={5} maxLength={120} value={f.title} onChange={changed("title")} /></label>
          <label className="block"><span className="label">{t("description")}</span><textarea className="field" rows={4} required minLength={10} maxLength={2000} value={f.description} onChange={changed("description")} /></label>
          <label className="block"><span className="label">{t("photo")}</span><input className="field" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { setImage(e.target.files[0] || null); setAi(null); }} /></label>
          <div className="rounded-xl bg-leaf-50 p-4">
            <button type="button" className="btn-green" disabled={!!busy || f.description.trim().length < 10} onClick={suggest}><Sparkles size={18} aria-hidden />{busy === "ai" ? "…" : t("suggest")}</button>
            <p className="mt-2 text-xs">{t("aiNote")}</p>
            {ai && <p className="mt-2 text-sm" role="status"><b>{t("suggested")}: {t(`c_${ai.suggestion.category}`)}, {t(`v_${ai.suggestion.severity}`)}</b> ({Math.round(ai.suggestion.confidence * 100)}%). {ai.suggestion.reason}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select label={t("category")} value={f.category} onChange={set("category")} options={CATEGORIES} prefix="c_" />
            <Select label={t("severity")} value={f.severity} onChange={set("severity")} options={SEVERITIES} prefix="v_" />
          </div>
        </div>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="label mb-0">{t("location")}</span><button type="button" className="btn-light py-1 text-sm" onClick={gps}><LocateFixed size={16} aria-hidden />{t("useGps")}</button></div>
          <LocationPicker value={location} onChange={(l) => { setLocation(l); setDups(null); }} />
          <p className="text-sm">{location ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}` : t("pinHint")}</p>
          {dups && (
            <section className="rounded-xl border-2 border-peacock-500 p-4" role="alert">
              <h2 className="font-bold">{t("dupTitle")}</h2><p className="mb-3 text-sm">{t("dupText")}</p>
              {dups.map((d) => (
                <div key={d._id} className="flex flex-wrap items-center gap-2 border-t border-peacock-100 py-2">
                  <Link className="min-w-0 flex-1 underline" to={`/issues/${d._id}`} target="_blank">{d.title}</Link>
                  <StatusPill status={d.status} />{d.similarity != null && <span className="text-xs">{d.similarity}% {t("match")}</span>}
                  {!d.mine && <button type="button" className="btn-green py-1 text-sm" disabled={!!busy} onClick={() => support(d._id)}><ThumbsUp size={14} aria-hidden />{t("support")}</button>}
                </div>
              ))}
            </section>
          )}
          <button className="btn w-full" disabled={!!busy}>{t(dups ? "submitAnyway" : "submit")}</button>
        </div>
      </form>
    </>
  );
}
