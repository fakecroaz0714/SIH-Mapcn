"use client";

import React, { useState, useMemo } from "react";
import {
  Map,
  MapMarker,
  MarkerContent,
  MarkerPopup,
  MarkerTooltip,
  MarkerLabel,
  MapControls,
  MapRoute,
  type MapViewport,
} from "@/components/ui/map";
import { useTheme } from "next-themes";
import {
  Sprout,
  Building2,
  Navigation,
  Calculator,
  Compass,
  SlidersHorizontal,
  Sun,
  Moon,
  Send,
  IndianRupee,
  BadgeCheck,
  Globe,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";

import {
  LOAN_OFFICES,
  FARMERS_DATA,
  findOfficesWithinRadius,
  type LoanOffice,
  type FarmerProfile,
} from "@/data/agri-data";

import { FarmerView } from "@/components/agri/farmer-view";
import { LoanCalculatorModal } from "@/components/agri/loan-calculator-modal";
import { ApplyLoanModal } from "@/components/agri/apply-loan-modal";
import { getDijkstraOnRoadRoute } from "@/lib/dijkstra-routing";

export default function FarmerExclusivePortal() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  // Active Farmer & Selected Office
  const [selectedFarmer, setSelectedFarmer] = useState<FarmerProfile>(FARMERS_DATA[0]);
  const [selectedOffice, setSelectedOffice] = useState<LoanOffice>(LOAN_OFFICES[0]);
  const [activePopupId, setActivePopupId] = useState<string | null>(FARMERS_DATA[0].id);
  const [activePopupType, setActivePopupType] = useState<"farmer" | "office">("farmer");

  // Radius & Route (Default 30 km)
  const [radiusKm, setRadiusKm] = useState<number>(30);
  const [activeRouteCoords, setActiveRouteCoords] = useState<[number, number][] | null>([
    FARMERS_DATA[0].coords,
    LOAN_OFFICES[0].coords,
  ]);
  const [activeRouteLabel, setActiveRouteLabel] = useState<string>(
    `Route: ${FARMERS_DATA[0].name} ➔ ${LOAN_OFFICES[0].name}`
  );

  // Modals
  const [calcModalOpen, setCalcModalOpen] = useState(false);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [applyOfficeId, setApplyOfficeId] = useState<string | undefined>(undefined);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [viewport, setViewport] = useState<MapViewport>({
    center: [75.8056, 30.9010],
    zoom: 10,
    bearing: -10,
    pitch: 35,
  });

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleFarmerNavigateToOffice = async (office: LoanOffice) => {
    setSelectedOffice(office);
    setActivePopupType("office");
    setActivePopupId(office.id);

    const midLng = (selectedFarmer.coords[0] + office.coords[0]) / 2;
    const midLat = (selectedFarmer.coords[1] + office.coords[1]) / 2;
    setViewport({
      center: [midLng, midLat],
      zoom: 11.5,
      bearing: 15,
      pitch: 45,
    });

    setActiveRouteLabel(`Calculating Dijkstra On-Road Shortest Path to ${office.name.split("-")[0].trim()}...`);

    try {
      const result = await getDijkstraOnRoadRoute(selectedFarmer.coords, office.coords);
      setActiveRouteCoords(result.coordinates);
      setActiveRouteLabel(
        `🛣️ On-Road Shortest Path (Dijkstra): ${selectedFarmer.name} ➔ ${office.name.split("-")[0].trim()} (${result.summary})`
      );
    } catch {
      setActiveRouteCoords([selectedFarmer.coords, office.coords]);
      setActiveRouteLabel(`Route: ${selectedFarmer.name} ➔ ${office.name}`);
    }
  };

  const handleOpenApplyWithOffice = (officeId?: string) => {
    setApplyOfficeId(officeId);
    setApplyModalOpen(true);
  };

  if (!mounted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-3">
          <Sprout className="h-6 w-6 animate-spin text-emerald-500" />
          <span className="text-sm font-medium">Loading AgriVeda AI Farmer Workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground select-none">
      {/* AgriVeda AI Farmer Header */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Sprout className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black tracking-tight">AgriVeda AI</h1>
              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                Farmer Credit & Bank Locator Portal
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground hidden sm:block">
              Exclusive Farmer Workspace • 4% KCC Interest Subvention & Turn-by-Turn Bank Routing
            </p>
          </div>
        </div>

        {/* Action Controls */}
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
                ? "bg-emerald-600 text-white border-emerald-600"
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
        {/* Left Farmer Sidebar */}
        <aside
          className={`absolute left-0 top-0 bottom-0 z-20 w-84 sm:w-96 flex flex-col border-r border-border bg-card/95 backdrop-blur-xl transition-transform duration-300 ease-in-out ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="p-3.5 border-b border-border bg-muted/20 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <Sprout className="size-3.5" /> My Farm & Loan Finder
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 border border-emerald-500/20">
              Role: Farmer
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5">
            <FarmerView
              selectedFarmer={selectedFarmer}
              onSelectFarmer={(f) => {
                setSelectedFarmer(f);
                setActivePopupType("farmer");
                setActivePopupId(f.id);
                setViewport({
                  center: f.coords,
                  zoom: 12.5,
                  bearing: 20,
                  pitch: 45,
                });
              }}
              onNavigateToOffice={handleFarmerNavigateToOffice}
              onOpenCalculator={() => setCalcModalOpen(true)}
              onOpenApply={handleOpenApplyWithOffice}
              radiusKm={radiusKm}
              onRadiusChange={setRadiusKm}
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

            {/* Active Turn-by-Turn Navigation Route */}
            {activeRouteCoords && (
              <MapRoute
                id="farmer-bank-route"
                coordinates={activeRouteCoords}
                color="#059669"
                width={5}
                opacity={0.95}
                dashArray={[2, 2]}
              />
            )}

            {/* All Active Farmers on Map */}
            {FARMERS_DATA.map((farmer) => {
              const isSelected = activePopupType === "farmer" && activePopupId === farmer.id;
              const isCurrentFarmer = farmer.id === selectedFarmer.id;

              return (
                <MapMarker
                  key={farmer.id}
                  longitude={farmer.coords[0]}
                  latitude={farmer.coords[1]}
                  onClick={() => {
                    setSelectedFarmer(farmer);
                    setActivePopupType("farmer");
                    setActivePopupId(farmer.id);
                  }}
                >
                  <MarkerContent>
                    <div className="relative group">
                      <div
                        className={`flex size-9 items-center justify-center rounded-full text-white shadow-xl transition-transform duration-200 border-2 ${
                          isCurrentFarmer
                            ? "scale-125 ring-4 ring-emerald-500/50 border-white bg-emerald-600"
                            : isSelected
                            ? "scale-115 ring-2 ring-emerald-400 bg-emerald-600 border-white"
                            : "hover:scale-110 border-background bg-emerald-500"
                        }`}
                      >
                        <Sprout className="size-4.5" />
                      </div>
                      {isCurrentFarmer && (
                        <div className="absolute -inset-1 rounded-full animate-ping opacity-40 bg-emerald-500 pointer-events-none" />
                      )}
                    </div>
                  </MarkerContent>
                  <MarkerLabel position="top">
                    {farmer.name.split(" ")[0]} {isCurrentFarmer ? "★ (Active)" : `(${farmer.cultivableAcres} ac)`}
                  </MarkerLabel>

                  <MarkerTooltip>
                    <span className="font-bold">{farmer.name}</span>
                    <span className="block text-[10px] opacity-80">
                      {farmer.primaryCrop} • {farmer.cultivableAcres} Acres • {farmer.district} ({farmer.state})
                    </span>
                  </MarkerTooltip>

                  {isSelected && (
                    <MarkerPopup closeButton={true} onClose={() => setActivePopupId(null)}>
                      <div className="space-y-3 min-w-[290px] max-w-[330px] text-slate-900 dark:text-slate-100 bg-card dark:bg-slate-900 p-1 rounded-xl">
                        <div className="flex items-start gap-2.5">
                          <img
                            src={farmer.photoUrl}
                            alt={farmer.name}
                            className="size-14 rounded-xl object-cover border-2 border-emerald-500 shadow-sm shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <h3 className="text-xs font-bold truncate text-foreground">{farmer.name}</h3>
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                {farmer.riskCategory} Risk
                              </span>
                            </div>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {farmer.relationType || (farmer.gender === "female" ? "d/o" : "s/o")} {farmer.fatherName}
                            </p>
                            <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                              📞 {farmer.phone}
                            </p>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-[10px] space-y-1">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Total Owned Land:</span>
                            <strong className="text-foreground">{farmer.totalAcresOwned} Acres</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Cultivable Land:</span>
                            <strong className="text-emerald-600 dark:text-emerald-400">{farmer.cultivableAcres} Acres</strong>
                          </div>
                          <div className="flex justify-between items-center pt-1 border-t border-border">
                            <span className="text-muted-foreground">7/12 Title Record:</span>
                            <span className="text-foreground font-mono font-bold truncate max-w-[140px]">
                              {farmer.landTitleNumber.split("(")[0]}
                            </span>
                          </div>
                        </div>

                        <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[10px] space-y-1">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Kharif Yield:</span>
                            <strong className="text-foreground font-mono">{farmer.kharifCropDetails.yieldPerAcreQtl} Qtl/ac</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Rabi Yield:</span>
                            <strong className="text-foreground font-mono">{farmer.rabiCropDetails.yieldPerAcreQtl} Qtl/ac</strong>
                          </div>
                        </div>
                      </div>
                    </MarkerPopup>
                  )}
                </MapMarker>
              );
            })}

            {/* All Loan Offices & Bank Branches on Map */}
            {LOAN_OFFICES.map((office) => {
              const isSelected = activePopupType === "office" && activePopupId === office.id;
              const isSelectedOffice = office.id === selectedOffice.id;

              return (
                <MapMarker
                  key={office.id}
                  longitude={office.coords[0]}
                  latitude={office.coords[1]}
                  onClick={() => {
                    setSelectedOffice(office);
                    setActivePopupType("office");
                    setActivePopupId(office.id);
                  }}
                >
                  <MarkerContent>
                    <div
                      className={`flex size-9 items-center justify-center rounded-xl text-white shadow-lg transition-transform border-2 ${
                        isSelected || isSelectedOffice
                          ? "scale-125 ring-4 ring-primary/40 bg-primary border-white"
                          : "hover:scale-110 bg-blue-600 border-background"
                      }`}
                    >
                      <Building2 className="size-4" />
                    </div>
                  </MarkerContent>
                  <MarkerLabel position="top">{office.name.split("-")[0].trim().slice(0, 16)}</MarkerLabel>

                  <MarkerTooltip>
                    <span className="font-bold">{office.name}</span>
                    <span className="block text-[10px] opacity-80">
                      {office.type} • 4.0% KCC Rate • {office.district} ({office.state})
                    </span>
                  </MarkerTooltip>

                  {isSelected && (
                    <MarkerPopup closeButton={true} onClose={() => setActivePopupId(null)}>
                      <div className="space-y-3 min-w-[280px] max-w-[320px] text-slate-900 dark:text-slate-100 bg-card dark:bg-slate-900 p-1 rounded-xl">
                        <div className="flex items-start gap-2.5">
                          <img
                            src={office.managerPhotoUrl || office.branchImageUrl}
                            alt={office.managerName}
                            className="size-14 rounded-xl object-cover border border-primary shrink-0 shadow-xs"
                          />
                          <div className="flex-1 min-w-0">
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-primary/15 text-primary">
                              {office.type} ({office.categoryName})
                            </span>
                            <h3 className="text-xs font-bold leading-tight mt-1 text-foreground">{office.name}</h3>
                            <p className="text-[10px] text-muted-foreground mt-0.5">{office.address}</p>
                          </div>
                        </div>

                        <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-[10px] space-y-1">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Officer In-Charge:</span>
                            <strong className="text-foreground">{office.managerName}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Contact Phone:</span>
                            <strong className="font-mono text-foreground">{office.contactPhone}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Subsidized Interest:</span>
                            <strong className="text-emerald-600 dark:text-emerald-400">4.0% p.a. (KCC)</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Available Credit:</span>
                            <strong className="text-primary font-mono">₹{office.availableCreditFundsCr} Cr</strong>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border">
                          <button
                            onClick={() => handleFarmerNavigateToOffice(office)}
                            className="py-2 text-[10px] font-bold rounded-lg bg-secondary hover:bg-accent text-foreground flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Navigation className="size-3 text-primary" />
                            Show Route
                          </button>
                          <button
                            onClick={() => handleOpenApplyWithOffice(office.id)}
                            className="py-2 text-[10px] font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                          >
                            <Send className="size-3" />
                            Apply Online
                          </button>
                        </div>
                      </div>
                    </MarkerPopup>
                  )}
                </MapMarker>
              );
            })}
          </Map>

          {/* Floating Route Banner */}
          {activeRouteLabel && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 max-w-md w-full px-4">
              <div className="bg-card/95 backdrop-blur-md px-4 py-2.5 rounded-xl border border-emerald-500/30 shadow-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 truncate">
                  <Navigation className="size-4 text-emerald-500 shrink-0 animate-pulse" />
                  <span className="font-bold truncate">{activeRouteLabel}</span>
                </div>
                <button
                  onClick={() => {
                    setActiveRouteCoords(null);
                    setActiveRouteLabel("");
                    setActivePopupId(null);
                  }}
                  className="text-[10px] font-bold text-muted-foreground hover:text-foreground ml-2 px-2 py-1 rounded-md bg-muted/80 hover:bg-muted cursor-pointer transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <LoanCalculatorModal
        isOpen={calcModalOpen}
        onClose={() => setCalcModalOpen(false)}
        initialAcres={selectedFarmer.cultivableAcres}
        initialCrop={selectedFarmer.primaryCrop}
        onApplyDirect={() => handleOpenApplyWithOffice()}
      />

      <ApplyLoanModal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        defaultOfficeId={applyOfficeId}
        defaultAmount={selectedFarmer.requestedLoanAmount}
      />
    </div>
  );
}
