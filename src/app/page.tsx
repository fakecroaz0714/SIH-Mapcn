"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Map,
  MapMarker,
  MarkerContent,
  MarkerPopup,
  MarkerTooltip,
  MarkerLabel,
  MapControls,
  MapRoute,
  MapGeoJSON,
  type MapViewport,
} from "@/components/ui/map";
import { useTheme } from "next-themes";
import {
  Building2,
  Sprout,
  GraduationCap,
  Landmark,
  Calculator,
  Navigation,
  Search,
  Layers,
  Compass,
  SlidersHorizontal,
  Sun,
  Moon,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  Send,
  IndianRupee,
  Phone,
  FileText,
  Activity,
  Award,
  Globe,
  Filter,
  UserCheck,
  BadgeCheck,
  ExternalLink,
  FlaskConical,
} from "lucide-react";
import Link from "next/link";

import {
  LOAN_OFFICES,
  FARMERS_DATA,
  RESEARCH_INSTITUTES,
  AGRI_LOAN_SCHEMES,
  AGRO_CLIMATIC_ZONES_GEOJSON,
  calculateDistanceKm,
  findOfficesWithinRadius,
  type LoanOffice,
  type FarmerProfile,
  type ResearchInstitute,
} from "@/data/agri-data";

import { FarmerView } from "@/components/agri/farmer-view";
import { LoanOfficerView } from "@/components/agri/loan-officer-view";
import { ResearcherView } from "@/components/agri/researcher-view";
import { InstituteView } from "@/components/agri/institute-view";
import { LoanCalculatorModal } from "@/components/agri/loan-calculator-modal";
import { ApplyLoanModal } from "@/components/agri/apply-loan-modal";
import {
  getDijkstraOnRoadRoute,
  getMultiStopInspectionCircuit,
} from "@/lib/dijkstra-routing";

export type UserRole = "farmer" | "loan-officer" | "researcher" | "institute";

const REGION_PRESETS = [
  { name: "All India", center: [78.9629, 21.5937] as [number, number], zoom: 4.8, pitch: 20, bearing: 0 },
  { name: "Punjab Hub", center: [75.8056, 30.9010] as [number, number], zoom: 10.5, pitch: 45, bearing: -10 },
  { name: "Maharashtra (Nashik/Vidarbha)", center: [73.7898, 19.9975] as [number, number], zoom: 10, pitch: 40, bearing: 15 },
  { name: "UP Ganga Basin", center: [82.9863, 25.3356] as [number, number], zoom: 10, pitch: 35, bearing: 0 },
  { name: "Karnataka Agri Belt", center: [76.8951, 12.5222] as [number, number], zoom: 10.5, pitch: 45, bearing: 20 },
  { name: "Tamil Nadu Delta", center: [79.1378, 10.7870] as [number, number], zoom: 10.5, pitch: 40, bearing: -20 },
  { name: "Gujarat Dairy Corridor", center: [72.9289, 22.5645] as [number, number], zoom: 11, pitch: 40, bearing: 10 },
];

function AgriDashboardContent() {
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role") as UserRole | null;
  const isExclusiveLock = searchParams.get("lock") === "true";

  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  // Active Role Persona (auto-initialized from URL if present)
  const [activeRole, setActiveRole] = useState<UserRole>(roleParam || "farmer");

  // Selection states
  const [selectedFarmer, setSelectedFarmer] = useState<FarmerProfile>(FARMERS_DATA[0]);
  const [selectedOffice, setSelectedOffice] = useState<LoanOffice>(LOAN_OFFICES[0]);
  const [selectedInstitute, setSelectedInstitute] = useState<ResearchInstitute | null>(null);
  const [activePopupType, setActivePopupType] = useState<"farmer" | "office" | "institute" | null>("farmer");
  const [activePopupId, setActivePopupId] = useState<string | null>(FARMERS_DATA[0].id);

  // Radius & Filtering (Default 30 km as requested)
  const [radiusKm, setRadiusKm] = useState<number>(30);
  const [showAgroZones, setShowAgroZones] = useState(true);
  const [showFarmersLayer, setShowFarmersLayer] = useState(true);
  const [showOfficesLayer, setShowOfficesLayer] = useState(true);
  const [showInstitutesLayer, setShowInstitutesLayer] = useState(true);

  // Active Route Coordinates
  const [activeRouteCoords, setActiveRouteCoords] = useState<[number, number][] | null>([
    FARMERS_DATA[0].coords,
    LOAN_OFFICES[0].coords,
  ]);
  const [activeRouteLabel, setActiveRouteLabel] = useState<string>(
    "Direct Navigation to State Bank of India ADB (Ludhiana)"
  );

  // Modals
  const [calcModalOpen, setCalcModalOpen] = useState(false);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [applyOfficeId, setApplyOfficeId] = useState<string | undefined>(undefined);

  // UI state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeStyleName, setActiveStyleName] = useState<"standard" | "darkMatter" | "osm">("standard");

  // Dynamic farmer state updates
  const [farmersList, setFarmersList] = useState<FarmerProfile[]>(FARMERS_DATA);

  // Map Viewport
  const [viewport, setViewport] = useState<MapViewport>({
    center: [75.8056, 30.9010],
    zoom: 9.2,
    bearing: -10,
    pitch: 35,
  });

  useEffect(() => {
    setMounted(true);
    if (roleParam && ["farmer", "loan-officer", "researcher", "institute"].includes(roleParam)) {
      setActiveRole(roleParam);
    }
  }, [roleParam]);

  const customStyles = useMemo(() => {
    if (activeStyleName === "darkMatter") {
      return {
        dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
        light: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
      };
    }
    if (activeStyleName === "osm") {
      return {
        dark: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
        light: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
      };
    }
    return undefined;
  }, [activeStyleName]);

  // Navigate farmer to bank branch via Dijkstra On-Road Shortest Path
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

    setActiveRouteLabel(`Calculating Dijkstra On-Road Route to ${office.name.split("-")[0].trim()}...`);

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

  // Plan field inspection tour via Dijkstra Multi-Stop Graph Circuit
  const handlePlanInspectionRoute = async (inspectionFarmers: FarmerProfile[]) => {
    if (inspectionFarmers.length === 0) return;

    setViewport({
      center: selectedOffice.coords,
      zoom: 8.8,
      bearing: 10,
      pitch: 40,
    });

    setActiveRouteLabel(
      `Computing Dijkstra Multi-Stop Inspection Circuit in ${selectedOffice.state}...`
    );

    try {
      const result = await getMultiStopInspectionCircuit(
        selectedOffice.coords,
        inspectionFarmers.map((f) => f.coords)
      );
      setActiveRouteCoords(result.coordinates);
      setActiveRouteLabel(
        `🚗 Dijkstra Multi-Stop Circuit (${selectedOffice.state}): ${selectedOffice.name.split("-")[0].trim()} ➔ ${inspectionFarmers.length} Farms (${result.summary})`
      );
    } catch {
      const route: [number, number][] = [
        selectedOffice.coords,
        ...inspectionFarmers.map((f) => f.coords),
        selectedOffice.coords,
      ];
      setActiveRouteCoords(route);
      setActiveRouteLabel(
        `Field Inspection Circuit in ${selectedOffice.state}: ${selectedOffice.name} ➔ ${inspectionFarmers.length} Farms`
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

  const handleFocusInstitute = (inst: ResearchInstitute) => {
    setSelectedInstitute(inst);
    setActivePopupType("institute");
    setActivePopupId(inst.id);

    setViewport({
      center: inst.coords,
      zoom: 12,
      bearing: 15,
      pitch: 40,
    });
  };

  const handleSelectStateDistrict = (district: string, state: string) => {
    const matchingOffice = LOAN_OFFICES.find(
      (o) => o.state.toLowerCase() === state.toLowerCase()
    );
    if (matchingOffice) {
      setViewport({
        center: matchingOffice.coords,
        zoom: 10,
        bearing: 15,
        pitch: 40,
      });
    }
  };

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

  const handleOpenApplyWithOffice = (officeId?: string) => {
    setApplyOfficeId(officeId);
    setApplyModalOpen(true);
  };

  if (!mounted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-3">
          <Globe className="h-6 w-6 animate-spin text-primary" />
          <span className="text-sm font-medium">
            Loading AgriVeda AI Geospatial Engine...
          </span>
        </div>
      </div>
    );
  }

  // Constantly render all active farmers and loan offices across India
  const visibleFarmers = farmersList;
  const visibleOffices = LOAN_OFFICES;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground select-none">
      {/* Top Header & Role Persona Switcher */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-card/90 px-3 sm:px-4 backdrop-blur-md">
        {/* Brand & Title */}
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
            <Sprout className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-black tracking-tight">AgriVeda AI</h1>
              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 hidden sm:inline-block">
                Kisan Credit & GeoSpatial Hub
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground hidden md:block">
              Replacing Seed Bank • Smart India Hackathon • Agricultural Credit & Decision Intelligence
            </p>
          </div>
        </div>

        {/* 4 Distinct Role Personas Switcher */}
        {!isExclusiveLock && (
          <div className="flex items-center gap-1.5 bg-muted/60 p-1.5 rounded-2xl border border-border shadow-xs">
            {/* 1. Farmer Portal Button */}
            <button
              onClick={() => setActiveRole("farmer")}
              className={`px-3.5 py-1.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                activeRole === "farmer"
                  ? "bg-emerald-600 text-white shadow-md scale-102 ring-2 ring-emerald-500/30"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/80"
              }`}
            >
              <Sprout className="size-3.5" />
              <span>Farmer Portal</span>
            </button>

            {/* 2. Loan Officer Desk Button */}
            <button
              onClick={() => setActiveRole("loan-officer")}
              className={`px-3.5 py-1.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                activeRole === "loan-officer"
                  ? "bg-amber-600 text-white shadow-md scale-102 ring-2 ring-amber-500/30"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/80"
              }`}
            >
              <Building2 className="size-3.5" />
              <span>Loan Officer Desk</span>
            </button>

            {/* 3. Student & Research Hub */}
            <button
              onClick={() => setActiveRole("researcher")}
              className={`px-3.5 py-1.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                activeRole === "researcher"
                  ? "bg-purple-600 text-white shadow-md scale-102 ring-2 ring-purple-500/30"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/80"
              }`}
            >
              <GraduationCap className="size-3.5" />
              <span>Student & Research</span>
            </button>

            {/* 4. Institute & NABARD Portal */}
            <button
              onClick={() => setActiveRole("institute")}
              className={`px-3.5 py-1.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                activeRole === "institute"
                  ? "bg-blue-600 text-white shadow-md scale-102 ring-2 ring-blue-500/30"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/80"
              }`}
            >
              <Landmark className="size-3.5" />
              <span>Institute & NABARD</span>
            </button>
          </div>
        )}

        {/* Right Header Tools */}
        <div className="flex items-center gap-2">
          {/* Quick Direct Route Link Pill */}
          <div className="hidden xl:flex items-center gap-1 text-[10px] font-semibold text-muted-foreground bg-muted/40 px-2.5 py-1 rounded-lg border border-border">
            <span>Exclusive Pages:</span>
            <Link href="/farmer" className="text-emerald-500 hover:underline">/farmer</Link>
            <span>•</span>
            <Link href="/loan-officer" className="text-amber-500 hover:underline">/loan-officer</Link>
            <span>•</span>
            <Link href="/researcher" className="text-purple-500 hover:underline">/researcher</Link>
            <span>•</span>
            <Link href="/institute" className="text-blue-500 hover:underline">/institute</Link>
          </div>

          {/* Theme Toggle */}
          <button
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="flex size-9 items-center justify-center rounded-xl border border-border bg-card hover:bg-accent text-foreground transition-colors cursor-pointer"
            title="Toggle theme"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="size-4 text-amber-400" />
            ) : (
              <Moon className="size-4 text-slate-700" />
            )}
          </button>

          {/* Sidebar Toggle */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={`flex size-9 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              sidebarOpen
                ? activeRole === "farmer"
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : activeRole === "loan-officer"
                  ? "bg-amber-600 text-white border-amber-600"
                  : activeRole === "researcher"
                  ? "bg-purple-600 text-white border-purple-600"
                  : "bg-blue-600 text-white border-blue-600"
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
        {/* Left Analytics & Operations Drawer */}
        <aside
          className={`absolute left-0 top-0 bottom-0 z-20 w-84 sm:w-96 flex flex-col border-r border-border bg-card/95 backdrop-blur-xl transition-transform duration-300 ease-in-out ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Persona Header Info */}
          <div className="p-3.5 border-b border-border bg-muted/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                {activeRole === "farmer" && "🌾 Farmer Credit Workspace"}
                {activeRole === "loan-officer" && `🏦 ${selectedOffice.state} Bank Officer Desk`}
                {activeRole === "researcher" && "🎓 Academic GIS & ICAR Hubs"}
                {activeRole === "institute" && "🏢 NABARD Regulatory Monitoring"}
              </span>
            </div>

            {/* Layer Visibility Pills */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowFarmersLayer(!showFarmersLayer)}
                title="Toggle Farmer Markers"
                className={`px-1.5 py-0.5 rounded text-[10px] border font-bold ${
                  showFarmersLayer
                    ? "bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400"
                    : "border-border text-muted-foreground"
                }`}
              >
                Farms
              </button>
              <button
                onClick={() => setShowOfficesLayer(!showOfficesLayer)}
                title="Toggle Bank Branches"
                className={`px-1.5 py-0.5 rounded text-[10px] border font-bold ${
                  showOfficesLayer
                    ? "bg-primary/15 border-primary text-primary"
                    : "border-border text-muted-foreground"
                }`}
              >
                Banks
              </button>
              {activeRole === "researcher" && (
                <button
                  onClick={() => setShowInstitutesLayer(!showInstitutesLayer)}
                  title="Toggle Research Institutes"
                  className={`px-1.5 py-0.5 rounded text-[10px] border font-bold ${
                    showInstitutesLayer
                      ? "bg-purple-500/15 border-purple-500 text-purple-600 dark:text-purple-400"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  ICAR
                </button>
              )}
            </div>
          </div>

          {/* Dynamic Component Content Based on Active Persona */}
          <div className="flex-1 overflow-y-auto p-3.5">
            {activeRole === "farmer" && (
              <FarmerView
                selectedFarmer={selectedFarmer}
                onSelectFarmer={(f) => {
                  setSelectedFarmer(f);
                  handleFocusFarmer(f);
                }}
                onNavigateToOffice={handleFarmerNavigateToOffice}
                onOpenCalculator={() => setCalcModalOpen(true)}
                onOpenApply={handleOpenApplyWithOffice}
                radiusKm={radiusKm}
                onRadiusChange={setRadiusKm}
              />
            )}

            {activeRole === "loan-officer" && (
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
            )}

            {activeRole === "researcher" && (
              <ResearcherView
                onHighlightZone={handleHighlightZone}
                showAgroZones={showAgroZones}
                onToggleAgroZones={setShowAgroZones}
                onSelectInstitute={handleFocusInstitute}
              />
            )}

            {activeRole === "institute" && (
              <InstituteView onSelectStateDistrict={handleSelectStateDistrict} />
            )}
          </div>
        </aside>

        {/* MapLibre GL Canvas Area */}
        <main className="relative flex-1 h-full w-full">
          {/* Top Floating Region Jump Presets */}
          <div className="absolute top-3 left-4 z-10 hidden sm:flex items-center gap-1.5 bg-card/85 backdrop-blur-md p-1.5 rounded-xl border border-border shadow-lg">
            <span className="text-[10px] font-bold text-muted-foreground px-1 flex items-center gap-1">
              <Globe className="size-3 text-primary" /> Region:
            </span>
            {REGION_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() =>
                  setViewport({
                    center: preset.center,
                    zoom: preset.zoom,
                    bearing: preset.bearing,
                    pitch: preset.pitch,
                  })
                }
                className="px-2 py-1 text-[11px] font-semibold rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                {preset.name.split(" ")[0]}
              </button>
            ))}
          </div>

          <Map
            viewport={viewport}
            onViewportChange={(v) => setViewport(v)}
            styles={customStyles}
            className="h-full w-full"
          >
            <MapControls position="bottom-right" />

            {/* Active Navigation / Inspection Route */}
            {activeRouteCoords && (
              <MapRoute
                id="agri-active-route"
                coordinates={activeRouteCoords}
                color={activeRole === "loan-officer" ? "#d97706" : "#2563eb"}
                width={4.5}
                opacity={0.9}
                dashArray={[2, 2]}
              />
            )}

            {/* Agro-Climatic Zones GeoJSON Overlays */}
            {showAgroZones && (
              <MapGeoJSON
                id="agro-climatic-zones"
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
                  "fill-opacity": 0.12,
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
                  "line-width": 1.5,
                }}
                fillHoverPaint={{
                  "fill-opacity": 0.28,
                }}
                interactive={true}
              />
            )}

            {/* Research Institutes & Hubs Layer */}
            {showInstitutesLayer &&
              RESEARCH_INSTITUTES.map((inst) => {
                const isSelected =
                  activePopupType === "institute" && activePopupId === inst.id;

                return (
                  <MapMarker
                    key={inst.id}
                    longitude={inst.coords[0]}
                    latitude={inst.coords[1]}
                    onClick={() => {
                      setSelectedInstitute(inst);
                      setActivePopupType("institute");
                      setActivePopupId(inst.id);
                    }}
                  >
                    <MarkerContent>
                      <div className="relative group">
                        <div
                          className={`flex size-9 items-center justify-center rounded-xl text-white shadow-xl transition-transform duration-200 border-2 ${
                            isSelected
                              ? "scale-125 ring-4 ring-purple-500/40 border-white bg-purple-600"
                              : "hover:scale-110 border-background bg-purple-700"
                          }`}
                        >
                          <FlaskConical className="size-4" />
                        </div>
                        <div className="absolute -top-1 -right-1 flex size-3.5 items-center justify-center rounded-full bg-purple-500 text-[8px] font-black text-white border border-background">
                          R&D
                        </div>
                      </div>
                    </MarkerContent>

                    <MarkerLabel position="top">
                      {inst.name.split("-")[0].trim().slice(0, 16)}
                    </MarkerLabel>

                    <MarkerTooltip>
                      <span className="font-bold">{inst.name}</span>
                      <span className="block text-[10px] opacity-80">
                        {inst.type} • {inst.openDatasetsCount} Datasets • {inst.district}
                      </span>
                    </MarkerTooltip>

                    {isSelected && (
                      <MarkerPopup
                        closeButton={true}
                        onClose={() => setActivePopupId(null)}
                      >
                        <div className="space-y-3 min-w-[290px] max-w-[330px] text-slate-900 dark:text-slate-100 bg-card dark:bg-slate-900 p-1 rounded-xl">
                          <div className="flex items-start gap-2.5">
                            <img
                              src={inst.directorPhotoUrl}
                              alt={inst.directorName}
                              className="size-14 rounded-xl object-cover border-2 border-purple-500 shrink-0 shadow-xs"
                            />
                            <div className="flex-1 min-w-0">
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-purple-500/15 text-purple-600 dark:text-purple-400">
                                {inst.type} (Est. {inst.establishedYear})
                              </span>
                              <h3 className="text-xs font-bold leading-tight mt-1 text-foreground">
                                {inst.name}
                              </h3>
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                {inst.address}
                              </p>
                            </div>
                          </div>

                          <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-[10px] space-y-1">
                            <div>
                              <span className="text-slate-500 dark:text-slate-400 block text-[9px]">Director / VC:</span>
                              <strong className="text-slate-900 dark:text-slate-100">
                                {inst.directorName}
                              </strong>
                            </div>
                            <div className="pt-1 border-t border-slate-200 dark:border-slate-700/60">
                              <span className="text-slate-500 dark:text-slate-400 block text-[9px]">Research Specialization:</span>
                              <span className="text-slate-900 dark:text-slate-100 font-semibold">
                                {inst.researchFocus}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-[10px] font-mono">
                            <div>
                              <span className="text-purple-700 dark:text-purple-300 block text-[9px]">Open Datasets</span>
                              <strong className="text-purple-800 dark:text-purple-200 text-xs">{inst.openDatasetsCount} Files</strong>
                            </div>
                            <div>
                              <span className="text-purple-700 dark:text-purple-300 block text-[9px]">Fellowships</span>
                              <strong className="text-purple-800 dark:text-purple-200 text-xs">{inst.activeStudentProjects} Active</strong>
                            </div>
                          </div>

                          <div className="pt-1 border-t border-border">
                            <span className="text-[9px] text-muted-foreground block">Key Innovations:</span>
                            <span className="text-[10px] text-foreground font-medium block">
                              {inst.keyInnovations.join(", ")}
                            </span>
                          </div>
                        </div>
                      </MarkerPopup>
                    )}
                  </MapMarker>
                );
              })}

            {/* Loan Offices / Bank Branch Markers */}
            {showOfficesLayer &&
              visibleOffices.map((office) => {
                const isSelected =
                  activePopupType === "office" && activePopupId === office.id;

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
                          className={`flex size-9 items-center justify-center rounded-xl text-white shadow-xl transition-transform duration-200 border-2 ${
                            isSelected
                              ? "scale-125 ring-4 ring-primary/40 border-white bg-primary"
                              : "hover:scale-110 border-background bg-blue-600"
                          }`}
                        >
                          <Building2 className="size-4" />
                        </div>
                        <div className="absolute -top-1 -right-1 flex size-3.5 items-center justify-center rounded-full bg-amber-500 text-[8px] font-black text-white border border-background">
                          ★
                        </div>
                      </div>
                    </MarkerContent>

                    <MarkerLabel position="top">
                      {office.name.split("-")[0].trim().slice(0, 18)}
                    </MarkerLabel>

                    <MarkerTooltip>
                      <span className="font-bold">{office.name}</span>
                      <span className="block text-[10px] opacity-80">
                        {office.type} • 4.0% KCC Rate • {office.district} ({office.state})
                      </span>
                    </MarkerTooltip>

                    {isSelected && (
                      <MarkerPopup
                        closeButton={true}
                        onClose={() => setActivePopupId(null)}
                      >
                        <div className="space-y-3 min-w-[280px] max-w-[320px] text-slate-900 dark:text-slate-100 bg-card dark:bg-slate-900 p-1 rounded-xl">
                          <div className="flex items-start gap-2.5">
                            <img
                              src={office.managerPhotoUrl}
                              alt={office.managerName}
                              className="size-14 rounded-xl object-cover border-2 border-primary shrink-0 shadow-xs"
                            />
                            <div className="flex-1 min-w-0">
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-primary/15 text-primary">
                                {office.type} ({office.categoryName})
                              </span>
                              <h3 className="text-xs font-bold leading-tight mt-1 text-foreground">
                                {office.name}
                              </h3>
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                {office.address}
                              </p>
                            </div>
                          </div>

                          <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-[10px] space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500 dark:text-slate-400">Branch Officer:</span>
                              <strong className="text-slate-900 dark:text-slate-100 truncate max-w-[150px]">
                                {office.managerName}
                              </strong>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500 dark:text-slate-400">Contact Phone:</span>
                              <strong className="text-slate-900 dark:text-slate-100 font-mono">
                                {office.contactPhone}
                              </strong>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500 dark:text-slate-400">IFSC Code:</span>
                              <strong className="text-primary font-mono">{office.ifscCode}</strong>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-[10px] font-mono">
                            <div>
                              <span className="text-slate-500 dark:text-slate-400 block text-[9px]">KCC Subsidized Rate</span>
                              <strong className="text-emerald-600 dark:text-emerald-400 text-xs">4.0% p.a.</strong>
                            </div>
                            <div>
                              <span className="text-slate-500 dark:text-slate-400 block text-[9px]">Avg Sanction Time</span>
                              <strong className="text-slate-900 dark:text-slate-100 text-xs">{office.avgApprovalDays} Days</strong>
                            </div>
                            <div>
                              <span className="text-slate-500 dark:text-slate-400 block text-[9px]">Quarter Sanctions</span>
                              <strong className="text-slate-900 dark:text-slate-100 text-xs">₹{office.sanctionedThisQuarterCr} Cr</strong>
                            </div>
                            <div>
                              <span className="text-slate-500 dark:text-slate-400 block text-[9px]">Available Credit</span>
                              <strong className="text-primary text-xs">₹{office.availableCreditFundsCr} Cr</strong>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border">
                            <button
                              onClick={() => handleFarmerNavigateToOffice(office)}
                              className="py-2 text-[10px] font-bold rounded-lg bg-secondary hover:bg-accent text-foreground flex items-center justify-center gap-1 cursor-pointer transition-colors"
                            >
                              <Navigation className="size-3 text-primary" />
                              Show Route
                            </button>
                            <button
                              onClick={() => handleOpenApplyWithOffice(office.id)}
                              className="py-2 text-[10px] font-bold rounded-lg bg-primary hover:bg-primary/90 text-white flex items-center justify-center gap-1 shadow-xs cursor-pointer transition-colors"
                            >
                              <Send className="size-3" />
                              Apply Loan
                            </button>
                          </div>
                        </div>
                      </MarkerPopup>
                    )}
                  </MapMarker>
                );
              })}

            {/* Farmer Farm Plot Markers */}
            {showFarmersLayer &&
              visibleFarmers.map((farmer) => {
                const isSelected =
                  activePopupType === "farmer" && activePopupId === farmer.id;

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
                            isSelected
                              ? "scale-125 ring-4 ring-emerald-500/40 border-white bg-emerald-600"
                              : "hover:scale-110 border-background bg-emerald-500"
                          }`}
                        >
                          <Sprout className="size-4" />
                        </div>
                        <div className="absolute -inset-1 rounded-full animate-ping opacity-30 bg-emerald-500 pointer-events-none" />
                      </div>
                    </MarkerContent>

                    <MarkerLabel position="top">
                      {farmer.name.split(" ")[0]} ({farmer.cultivableAcres} ac)
                    </MarkerLabel>

                    <MarkerTooltip>
                      <span className="font-bold">{farmer.name}</span>
                      <span className="block text-[10px] opacity-80">
                        {farmer.primaryCrop} • {farmer.cultivableAcres} Acres • {farmer.district} ({farmer.state})
                      </span>
                    </MarkerTooltip>

                    {isSelected && (
                      <MarkerPopup
                        closeButton={true}
                        onClose={() => setActivePopupId(null)}
                      >
                        <div className="space-y-3 min-w-[300px] max-w-[340px] text-slate-900 dark:text-slate-100 bg-card dark:bg-slate-900 p-1 rounded-xl">
                          <div className="flex items-start gap-2.5">
                            <div className="relative shrink-0">
                              <img
                                src={farmer.photoUrl}
                                alt={farmer.name}
                                className="size-14 rounded-xl object-cover border-2 border-emerald-500 shadow-sm"
                              />
                              <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5">
                                <BadgeCheck className="size-3" />
                              </div>
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {farmer.name}
                                </h3>
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                  {farmer.riskCategory} Risk
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {farmer.relationType || (farmer.gender === "female" ? "d/o" : "s/o")} {farmer.fatherName}
                              </p>
                              <p className="text-[10px] text-slate-600 dark:text-slate-300 font-mono mt-0.5">
                                📞 {farmer.phone}
                              </p>
                            </div>
                          </div>

                          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-[10px] space-y-1">
                            <div className="flex justify-between">
                              <span className="text-slate-500 dark:text-slate-400">Total Owned Land:</span>
                              <strong className="text-slate-900 dark:text-slate-100">{farmer.totalAcresOwned} Acres</strong>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500 dark:text-slate-400">Total Cultivable Land:</span>
                              <strong className="text-emerald-600 dark:text-emerald-400">{farmer.cultivableAcres} Acres</strong>
                            </div>
                            <div className="flex justify-between items-center pt-1 border-t border-slate-200 dark:border-slate-700/60">
                              <span className="text-slate-500 dark:text-slate-400">7/12 Land Title:</span>
                              <span className="text-slate-800 dark:text-slate-200 font-mono font-bold truncate max-w-[150px]">
                                {farmer.landTitleNumber.split("(")[0]}
                              </span>
                            </div>
                          </div>

                          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-[10px] space-y-1.5">
                            <span className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block text-[9px]">
                              Seasonal Crop Yields (Authenticity Validated):
                            </span>
                            <div className="flex justify-between">
                              <span className="text-slate-600 dark:text-slate-300 font-semibold truncate max-w-[150px]">
                                Kharif: {farmer.kharifCropDetails.crop.split(" ")[0]}
                              </span>
                              <strong className="text-slate-900 dark:text-slate-100 font-mono">
                                {farmer.kharifCropDetails.yieldPerAcreQtl} Qtl/ac ({farmer.kharifCropDetails.totalYieldQtl} Qtl)
                              </strong>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-600 dark:text-slate-300 font-semibold truncate max-w-[150px]">
                                Rabi: {farmer.rabiCropDetails.crop.split(" ")[0]}
                              </span>
                              <strong className="text-slate-900 dark:text-slate-100 font-mono">
                                {farmer.rabiCropDetails.yieldPerAcreQtl} Qtl/ac ({farmer.rabiCropDetails.totalYieldQtl} Qtl)
                              </strong>
                            </div>
                            <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700/60 font-mono">
                              <span className="text-slate-500 dark:text-slate-400">Gross Farm Revenue:</span>
                              <strong className="text-emerald-600 dark:text-emerald-400">
                                ₹{farmer.annualGrossFarmIncome.toLocaleString()}
                              </strong>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[10px]">
                            <div>
                              <span className="text-emerald-700 dark:text-emerald-300 block text-[9px]">Satellite NDVI Vigor</span>
                              <strong className="text-emerald-800 dark:text-emerald-200 font-mono">
                                {(farmer.satelliteNdvi * 100).toFixed(0)}% Healthy
                              </strong>
                            </div>
                            <div>
                              <span className="text-emerald-700 dark:text-emerald-300 block text-[9px]">CIBIL Credit Score</span>
                              <strong className="text-emerald-800 dark:text-emerald-200 font-mono">
                                {farmer.creditScore} (High)
                              </strong>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pt-1 border-t border-border">
                            <button
                              onClick={() => {
                                const nearest = findOfficesWithinRadius(farmer.coords, 30);
                                if (nearest.length > 0) {
                                  handleFarmerNavigateToOffice(nearest[0]);
                                }
                              }}
                              className="flex-1 py-2 text-[10px] font-bold rounded-lg bg-secondary hover:bg-accent text-foreground flex items-center justify-center gap-1 cursor-pointer transition-colors"
                            >
                              <Building2 className="size-3 text-primary" />
                              Nearest Bank
                            </button>
                            <button
                              onClick={() => {
                                setCalcModalOpen(true);
                              }}
                              className="flex-1 py-2 text-[10px] font-bold rounded-lg bg-primary hover:bg-primary/90 text-white flex items-center justify-center gap-1 shadow-xs cursor-pointer transition-colors"
                            >
                              <Calculator className="size-3" />
                              KCC Calc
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
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 max-w-md w-full px-4 pointer-events-auto">
              <div className="bg-card/95 backdrop-blur-md px-4 py-2.5 rounded-xl border border-primary/30 shadow-xl flex items-center justify-between text-xs text-foreground">
                <div className="flex items-center gap-2 truncate">
                  <Navigation className="size-4 text-primary shrink-0 animate-pulse" />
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

          {/* Floating Live Telemetry HUD */}
          <div className="absolute bottom-4 left-4 z-10 pointer-events-none hidden md:block">
            <div className="bg-card/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-border shadow-lg text-[11px] font-mono text-muted-foreground flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <Compass className="size-3 text-emerald-500 animate-spin" style={{ animationDuration: "16s" }} />
                <span>Center: {viewport.center[1].toFixed(4)}°N, {viewport.center[0].toFixed(4)}°E</span>
              </div>
              <span>Zoom: {viewport.zoom.toFixed(1)}</span>
              <span>Pitch: {viewport.pitch.toFixed(0)}°</span>
            </div>
          </div>
        </main>
      </div>

      {/* Interactive Modals */}
      <LoanCalculatorModal
        isOpen={calcModalOpen}
        onClose={() => setCalcModalOpen(false)}
        initialAcres={selectedFarmer?.cultivableAcres || 4.5}
        initialCrop={selectedFarmer?.primaryCrop || "Wheat / Paddy"}
        onApplyDirect={() => {
          handleOpenApplyWithOffice();
        }}
      />

      <ApplyLoanModal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        defaultOfficeId={applyOfficeId}
        defaultAmount={selectedFarmer?.requestedLoanAmount || 250000}
        onSuccess={(data) => {
          setFarmersList((prev) => [
            {
              id: `farmer-new-${Date.now()}`,
              name: data.farmerName as string,
              gender: "male",
              relationType: "s/o",
              fatherName: "Applicant",
              photoUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
              farmImageUrl: "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=600&auto=format&fit=crop&q=80",
              village: data.village as string,
              panchayat: `${data.village} Panchayat`,
              district: data.district as string,
              state: data.state as string,
              coords: [
                selectedFarmer.coords[0] + (Math.random() - 0.5) * 0.05,
                selectedFarmer.coords[1] + (Math.random() - 0.5) * 0.05,
              ],
              phone: data.phone as string,
              aadhaarMasked: "XXXX-XXXX-9999",
              pmKisanId: "PMK-APP-2026-90",
              totalAcresOwned: data.landAcres as number,
              cultivableAcres: data.landAcres as number,
              uncultivatedAcres: 0,
              landTitleNumber: "7/12 Khasra Portal Verified 2026",
              bhuNakshaVerified: true,
              primaryCrop: selectedFarmer.primaryCrop,
              secondaryCrop: "Allied Crop",
              cropSeason: "Rabi",
              kharifCropDetails: {
                crop: selectedFarmer.primaryCrop,
                yieldPerAcreQtl: 25.0,
                totalYieldQtl: (data.landAcres as number) * 25.0,
                marketPricePerQtl: 2320,
                estimatedRevenue: (data.landAcres as number) * 25.0 * 2320,
              },
              rabiCropDetails: {
                crop: "Wheat / Mustard",
                yieldPerAcreQtl: 20.0,
                totalYieldQtl: (data.landAcres as number) * 20.0,
                marketPricePerQtl: 2425,
                estimatedRevenue: (data.landAcres as number) * 20.0 * 2425,
              },
              annualGrossFarmIncome: (data.landAcres as number) * 110000,
              soilHealthScore: 82,
              soilType: "Alluvial Loam",
              soilNutrientProfile: "N: Optimal, P: High, K: Medium, OC: 0.82%",
              irrigationType: "Canal",
              satelliteNdvi: 0.78,
              kccCardHolder: false,
              kccLimitSanctioned: 0,
              requestedLoanAmount: data.loanAmount as number,
              loanPurpose: data.purpose as string,
              creditScore: 745,
              riskCategory: "Low",
              applicationStatus: "Under Review",
              applicationId: data.applicationId as string,
              nearestOfficeId: data.selectedOfficeId as string,
              landRecordVerified: true,
              kycBiometricVerified: true,
              loanOfficerRemarks: "Newly applied. Auto pre-qualified. Awaiting branch officer field inspection.",
            },
            ...prev,
          ]);
        }}
      />
    </div>
  );
}

export default function AgriGeospatialPlatform() {
  return (
    <Suspense fallback={
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-3">
          <Sprout className="h-6 w-6 animate-spin text-emerald-500" />
          <span className="text-sm font-medium">Loading AgriVeda AI...</span>
        </div>
      </div>
    }>
      <AgriDashboardContent />
    </Suspense>
  );
}
