import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { CENTER } from "../lib/constants";
export const pinIcon = (color) => L.divIcon({ className: "", html: `<div class="pin" style="width:22px;height:22px;background:${color}"></div>`, iconSize: [22, 22], iconAnchor: [11, 26], popupAnchor: [0, -24] });
export const TILES = { url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' };
const icon = pinIcon("#0b8457");
function Inner({ value, onChange }) {
  const map = useMap();
  useMapEvents({ click: (e) => onChange({ lat: e.latlng.lat, lng: e.latlng.wrap().lng }) });
  useEffect(() => { if (value && !map.getBounds().contains(value)) map.setView(value, 16); }, [value, map]);
  return value && <Marker position={value} draggable icon={icon} eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng().wrap(); onChange({ lat: p.lat, lng: p.lng }); } }} />;
}
export default function LocationPicker(props) {
  return <MapContainer center={CENTER} zoom={13} className="h-72 rounded-xl border border-peacock-200"><TileLayer {...TILES} /><Inner {...props} /></MapContainer>;
}
