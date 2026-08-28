"use client";

import React, { useState } from "react";
import {
  Map,
  MapMarker,
  MarkerContent,
  MarkerPopup,
  MarkerTooltip,
  MarkerLabel,
  MapControls,
  MapGeoJSON,
  type MapViewport,
} from "@/components/ui/map";
import { useTheme } from "next-themes";
import {
  GraduationCap,
  Download,
  Database,
  SlidersHorizontal,
  Sun,
  Moon,
  Globe,
  Layers,
  Sprout,
  Building2,
} from "lucide-react";

import {
  LOAN_OFFICES,
  FARMERS_DATA,
  AGRO_CLIMATIC_ZONES_GEOJSON,
  type LoanOffice,
  type FarmerProfile,
} from "@/data/agri-data";

import { ResearcherView } from "@/components/agri/researcher-view";

export default function ResearcherExclusivePortal() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  const [showAgroZones, setShowAgroZones] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [viewport, setViewport] = useState<MapViewport>({
    center: [78.9629, 21.5937],
    zoom: 5.2,
    bearing: 0,
    pitch: 20,
  });

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleHighlightZone = (zoneId: string) => {
    const feature = AGRO_CLIMATIC_ZONES_GEOJSON.features.find(
      (f) => f.properties?.zoneId === zoneId
    );
    if (feature && feature.geometry.type === "Polygon") {
      const firstCoord = feature.geometry.coordinates[0][0];
      setViewport({
        center: [firstCoord[0], firstCoord[1]],
        zoom: 7.5,
        bearing: 0,
        pitch: 30,
      });
    }
  };

  if (!mounted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-3">
          <GraduationCap className="size-6 animate-spin text-purple-500" />
          <span className="text-sm font-medium">Loading AgriVeda AI Academic & GIS Hub...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground select-none">
      {/* Header */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-purple-600 text-white shadow-sm">
            <GraduationCap className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black tracking-tight">AgriVeda AI</h1>
              <span className="rounded-md bg-purple-500/15 px-2 py-0.5 text-[10px] font-bold text-purple-600 dark:text-purple-400 border border-purple-500/25">
                Academic GIS & Econometrics Portal
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground hidden sm:block">
              Exclusive Student & Researcher Workspace • Agro-Climatic Zones & Open Spatial Dataset Export
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="flex size-9 items-center justify-center rounded-xl border border-border bg-card hover:bg-accent text-foreground transition-colors cursor-pointer"
            title="Toggle theme"
          >
            {resolvedTheme === "dark" ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4 text-slate-700" />}
          </button>

          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={`flex size-9 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              sidebarOpen
                ? "bg-purple-600 text-white border-purple-600"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
            title="Toggle Workspace Sidebar"
          >
            <SlidersHorizontal className="size-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* Left Researcher Sidebar */}
        <aside
          className={`absolute left-0 top-0 bottom-0 z-20 w-84 sm:w-96 flex flex-col border-r border-border bg-card/95 backdrop-blur-xl transition-transform duration-300 ease-in-out ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="p-3.5 border-b border-border bg-muted/20 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
              <Database className="size-3.5" /> Spatial Econometrics Hub
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-600 border border-purple-500/20">
              Role: Researcher
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5">
            <ResearcherView
              onHighlightZone={handleHighlightZone}
              showAgroZones={showAgroZones}
              onToggleAgroZones={setShowAgroZones}
            />
          </div>
        </aside>

        {/* Map Canvas */}
        <main className="relative flex-1 h-full w-full">
          <Map
            viewport={viewport}
            onViewportChange={(v) => setViewport(v)}
            className="h-full w-full"
          >
            <MapControls position="bottom-right" />

            {/* Agro-Climatic Zones GeoJSON */}
            {showAgroZones && (
              <MapGeoJSON
                id="agro-zones-exclusive"
                data={AGRO_CLIMATIC_ZONES_GEOJSON}
                fillPaint={{
                  "fill-color": [
                    "case",
                    ["==", ["get", "zoneId"], "zone-indo-gangetic"],
                    "#22c55e",
                    ["==", ["get", "zoneId"], "zone-deccan-black"],
                    "#3b82f6",
                    ["==", ["get", "zoneId"], "zone-cauvery-coastal"],
                    "#8b5cf6",
                    "#f59e0b",
                  ],
                  "fill-opacity": 0.18,
                }}
                linePaint={{
                  "line-color": [
                    "case",
                    ["==", ["get", "zoneId"], "zone-indo-gangetic"],
                    "#16a34a",
                    ["==", ["get", "zoneId"], "zone-deccan-black"],
                    "#2563eb",
                    ["==", ["get", "zoneId"], "zone-cauvery-coastal"],
                    "#7c3aed",
                    "#d97706",
                  ],
                  "line-width": 2,
                }}
                fillHoverPaint={{
                  "fill-opacity": 0.35,
                }}
                interactive={true}
              />
            )}

            {/* Farmer Research Points */}
            {FARMERS_DATA.map((farmer) => (
              <MapMarker
                key={farmer.id}
                longitude={farmer.coords[0]}
                latitude={farmer.coords[1]}
              >
                <MarkerContent>
                  <div className="flex size-7 items-center justify-center rounded-full text-white shadow-md bg-purple-600 border border-white">
                    <Sprout className="size-3.5" />
                  </div>
                </MarkerContent>
                <MarkerTooltip>
                  <span className="font-bold">{farmer.name}</span>
                  <span className="block text-[10px] opacity-80">
                    {farmer.primaryCrop} • {farmer.cultivableAcres} Acres • {farmer.district}
                  </span>
                </MarkerTooltip>
              </MapMarker>
            ))}

            {/* Bank Branch Network Points */}
            {LOAN_OFFICES.map((office) => (
              <MapMarker
                key={office.id}
                longitude={office.coords[0]}
                latitude={office.coords[1]}
              >
                <MarkerContent>
                  <div className="flex size-7 items-center justify-center rounded-lg text-white shadow-md bg-blue-600 border border-white">
                    <Building2 className="size-3.5" />
                  </div>
                </MarkerContent>
                <MarkerTooltip>
                  <span className="font-bold">{office.name}</span>
                  <span className="block text-[10px] opacity-80">
                    {office.type} • Funds ₹{office.availableCreditFundsCr} Cr
                  </span>
                </MarkerTooltip>
              </MapMarker>
            ))}
          </Map>
        </main>
      </div>
    </div>
  );
}
