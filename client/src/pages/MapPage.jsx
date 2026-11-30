import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import Supercluster from "supercluster";
import { useApi } from "../lib/auth";
import { CENTER, DONE } from "../lib/constants";
import { pinIcon, TILES } from "../components/LocationPicker";
import { State, StatusPill } from "../components/ui";
const OPEN = pinIcon("#007a96"), FIXED = pinIcon("#0b8457");
const clusterIcon = (n) => L.divIcon({ className: "", html: `<div class="cluster" style="width:40px;height:40px">${n}</div>`, iconSize: [40, 40] });

function Pins({ issues }) {
  const [view, setView] = useState(null);
  const read = (m) => { const b = m.getBounds(); setView({ z: Math.round(m.getZoom()), b: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()] }); };
  const map = useMapEvents({ moveend: () => read(map) });
  useEffect(() => read(map), [map]);
  const index = useMemo(() => new Supercluster({ radius: 60, maxZoom: 17 }).load(issues.map((i) => ({ type: "Feature", properties: { issue: i }, geometry: { type: "Point", coordinates: [i.location.lng, i.location.lat] } }))), [issues]);
  if (!view) return null;
  return index.getClusters(view.b, view.z).map((c) => {
    const [lng, lat] = c.geometry.coordinates;
    if (c.properties.cluster) return <Marker key={`c${c.id}`} position={[lat, lng]} icon={clusterIcon(c.properties.point_count)} eventHandlers={{ click: () => map.setView([lat, lng], Math.min(index.getClusterExpansionZoom(c.id), 18)) }} />;
    const i = c.properties.issue;
    return <Marker key={i._id} position={[lat, lng]} icon={DONE.includes(i.status) ? FIXED : OPEN}><Popup><b>{i.title}</b><br /><StatusPill status={i.status} /><br /><Link to={`/issues/${i._id}`}>→</Link></Popup></Marker>;
  });
}
function Heat({ issues }) {
  const map = useMap();
  useEffect(() => {
    let layer, on = true;
    import("leaflet.heat").then(({ HeatLayer }) => {
      if (on) layer = new HeatLayer(issues.filter((i) => !DONE.includes(i.status)).map((i) => [i.location.lat, i.location.lng, 1]), { radius: 30, gradient: { 0.2: "#a9dce6", 0.5: "#34c48b", 0.8: "#007a96", 1: "#003a4a" } }).addTo(map);
    });
    return () => { on = false; layer?.remove(); };
  }, [map, issues]);
  return null;
}
export default function MapPage() {
  const { t } = useTranslation();
  const r = useApi("/issues/map");
  const [mode, setMode] = useState("pins");
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">{t("map")}</h1>
        <div className="flex gap-2">{["pins", "heat"].map((m) => <button key={m} aria-pressed={mode === m} className={mode === m ? "btn" : "btn-light"} onClick={() => setMode(m)}>{t(m)}</button>)}</div></div>
      {r.data ? <MapContainer center={CENTER} zoom={12} className="h-[70vh] rounded-xl border border-peacock-200"><TileLayer {...TILES} />{mode === "pins" ? <Pins issues={r.data.issues} /> : <Heat issues={r.data.issues} />}</MapContainer> : <State {...r} />}
      <p className="mt-3 flex gap-5 text-sm"><span><i className="mr-1 inline-block h-3 w-3 rounded-full bg-peacock-600" />{t("open")}</span><span><i className="mr-1 inline-block h-3 w-3 rounded-full bg-leaf-600" />{t("resolved")}</span></p>
    </>
  );
}
