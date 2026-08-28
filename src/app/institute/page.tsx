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
  Landmark,
  Building2,
  SlidersHorizontal,
  Sun,
  Moon,
  ShieldCheck,
  TrendingUp,
  IndianRupee,
} from "lucide-react";

import {
  LOAN_OFFICES,
  AGRO_CLIMATIC_ZONES_GEOJSON,
  type LoanOffice,
} from "@/data/agri-data";

import { InstituteView } from "@/components/agri/institute-view";

export default function InstituteExclusivePortal() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  const [selectedOffice, setSelectedOffice] = useState<LoanOffice>(LOAN_OFFICES[0]);
  const [activePopupId, setActivePopupId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [viewport, setViewport] = useState<MapViewport>({
    center: [78.9629, 21.5937],
    zoom: 5.0,
    bearing: 0,
    pitch: 20,
  });

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleSelectStateDistrict = (district: string, state: string) => {
    const matchingOffice = LOAN_OFFICES.find(
      (o) => o.state.toLowerCase() === state.toLowerCase()
    );
    if (matchingOffice) {
      setSelectedOffice(matchingOffice);
      setActivePopupId(matchingOffice.id);
      setViewport({
        center: matchingOffice.coords,
        zoom: 9.5,
        bearing: 10,
        pitch: 35,
      });
    }
  };

  if (!mounted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-3">
          <Landmark className="size-6 animate-spin text-blue-500" />
          <span className="text-sm font-medium">Loading AgriVeda AI NABARD Directorate...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground select-none">
      {/* Header */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Landmark className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black tracking-tight">AgriVeda AI</h1>
              <span className="rounded-md bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-600 dark:text-blue-400 border border-blue-500/25">
                NABARD & Banking Regulatory Directorate
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground hidden sm:block">
              Exclusive Regulator Workspace • Priority Sector Lending Oversight, District Saturation & NPA Monitoring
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
                ? "bg-blue-600 text-white border-blue-600"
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
        {/* Left Institute Sidebar */}
        <aside
          className={`absolute left-0 top-0 bottom-0 z-20 w-84 sm:w-96 flex flex-col border-r border-border bg-card/95 backdrop-blur-xl transition-transform duration-300 ease-in-out ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="p-3.5 border-b border-border bg-muted/20 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
              <Landmark className="size-3.5" /> Priority Sector Macro Monitor
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-600 border border-blue-500/20">
              Role: Regulator
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5">
            <InstituteView onSelectStateDistrict={handleSelectStateDistrict} />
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
            <MapGeoJSON
              id="regulator-agro-zones"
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
                "fill-opacity": 0.15,
              }}
              linePaint={{
                "line-color": "#2563eb",
                "line-width": 1.5,
              }}
              interactive={true}
            />

            {/* Bank Branch Network Points */}
            {LOAN_OFFICES.map((office) => {
              const isSelected = activePopupId === office.id;

              return (
                <MapMarker
                  key={office.id}
                  longitude={office.coords[0]}
                  latitude={office.coords[1]}
                  onClick={() => {
                    setSelectedOffice(office);
                    setActivePopupId(office.id);
                  }}
                >
                  <MarkerContent>
                    <div
                      className={`flex size-9 items-center justify-center rounded-xl text-white shadow-lg transition-transform border-2 ${
                        isSelected ? "scale-125 ring-4 ring-blue-500/40 bg-blue-600 border-white" : "bg-blue-600 border-background"
                      }`}
                    >
                      <Building2 className="size-4" />
                    </div>
                  </MarkerContent>
                  <MarkerLabel position="top">{office.name.split("-")[0].trim().slice(0, 16)}</MarkerLabel>

                  {isSelected && (
                    <MarkerPopup closeButton={true} onClose={() => setActivePopupId(null)}>
                      <div className="space-y-3 min-w-[280px] max-w-[320px] text-slate-900 dark:text-slate-100 bg-card dark:bg-slate-900 p-1 rounded-xl">
                        <div className="flex items-start gap-2.5">
                          <img
                            src={office.branchImageUrl}
                            alt={office.name}
                            className="size-14 rounded-xl object-cover border border-border shrink-0 shadow-xs"
                          />
                          <div className="flex-1 min-w-0">
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-blue-500/15 text-blue-600">
                              {office.type} ({office.categoryName})
                            </span>
                            <h3 className="text-xs font-bold leading-tight mt-1">{office.name}</h3>
                            <p className="text-[10px] text-muted-foreground mt-0.5">{office.address}</p>
                          </div>
                        </div>

                        <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-[10px] font-mono space-y-1">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Quarter Sanctions:</span>
                            <strong className="text-slate-900 dark:text-slate-100">₹{office.sanctionedThisQuarterCr} Cr</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Available Lending Credit:</span>
                            <strong className="text-blue-600 dark:text-blue-400">₹{office.availableCreditFundsCr} Cr</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Officer:</span>
                            <span className="truncate max-w-[150px]">{office.managerName}</span>
                          </div>
                        </div>
                      </div>
                    </MarkerPopup>
                  )}
                </MapMarker>
              );
            })}
          </Map>
        </main>
      </div>
    </div>
  );
}
