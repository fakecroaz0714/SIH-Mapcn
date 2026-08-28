# 🌾 AgriVeda AI — Kisan Credit & Geospatial Decision Intelligence Platform

> **Smart India Hackathon (SIH)** • Geospatial Agricultural Credit, Farmer Authenticity Verification & Route Optimization Engine.

---

## 📖 Overview

**AgriVeda AI** replaces traditional static agricultural modules with an **interactive, role-exclusive geospatial platform**. Built with Next.js, MapLibre GL, and Dijkstra's Shortest Path Routing Engine, it connects **Farmers**, **Loan Officers**, **Agricultural Students/Researchers**, and **Apex Institutes (NABARD/ICAR)** in a unified spatial environment.

---

## ✨ Key Features

### 1. 🛣️ Dijkstra On-Road Shortest Path Routing Engine
- **Turn-by-Turn Geometry**: Replaces direct straight lines with realistic on-road highway, state road, and local road trajectories.
- **Priority Queue Graph Solver**: Custom implementation of **Dijkstra's Algorithm** with min-heap priority queues, weighted junction graphs, and Catmull-Rom curve smoothing.
- **Live OSRM Integration**: Fetches real driving routes from the OpenStreetMap road network with fallback to internal graph solvers.
- **Multi-Stop Inspection Circuit**: Calculates the optimal driving loop for loan officers inspecting multiple applicant farms in one trip:
  $$\text{Bank Branch} \longrightarrow \text{Farm 1} \longrightarrow \text{Farm 2} \longrightarrow \text{Farm 3} \longrightarrow \text{Bank Branch}$$

### 2. 👥 4 Role-Exclusive Workspaces
| Role | Route | Key Capabilities |
| :--- | :--- | :--- |
| **🌾 Farmer Portal** | [`/farmer`](http://localhost:3000/farmer) | 30 km loan branch search, 4% KCC loan calculator, 1-click on-road navigation, instant application modal. |
| **🏦 Loan Officer Desk** | [`/loan-officer`](http://localhost:3000/loan-officer) | State-exclusive jurisdiction queue, CIBIL credit meter, BhuNaksha 7/12 land validation, satellite NDVI vigor check, sanction/disburse actions. |
| **🎓 Student & Researcher** | [`/researcher`](http://localhost:3000/researcher) | Agro-climatic zone overlays, ICAR research institutes layer, agronomic yield metrics, and CSV/GeoJSON data export. |
| **🏢 Institute & NABARD** | [`/institute`](http://localhost:3000/institute) | District credit deficit scoring, AIF/PM-KUSUM priority zone maps, refinance allocation pipeline. |
| **🌐 Master Gateway** | [`/`](http://localhost:3000) | Persona selector gateway with cross-role telemetry HUD and style switchers. |

### 3. 👤 Verified Multi-State Farmer Network
- **25+ Farmers across 10 Agricultural States** (Punjab, Maharashtra, UP, Karnataka, Tamil Nadu, Gujarat, Andhra Pradesh, MP, Rajasthan, Haryana).
- **Gender-Accurate Profiles**: Male and female farmers with genuine human face portraits and proper parentage/spouse titles (`s/o`, `d/o`, `w/o`).
- **Authenticity Data Points**:
  - Total Owned Land vs. Cultivable Acres
  - Khasra / Khatauni / 7/12 / RTC Land Title Numbers
  - Seasonal Yield Records (Kharif, Rabi, Zaid) & Gross Farm Revenue
  - Soil Health Scores & N-P-K Organic Carbon Profiles
  - Satellite NDVI Vigor Indices & CIBIL Credit Scores

### 4. 🏛️ Agricultural Banking & Credit Network
- **25+ Loan Offices** across Commercial Banks (SBI, PNB, BOB, Canara), RRBs, PACS, and NABARD Regional Hubs.
- Real branch manager names, photos, direct contact phones, and IFSC codes.
- 4.0% KCC subsidized rate tracking, sanction turnaround metrics, and available credit pool monitoring.

### 5. 🔬 ICAR Apex Research & Academic Hub
- **10 National & International Institutes**:
  - ICAR - Indian Agricultural Research Institute (IARI Pusa, Delhi)
  - Punjab Agricultural University (PAU Ludhiana)
  - ICRISAT (Hyderabad)
  - Tamil Nadu Agricultural University (TNAU Coimbatore)
  - Mahatma Phule Krishi Vidyapeeth (MPKV Rahuri)
  - ICAR - Indian Institute of Sugarcane Research (IISR Lucknow)
  - ICAR - Central Arid Zone Research Institute (CAZRI Jodhpur)
  - ICAR - Central Institute of Agricultural Engineering (CIAE Bhopal)
  - University of Agricultural Sciences (UAS Dharwad)
  - ICAR - National Dairy Research Institute (NDRI Karnal)

---

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router & Turbopack)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS v4 + Dark/Light Theme Support
- **Mapping**: MapLibre GL + Free Carto Vector Styles + GeoJSON Layers
- **Icons**: Lucide React
- **Routing Engine**: Custom Dijkstra Graph Algorithm + OSRM Driving API

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ installed
- npm / yarn / pnpm

### Installation
```bash
# Clone the repository
git clone https://github.com/fakecroaz0714/SIH-Mapcn.git

# Navigate into the project folder
cd SIH-Mapcn

# Install dependencies
npm install
```

### Running Locally
```bash
# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Building for Production
```bash
npm run build
npm run start
```

---

## 📁 Project Structure

```
├── src/
│   ├── app/
│   │   ├── farmer/page.tsx          # Dedicated Farmer Portal
│   │   ├── loan-officer/page.tsx    # Dedicated Loan Officer Desk
│   │   ├── researcher/page.tsx      # Dedicated Researcher Hub
│   │   ├── institute/page.tsx       # Dedicated NABARD/Institute Portal
│   │   ├── globals.css              # Theme variables & MapLibre resets
│   │   ├── layout.tsx               # Root application layout
│   │   └── page.tsx                 # Master Dashboard Gateway
│   ├── components/
│   │   ├── agri/
│   │   │   ├── apply-loan-modal.tsx       # Fast-track KCC application modal
│   │   │   ├── farmer-view.tsx            # Farmer sidebar & nearest banks
│   │   │   ├── institute-view.tsx         # NABARD credit allocation panel
│   │   │   ├── loan-calculator-modal.tsx  # 4% KCC loan calculator
│   │   │   ├── loan-officer-view.tsx      # Loan officer verification desk
│   │   │   └── researcher-view.tsx        # Academic research & ICAR panel
│   │   ├── ui/
│   │   │   └── map.tsx                    # MapLibre GL wrapper & marker primitives
│   │   └── theme-provider.tsx             # Dark / Light theme provider
│   ├── data/
│   │   └── agri-data.ts             # Farmer, Bank, ICAR, and GeoJSON datasets
│   └── lib/
│       ├── dijkstra-routing.ts      # Dijkstra algorithm on-road routing engine
│       └── utils.ts                 # Classname & styling utilities
├── package.json
└── README.md
```

---

## 📄 License

This project is developed for the **Smart India Hackathon (SIH)**. All rights reserved.
