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
  MapRoute,
  type MapViewport,
} from "@/components/ui/map";
import { useTheme } from "next-themes";
import {
  Building2,
  Sprout,
  Route,
  Activity,
  SlidersHorizontal,
  Sun,
  Moon,
  CheckCircle2,
  IndianRupee,
  BadgeCheck,
  ShieldCheck,
  MapPin,
} from "lucide-react";

import {
  LOAN_OFFICES,
  FARMERS_DATA,
  type LoanOffice,
  type FarmerProfile,
} from "@/data/agri-data";

import { LoanOfficerView } from "@/components/agri/loan-officer-view";
import { getMultiStopInspectionCircuit } from "@/lib/dijkstra-routing";

export default function LoanOfficerExclusivePortal() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  const [selectedOffice, setSelectedOffice] = useState<LoanOffice>(LOAN_OFFICES[0]);
  const [selectedFarmer, setSelectedFarmer] = useState<FarmerProfile>(FARMERS_DATA[0]);
  const [activePopupId, setActivePopupId] = useState<string | null>(FARMERS_DATA[0].id);
  const [activePopupType, setActivePopupType] = useState<"farmer" | "office">("farmer");

  const [activeRouteCoords, setActiveRouteCoords] = useState<[number, number][] | null>(null);
  const [activeRouteLabel, setActiveRouteLabel] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [farmersList, setFarmersList] = useState<FarmerProfile[]>(FARMERS_DATA);

  const [viewport, setViewport] = useState<MapViewport>({
    center: [75.8056, 30.9010],
    zoom: 10,
    bearing: 10,
    pitch: 40,
  });

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handlePlanInspectionRoute = async (inspectionFarmers: FarmerProfile[]) => {
    if (inspectionFarmers.length === 0) return;

    setViewport({
      center: selectedOffice.coords,
      zoom: 8.8,
      bearing: 15,
      pitch: 45,
    });

    setActiveRouteLabel(`Computing Dijkstra Multi-Stop Circuit in ${selectedOffice.state}...`);

    try {
      const result = await getMultiStopInspectionCircuit(
        selectedOffice.coords,
        inspectionFarmers.map((f) => f.coords)
      );
      setActiveRouteCoords(result.coordinates);
      setActiveRouteLabel(
        `🚗 Dijkstra Inspection Circuit (${selectedOffice.state}): ${selectedOffice.name.split("-")[0].trim()} ➔ ${inspectionFarmers.length} Farms (${result.summary})`
      );
    } catch {
      const route: [number, number][] = [
        selectedOffice.coords,
        ...inspectionFarmers.map((f) => f.coords),
        selectedOffice.coords,
      ];
      setActiveRouteCoords(route);
      setActiveRouteLabel(
        `Field Inspection Circuit: ${selectedOffice.name} ➔ ${inspectionFarmers.length} Applicant Farms`
      );
    }
  };

  const handleUpdateFarmerStatus = (
    farmerId: string,
    newStatus: FarmerProfile["applicationStatus"]
  ) => {
    setFarmersList((prev) =>
      prev.map((f) => (f.id === farmerId ? { ...f, applicationStatus: newStatus } : f))
    );
  };

  const handleFocusFarmer = (farmer: FarmerProfile) => {
    setSelectedFarmer(farmer);
    setActivePopupType("farmer");
    setActivePopupId(farmer.id);

    setViewport({
      center: farmer.coords,
      zoom: 13,
      bearing: 25,
      pitch: 55,
    });
  };

  if (!mounted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-3">
          <Building2 className="h-6 w-6 animate-spin text-amber-500" />
          <span className="text-sm font-medium">Loading AgriVeda AI Loan Officer Desk...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground select-none">
      {/* Header */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-amber-600 text-white shadow-sm">
            <Building2 className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black tracking-tight">AgriVeda AI</h1>
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400 border border-amber-500/25">
                Rural Banking & Loan Officer Desk
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground hidden sm:block">
              Exclusive Loan Officer Workspace • Farmer Authenticity Verification, Satellite NDVI & Field Route Planner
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
                ? "bg-amber-600 text-white border-amber-600"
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
        {/* Left Loan Officer Sidebar */}
        <aside
          className={`absolute left-0 top-0 bottom-0 z-20 w-84 sm:w-96 flex flex-col border-r border-border bg-card/95 backdrop-blur-xl transition-transform duration-300 ease-in-out ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="p-3.5 border-b border-border bg-muted/20 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <Building2 className="size-3.5" /> Credit Verification Queue
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 border border-amber-500/20">
              Role: Loan Officer
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5">
            <LoanOfficerView
              selectedOffice={selectedOffice}
              onSelectOffice={(o) => {
                setSelectedOffice(o);
                setViewport({
                  center: o.coords,
                  zoom: 11,
                  bearing: 10,
                  pitch: 40,
                });
              }}
              onFocusFarmer={handleFocusFarmer}
              onPlanInspectionRoute={handlePlanInspectionRoute}
              onUpdateFarmerStatus={handleUpdateFarmerStatus}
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

            {/* Inspection Route Line */}
            {activeRouteCoords && (
              <MapRoute
                id="officer-inspection-route"
                coordinates={activeRouteCoords}
                color="#d97706"
                width={5}
                opacity={0.95}
                dashArray={[2, 2]}
              />
            )}

            {/* All Loan Offices & Branches across India */}
            {LOAN_OFFICES.map((office) => {
              const isSelected = activePopupType === "office" && activePopupId === office.id;
              const isCurrentDesk = office.id === selectedOffice.id;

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
                    <div className="relative group">
                      <div
                        className={`flex size-10 items-center justify-center rounded-xl text-white shadow-xl transition-transform duration-200 border-2 ${
                          isCurrentDesk
                            ? "scale-125 ring-4 ring-amber-500/50 bg-amber-600 border-white"
                            : isSelected
                            ? "scale-115 ring-2 ring-primary/40 bg-primary border-white"
                            : "hover:scale-110 bg-blue-600 border-background"
                        }`}
                      >
                        <Building2 className="size-5" />
                      </div>
                      {isCurrentDesk && (
                        <div className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-amber-500 text-[9px] font-black text-white border-2 border-white shadow-xs">
                          ★
                        </div>
                      )}
                    </div>
                  </MarkerContent>
                  <MarkerLabel position="top">
                    {office.name.split("-")[0].trim().slice(0, 16)} {isCurrentDesk ? "(My Desk)" : ""}
                  </MarkerLabel>

                  <MarkerTooltip>
                    <span className="font-bold">{office.name}</span>
                    <span className="block text-[10px] opacity-80">
                      {office.type} • Manager: {office.managerName} • {office.district} ({office.state})
                    </span>
                  </MarkerTooltip>

                  {isSelected && (
                    <MarkerPopup closeButton={true} onClose={() => setActivePopupId(null)}>
                      <div className="space-y-3 min-w-[290px] max-w-[330px] text-slate-900 dark:text-slate-100 bg-card dark:bg-slate-900 p-1 rounded-xl">
                        <div className="flex items-start gap-2.5">
                          <img
                            src={office.managerPhotoUrl || office.branchImageUrl}
                            alt={office.managerName}
                            className="size-14 rounded-xl object-cover border-2 border-amber-500 shrink-0 shadow-xs"
                          />
                          <div className="flex-1 min-w-0">
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-amber-500/15 text-amber-600 dark:text-amber-400">
                              {office.type} ({office.categoryName})
                            </span>
                            <h3 className="text-xs font-bold leading-tight mt-1 text-foreground">{office.name}</h3>
                            <p className="text-[10px] text-muted-foreground mt-0.5">{office.address}</p>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-[10px] space-y-1">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Branch Officer:</span>
                            <strong className="text-foreground">{office.managerName}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Direct Contact:</span>
                            <strong className="font-mono text-foreground">{office.contactPhone}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">IFSC Code:</span>
                            <strong className="font-mono text-primary">{office.ifscCode}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Available Credit Funds:</span>
                            <strong className="text-primary font-mono font-bold">₹{office.availableCreditFundsCr} Cr</strong>
                          </div>
                        </div>

                        <div className="pt-1 border-t border-border">
                          <button
                            onClick={() => {
                              setSelectedOffice(office);
                              setActivePopupId(null);
                            }}
                            className="w-full py-2 text-[10px] font-bold rounded-lg bg-amber-600 hover:bg-amber-500 text-white flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                          >
                            <Building2 className="size-3" />
                            Switch to this Branch Desk
                          </button>
                        </div>
                      </div>
                    </MarkerPopup>
                  )}
                </MapMarker>
              );
            })}

            {/* All Active Farmers on Map */}
            {farmersList.map((farmer) => {
              const isSelected = activePopupType === "farmer" && activePopupId === farmer.id;
              const isLocalJurisdiction = farmer.state.toLowerCase() === selectedOffice.state.toLowerCase();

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
                        className={`flex size-9 items-center justify-center rounded-full text-white shadow-lg transition-transform duration-200 border-2 ${
                          isSelected
                            ? "scale-125 ring-4 ring-amber-500/40 bg-amber-600 border-white"
                            : isLocalJurisdiction
                            ? "scale-105 bg-emerald-600 border-white ring-2 ring-emerald-500/30"
                            : "hover:scale-105 bg-slate-500 border-background opacity-80"
                        }`}
                      >
                        <Sprout className="size-4" />
                      </div>
                      {isLocalJurisdiction && (
                        <div className="absolute -inset-1 rounded-full animate-ping opacity-25 bg-emerald-500 pointer-events-none" />
                      )}
                    </div>
                  </MarkerContent>
                  <MarkerLabel position="top">
                    {farmer.name.split(" ")[0]} ({farmer.cultivableAcres} ac)
                  </MarkerLabel>

                  <MarkerTooltip>
                    <span className="font-bold">{farmer.name}</span>
                    <span className="block text-[10px] opacity-80">
                      {farmer.primaryCrop} • {farmer.cultivableAcres} ac • {farmer.district} ({farmer.state})
                    </span>
                  </MarkerTooltip>

                  {isSelected && (
                    <MarkerPopup closeButton={true} onClose={() => setActivePopupId(null)}>
                      <div className="space-y-3 min-w-[300px] max-w-[340px] text-slate-900 dark:text-slate-100 bg-card dark:bg-slate-900 p-1 rounded-xl">
                        <div className="flex items-start gap-2.5">
                          <img
                            src={farmer.photoUrl}
                            alt={farmer.name}
                            className="size-14 rounded-xl object-cover border-2 border-emerald-500 shadow-sm shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <h3 className="text-xs font-bold truncate text-foreground">{farmer.name}</h3>
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-600">
                                {farmer.riskCategory} Risk
                              </span>
                            </div>
                            <p className="text-[10px] text-muted-foreground">
                              {farmer.relationType || (farmer.gender === "female" ? "d/o" : "s/o")} {farmer.fatherName}
                            </p>
                            <p className="text-[10px] text-muted-foreground font-mono">📞 {farmer.phone}</p>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-[10px] space-y-1">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Cultivable Land:</span>
                            <strong className="text-emerald-600 dark:text-emerald-400">{farmer.cultivableAcres} Acres</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Kharif Crop Yield:</span>
                            <strong>{farmer.kharifCropDetails.yieldPerAcreQtl} Qtl/ac</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Rabi Crop Yield:</span>
                            <strong>{farmer.rabiCropDetails.yieldPerAcreQtl} Qtl/ac</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">7/12 Land Title:</span>
                            <strong className="font-mono truncate max-w-[140px]">{farmer.landTitleNumber.split("(")[0]}</strong>
                          </div>
                          <div className="flex justify-between pt-1 border-t border-border font-mono">
                            <span className="text-muted-foreground">Annual Farm Revenue:</span>
                            <strong className="text-emerald-600 dark:text-emerald-400">₹{farmer.annualGrossFarmIncome.toLocaleString()}</strong>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[10px]">
                          <div>
                            <span className="text-amber-700 dark:text-amber-300 block text-[9px]">Satellite NDVI Vigor</span>
                            <strong className="text-amber-800 dark:text-amber-200 font-mono">{(farmer.satelliteNdvi * 100).toFixed(0)}% Healthy</strong>
                          </div>
                          <div>
                            <span className="text-amber-700 dark:text-amber-300 block text-[9px]">CIBIL Credit Score</span>
                            <strong className="text-amber-800 dark:text-amber-200 font-mono">{farmer.creditScore} (High)</strong>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-1 border-t border-border">
                          {farmer.applicationStatus === "Under Review" || farmer.applicationStatus === "Pending Verification" ? (
                            <button
                              onClick={() => handleUpdateFarmerStatus(farmer.id, "Approved")}
                              className="w-full py-2 text-[10px] font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                            >
                              <CheckCircle2 className="size-3" />
                              Sanction Loan Application
                            </button>
                          ) : farmer.applicationStatus === "Approved" ? (
                            <button
                              onClick={() => handleUpdateFarmerStatus(farmer.id, "Disbursed")}
                              className="w-full py-2 text-[10px] font-bold rounded-lg bg-primary hover:bg-primary/90 text-white flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                            >
                              <IndianRupee className="size-3" />
                              Disburse Loan Fund
                            </button>
                          ) : (
                            <span className="w-full py-1.5 text-[10px] font-bold text-center text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 rounded-lg">
                              ✓ {farmer.applicationStatus}
                            </span>
                          )}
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
              <div className="bg-card/95 backdrop-blur-md px-4 py-2.5 rounded-xl border border-amber-500/30 shadow-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 truncate">
                  <Route className="size-4 text-amber-500 shrink-0 animate-pulse" />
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
    </div>
  );
}
