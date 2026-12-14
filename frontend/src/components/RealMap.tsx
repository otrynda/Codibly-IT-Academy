import { Component, useEffect, type ReactNode } from "react";
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";

import "leaflet/dist/leaflet.css";
import type { Charger } from "../api";
import { chargerLabel, useLang } from "../i18n";

type Props = {
  chargers: Charger[];
  coords: Record<number, [number, number]>;
  selected: number;
  onSelect: (id: number) => void;
  from: [number, number] | null;
};

function FitView({ from, to }: { from: [number, number] | null; to: [number, number] | undefined }) {
  const map = useMap();
  useEffect(() => {
    if (from && to) map.fitBounds([from, to], { padding: [50, 50], maxZoom: 12 });
  }, [from, to, map]);
  return null;
}

function pinIcon(letter: string, active: boolean) {
  return L.divIcon({
    className: "",
    html: `<span class="pin${active ? " active" : ""}">${letter}</span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -11],
  });
}

function MapInner({ chargers, coords, selected, onSelect, from }: Props) {
  const { lang } = useLang();
  const target = coords[selected];
  return (
    <MapContainer
      bounds={Object.values(coords)}
      boundsOptions={{ padding: [30, 30] }}
      maxBounds={[[48.5, -11], [61.5, 4]]}
      maxBoundsViscosity={1}
      minZoom={5.5}
      zoomSnap={0.5}
      scrollWheelZoom={true}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {chargers.filter((c) => coords[c.id]).map((c) => (
        <Marker
          key={c.id}
          position={coords[c.id]}
          icon={pinIcon(c.name.slice(-1), c.id === selected)}
          zIndexOffset={c.id === selected ? 1000 : 0}
          eventHandlers={{ click: () => onSelect(c.id) }}
        >
          <Popup>
            <strong>{chargerLabel(c.name, lang)}</strong><br />
            {c.location} · {c.powerKw} kW
          </Popup>
        </Marker>
      ))}
      {from && target && (
        <>
          <Polyline positions={[from, target]} pathOptions={{ color: "#FF4F1F", weight: 3, dashArray: "8 6" }} />
          <CircleMarker center={from} radius={7} pathOptions={{ color: "#FF4F1F", weight: 3, fillColor: "#10201a", fillOpacity: 1 }} />
        </>
      )}
      <FitView from={from} to={target} />
    </MapContainer>
  );
}

class MapErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("Map error:", error);
  }
  render() {
    if (this.state.failed) return <p className="error">Map could not be displayed.</p>;
    return this.props.children;
  }
}

export default function RealMap(props: Props) {
  return (
    <div className="real-map">
      <MapErrorBoundary>
        <MapInner {...props} />
      </MapErrorBoundary>
    </div>
  );
}
