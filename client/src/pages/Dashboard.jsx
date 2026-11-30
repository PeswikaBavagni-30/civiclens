import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { PlusCircle } from "lucide-react";
import { useApi } from "../lib/auth";
import { IssueCard, Stat, State } from "../components/ui";

export default function Dashboard({ admin }) {
  const { t } = useTranslation();
  const stats = useApi(admin ? "/analytics" : "/analytics/overview");
  const list = useApi("/issues?limit=5");
  const s = stats.data;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t("dashboard")}</h1>
        {!admin && <Link to="/report" className="btn-green"><PlusCircle size={18} aria-hidden />{t("report")}</Link>}
      </div>
      <div className={`mb-8 grid grid-cols-2 gap-4 ${admin ? "lg:grid-cols-4" : "sm:grid-cols-3"}`}>
        <Stat label={t("total")} value={s?.total ?? "–"} /><Stat label={t("open")} value={s?.open ?? "–"} />
        <Stat label={t("resolved")} value={s?.resolved ?? "–"} green />
        {admin && <Stat label={t("overdue")} value={s?.overdue ?? "–"} />}
      </div>
      <h2 className="mb-3 text-lg font-semibold">{t("recent")}</h2>
      <State {...list} empty={!list.data?.issues.length} />
      <div className="space-y-3">{list.data?.issues.map((i) => <IssueCard key={i._id} issue={i} />)}</div>
    </>
  );
}
