import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet.markercluster";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import type { Charger } from "../api";
import { chargerLabel, useLang } from "../i18n";

type Props = {
  chargers: Charger[];
  coords: Record<number, [number, number]>;
  selected: number;
  onSelect: (id: number) => void;
  from: [number, number] | null;
};

const ACCENT = "#FF4F1F";
const INK = "#10201a";

function pinIcon(label: string, active: boolean) {
  return L.divIcon({
    className: "",
    html: `<span class="pin${active ? " active" : ""}">${label}</span>`,
    iconSize: active ? [64, 24] : [18, 18],
    iconAnchor: active ? [32, 12] : [9, 9],
    popupAnchor: [0, -10],
  });
}

function clusterIcon(cluster: L.MarkerCluster, selectedTitle: string) {
  const n = cluster.getChildCount();
  const hasSelected = cluster.getAllChildMarkers().some((m) => m.options.title === selectedTitle);
  const size = n < 10 ? 30 : n < 30 ? 38 : 46;
  return L.divIcon({
    className: "",
    html: `<span class="cluster${hasSelected ? " has-selected" : ""}" style="width:${size}px;height:${size}px">${n}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

function Clusters({ chargers, coords, selected, onSelect }: Omit<Props, "from">) {
  const map = useMap();
  const { lang } = useLang();
  const groupRef = useRef<L.MarkerClusterGroup | null>(null);
  const markersRef = useRef(new Map<number, L.Marker>());
  const onSelectRef = useRef(onSelect);
  const selectedTitleRef = useRef("");
  const selectedTitle = chargers.find((c) => c.id === selected)?.name ?? "";

  useEffect(() => {
    onSelectRef.current = onSelect;
    selectedTitleRef.current = selectedTitle;
  }, [onSelect, selectedTitle]);

  useEffect(() => {
    const group = L.markerClusterGroup({
      iconCreateFunction: (cluster) => clusterIcon(cluster, selectedTitleRef.current),
      showCoverageOnHover: false,
      maxClusterRadius: 45,
      spiderfyOnMaxZoom: true,
    });
    const markers = new Map<number, L.Marker>();
    for (const c of chargers) {
      const pos = coords[c.id];
      if (!pos) continue;
      const marker = L.marker(pos, { icon: pinIcon("", false), title: c.name });
      marker.bindPopup(
        `<strong>${escapeHtml(chargerLabel(c.name, lang))}</strong><br />${escapeHtml(c.location)} · ${c.powerKw} kW`,
      );
      marker.on("click", () => onSelectRef.current(c.id));
      markers.set(c.id, marker);
      group.addLayer(marker);
    }
    map.addLayer(group);
    groupRef.current = group;
    markersRef.current = markers;
    return () => {
      map.removeLayer(group);
    };
  }, [chargers, coords, lang, map]);

  useEffect(() => {
    markersRef.current.forEach((marker, id) => {
      const active = id === selected;
      const c = chargers.find((ch) => ch.id === id);
      marker.setIcon(pinIcon(active && c ? c.name : "", active));
      marker.setZIndexOffset(active ? 1000 : 0);
    });
    groupRef.current?.refreshClusters();
  }, [selected, chargers]);

  const prevSelected = useRef(selected);
  useEffect(() => {
    if (prevSelected.current === selected) return;
    prevSelected.current = selected;
    const group = groupRef.current;
    const marker = markersRef.current.get(selected);
    if (group && marker) {
      group.zoomToShowLayer(marker, () => {
        if (map.getZoom() < 9) map.setView(marker.getLatLng(), 9);
        else map.panTo(marker.getLatLng());
      });
    }
  }, [selected, map]);

  return null;
}

function ClickToZoom({ onActiveChange }: { onActiveChange: (active: boolean) => void }) {
  const map = useMap();
  useEffect(() => {
    map.scrollWheelZoom.disable();
    const enable = () => {
      map.scrollWheelZoom.enable();
      onActiveChange(true);
    };
    const disable = () => {
      map.scrollWheelZoom.disable();
      onActiveChange(false);
    };
    map.on("click", enable);
    map.on("dragstart", enable);
    map.on("mouseout", disable);
    return () => {
      map.off("click", enable);
      map.off("dragstart", enable);
      map.off("mouseout", disable);
    };
  }, [map, onActiveChange]);
  return null;
}

function FitView({ from, to }: { from: [number, number] | null; to: [number, number] | undefined }) {
  const map = useMap();
  useEffect(() => {
    if (from && to) map.fitBounds([from, to], { padding: [50, 50], maxZoom: 12 });
  }, [from, to, map]);
  return null;
}

function MapInner({ chargers, coords, selected, onSelect, from }: Props) {
  const { lang } = useLang();
  const [zoomActive, setZoomActive] = useState(false);
  const target = coords[selected];
  return (
    <>
      <MapContainer
        bounds={[[50.0, -5.8], [58.7, 1.8]]}
        maxBounds={[[48.5, -11], [61.5, 4]]}
        maxBoundsViscosity={1}
        minZoom={5.5}
        zoomSnap={0.5}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Clusters chargers={chargers} coords={coords} selected={selected} onSelect={onSelect} />
        {from && target && (
          <>
            <Polyline positions={[from, target]} pathOptions={{ color: ACCENT, weight: 3, dashArray: "8 6" }} />
            <CircleMarker center={from} radius={7} pathOptions={{ color: ACCENT, weight: 3, fillColor: INK, fillOpacity: 1 }} />
          </>
        )}
        <FitView from={from} to={target} />
        <ClickToZoom onActiveChange={setZoomActive} />
      </MapContainer>
      <div className="map-legend mono">
        <span><i className="lg-pin" /> {lang === "pl" ? "ładowarka" : "charger"}</span>
        <span><i className="lg-cluster">3</i> {lang === "pl" ? "kilka ładowarek blisko siebie, kliknij aby przybliżyć" : "several chargers close together, click to zoom in"}</span>
        <span><i className="lg-selected" /> {lang === "pl" ? "wybrana" : "selected"}</span>
      </div>
      {!zoomActive && (
        <div className="map-hint mono">
          {lang === "pl" ? "Kliknij mapę, aby przybliżać kółkiem" : "Click the map to zoom with the wheel"}
        </div>
      )}
    </>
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
