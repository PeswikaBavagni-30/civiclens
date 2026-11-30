import { useTranslation } from "react-i18next";
import { Bar, Line } from "react-chartjs-2";
import { BarElement, CategoryScale, Chart, Legend, LinearScale, LineElement, PointElement, Tooltip } from "chart.js";
import { useApi } from "../lib/auth";
import { Stat, State } from "../components/ui";
Chart.register(BarElement, CategoryScale, Legend, LinearScale, LineElement, PointElement, Tooltip);
const BLUE = "#00627a", GREEN = "#0b8457";
const opts = (legend) => ({ maintainAspectRatio: false, interaction: { mode: "index", intersect: false }, plugins: { legend: { display: !!legend, position: "bottom" } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#d5eef3" } }, x: { grid: { display: false } } } });
const hbar = { ...opts(), indexAxis: "y", scales: { x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#d5eef3" } }, y: { grid: { display: false } } } };

export default function Analytics() {
  const { t } = useTranslation();
  const r = useApi("/analytics");
  const d = r.data;
  if (!d) return <State {...r} />;
  const bars = (rows, label, key, color) => ({ labels: rows.map((x) => t(label(x._id))), datasets: [{ data: rows.map((x) => x[key]), backgroundColor: color, borderRadius: 4, maxBarThickness: 28 }] });
  const line = (key, label, color, dash) => ({ label, data: d.trend.map((x) => x[key]), borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, borderDash: dash });
  const charts = [
    ["trend", <Line key="t" options={opts(true)} data={{ labels: d.trend.map((x) => x.date.slice(5)), datasets: [line("created", t("s_submitted"), BLUE), line("resolved", t("s_resolved"), GREEN, [6, 4])] }} />],
    ["byStatus", <Bar key="s" options={hbar} data={bars(d.byStatus, (x) => `s_${x}`, "count", BLUE)} />],
    ["byCat", <Bar key="c" options={hbar} data={bars(d.byCategory, (x) => `c_${x}`, "count", BLUE)} />],
    ["fixByCat", <Bar key="f" options={hbar} data={bars(d.resolution, (x) => `c_${x}`, "hours", GREEN)} />],
  ];
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">{t("analytics")}</h1>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label={t("open")} value={d.open} /><Stat label={t("overdue")} value={d.overdue} />
        <Stat label={t("avgTime")} value={d.avgResolutionHours == null ? "–" : `${d.avgResolutionHours.toFixed(1)} ${t("hours")}`} green />
        <Stat label={t("breach")} value={d.breachRate == null ? "–" : `${Math.round(d.breachRate * 100)}%`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">{charts.map(([k, c]) => <section key={k} className="card min-w-0"><h2 className="mb-3 font-semibold">{t(k)}</h2><div className="relative h-64">{c}</div></section>)}</div>
      {d.ai.map((a) => <p key={a._id} className="mt-5">{t("aiAgree")} ({a._id}): <b>{a.agreed}/{a.count}</b></p>)}
    </>
  );
}
