# AGROECOSYSTEM Simulation — Test Report, Findings & Roadmap to True Simulation

**Date:** December 23, 2026  
**Scope:** Automated unit, invariant, accounting, cross-engine parity, and 50-seed Monte Carlo stress testing (500 simulated years per engine) across both the **TypeScript client engine** (`src/services/simulationEngine.ts`) and the **Python FastAPI engine** (`backend/simulation/`).

---

## 1. Executive Summary

| Check | TypeScript Engine (`simulationEngine.ts`) | Python Engine (`backend/simulation/`) |
| :--- | :--- | :--- |
| **Determinism (seed 42, repeat run)** | **PASS** (byte-identical) | **PASS** (byte-identical) |
| **Reset reproducibility (`reset(42)`)** | **PASS** | **PASS** |
| **Horizon clamping (`run(25)` → Yr 10)** | **PASS** (no-op past Yr 10) | **PASS** (no-op past Yr 10) |
| **`step()`×10 vs `run(10)` equivalence** | **PASS** | **PASS** |
| **Edge seeds (`0`, `-7`, `1`, `99999`)** | **PASS** (no `NaN`/`Infinity`/`null`) | **PASS** (`0`, `-7` verified) |
| **Accounting & conservation** | **PASS** (`0` profit/cash/rev/supply drift) | **PASS** (`0` profit/cash errors) |
| **Total cultivated land** | **1,000 ha** (matches basin spec) | **1,055 ha** (**Mismatch** vs 1,000 ha region) |
| **Performance (50 × 10-yr runs)** | **105.63 ms** (~2.1 ms per 10-yr run) | Not benchmarked (runtime uses TS fallback; `fastapi`/`uvicorn` not installed) |
| **Cross-engine schema parity** | Canonical UI schema | **FAIL** (divergent IDs, market, history, units) |
| **Multi-seed realism (50 seeds / 500 yrs)** | **Needs Work** (27.2% monocrop, 33.1% zero-supply) | **Needs Work** (67.4% stress > 1.0, 30.0% zero-supply) |

**Bottom line:** As a *software prototype*, the deterministic simulation loop is mathematically consistent, fast, reproducible, and free of accounting drift or runtime crashes. As a *scientific agricultural simulation*, however, it still behaves like a stylized toy model with several structural flaws—most notably **clairvoyant farmer planting**, **synchronized cobweb monocropping**, **persistent aquifer depletion**, **monotonic soil decline without active management**, and **two diverging engine implementations**.

---

## 2. Detailed Test Results

### 2.1 Invariant, Boundary & Accounting Tests

- **Determinism & Reset:** Identical `seed=42` runs match byte-for-byte in both engines; `reset(42)` restores `current_year = 0` and reproduces identical 10-year outputs.
- **Horizon Clamping:** Calling `run(25)` stops cleanly at Year 10; calling `step()` afterwards leaves `current_year = 10` and `history.length = 10`.
- **Conservation & Ledger Checks (Seed 42, Year 10):**
  - TypeScript: `totalLand = 1,000 ha`, `sumCropCount = 10`, `sumSupplies = 3,026.2 t` = `totalProduction = 3,026.2 t` (`supplyDrift = 0`), `profitMismatch = 0`, `cashMismatch = 0`, `revMismatch = 0`.
  - Python: `profit_accounting_errors = 0`, `cash_accounting_errors = 0`, **but** `farmer_area_sum = 1,055.0 ha` while `environment.area = 1,000.0 ha` (+5.5% mismatch).
- **Year 0 Initialization (TS):** `weather_condition = "Baseline"`, `water_availability = 1`.
- **Internal Soil Drift (Python):** At Seed 42 Year 10, `environment.soil.fertility` (regional `SoilModel`) reads **0.708**, whereas `history[-1].soil_fertility` (mean of farmer parcels) reads **0.668** — a **0.040 discrepancy** between two soil-health figures reported for the same basin in the same snapshot.

### 2.2 Seed 42 Ten-Year Trace (TypeScript Engine — Active Runtime)

| Yr | Condition | Rain (mm) | Temp (°C) | Storage (k m³) | Usage (k m³) | Stress | Soil | Prod (t) | Avg Profit ($) | Mix (W/R/M) | Prices ($/t: W / R / M) |
| ---: | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :--- |
| 1 | Favorable | 640.4 | 21.0 | 335 | 1,025 | 0.75 | 0.832 | 4,339 | 55,623 | 4 / 3 / 3 | 214.84 / 364.53 / 227.19 |
| 2 | Favorable | 707.6 | 21.3 | 186 | 1,055 | 1.10 | 0.809 | 4,137 | 49,712 | 3 / 5 / 2 | 282.68 / 264.89 / 266.43 |
| 3 | Drought | 467.0 | 23.2 | **120** | 642 | 0.90 | 0.798 | 3,789 | 30,079 | 7 / **0** / 3 | 175.39 / **651.00** / 244.51 |
| 4 | Normal | 488.4 | 23.0 | **120** | 611 | 1.96 | 0.779 | 3,752 | 47,635 | 4 / 3 / 3 | 235.35 / 426.56 / 232.61 |
| 5 | Favorable | 666.0 | 22.1 | 145 | 822 | 1.00 | 0.760 | 3,993 | 51,471 | 4 / 3 / 3 | 228.70 / 384.30 / 232.81 |
| 6 | Excessive Rainfall | 926.1 | 20.1 | 203 | 1,153 | 1.15 | 0.728 | 3,592 | **-6,387** | **0 / 10 / 0** | **483.00** / 188.21 / **430.50** |
| 7 | Normal | 610.6 | 22.6 | 352 | 621 | 0.64 | 0.712 | 4,029 | 27,046 | 4 / **0** / 6 | 231.32 / **651.00** / 175.23 |
| 8 | Favorable | 719.2 | 21.6 | 191 | 1,083 | 1.81 | 0.680 | 3,200 | **-9,821** | **0 / 10 / 0** | **483.00** / 200.59 / **430.50** |
| 9 | Drought | 455.1 | 24.1 | **120** | 632 | 0.97 | 0.668 | 3,074 | 23,153 | 7 / **0** / 3 | 195.57 / **651.00** / 277.19 |
| 10 | Normal | 761.8 | 21.4 | 165 | 936 | 1.96 | 0.636 | 3,026 | **-11,409** | **0 / 10 / 0** | **483.00** / 206.83 / **430.50** |

*Notable observation:* Years 6, 8, and 10 all trigger a synchronized **100% Rice stampede** (chasing the capped $651/t price from the preceding year), immediately causing a Rice glut, pushing Wheat and Maize to their 2.1× price ceilings ($483 and $430.50), depleting soil sharply (-0.032/yr), and inflicting negative average farm profit (-$6k to -$11k).

### 2.3 Multi-Seed Monte Carlo Audit (50 Seeds × 10 Years = 500 Simulated Years)

| Metric | TypeScript Engine | Python Engine | Interpretation |
| :--- | ---: | ---: | :--- |
| Unique weather trajectories | 50 / 50 | 50 / 50 | Seed noise varies outcomes cleanly |
| **Monocrop years (all 10 agents same crop)** | **136 (27.2%)** | **41 (8.2%)** | Severe herd behavior / lack of risk diversification |
| **Zero-supply crop-year events** | **496 / 1,500 (33.1%)** | **450 / 1,500 (30.0%)** | Staple crops vanish in nearly 1 in 3 crop-years |
| **Price ceiling hits (2.1× base price)** | **506** | **454** | Market frequently saturates artificial upper clamp |
| **Price floor hits (0.6× base price)** | **19** | **4** | Supply gluts occasionally slam lower clamp |
| **Water stress ratio > 1.0 years** | **226 (45.2%)** | **337 (67.4%)** | Basin is chronically over-allocated |
| **Maximum water stress observed** | **4.20** | **5.25** | Extreme deficit spikes |
| **Aquifer floor hits (120k m³)** | **117 (23.4%)** | N/A (not logged in history) | Storage hits hard minimum clamp nearly 1 in 4 yrs |
| **Negative mean-profit years** | **117 (23.4%)** | **41 (8.2%)** | Driven by synchronized crop-chasing gluts |
| **Agent bankruptcies (`cash < 0`)** | **0** | **0** | High baseline cash & positive avg profit mask solvency risk |
| **Mean soil fertility at Year 10** | **0.647** (0.631–0.667) | **0.669** | Monotonic downward drift (~24% loss in 10 yrs) |
| **Mean annual profit (all seeds)** | **$23,931** | **$21,016** | Healthy on average, highly volatile year-to-year |
| **Crop share (W / R / M)** | 36.4% / 38.4% / 25.2% | 42.3% / 25.6% / 32.1% | TS skews heavier toward Rice; Python toward Wheat |
| **Condition distribution (500 yrs)** | Fav 195, Norm 153, Drought 96, ExRain 50, Heat 6 | Fav 205, Norm 145, Drought 100, ExRain 50, **Heat 0** | Python's `if/elif` masks `Heat Stress` whenever `Drought` occurs |

---

## 3. Critical Bugs & Structural Discrepancies Found

1. **Clairvoyant Planting (Step-Ordering Flaw — Both Engines):**  
   Farmers decide what to plant using the **current year's actual realized `rainfall`** rather than a seasonal forecast, multi-year climate expectation, or lagged observation. Real farmers cannot observe full-season rainfall before sowing.
2. **Synchronized Cobweb Stampedes & Artificial Price Clamps (Both Engines):**  
   Because all 10 farmers run the exact same deterministic argmax policy against the exact same spot price, whenever one crop hits zero supply and spikes to `2.1×` base price ($651/t Rice), *everyone* switches into it next season simultaneously—producing 27.2% monocrop years (TS) and 33.1% zero-supply crop-year events.
3. **Dual-Engine Drift & Schema Mismatch:**  
   The TypeScript engine and Python backend do not share a single specification:
   - Land area: **1,000 ha** (TS) vs **1,055 ha** (Python).
   - `farmer.id`: `1..10` number (TS) vs `"F1".."F10"` string (Python).
   - `grid_position`: `[row, col]` tuple (TS) vs `{"row", "col"}` object (Python).
   - `market`: flat `{prices, base_prices, supplies, demands, elasticity}` (TS) vs nested `{Wheat: {...}, ...}` (Python).
   - `history`: Python omits `rainfall_mm`, `temp_c`, `condition`, `water_storage_m3`, and `market_supplies`.
   - Parameters: Different `BASELINE_DEMANDS` (`1450/1450/1950` vs `1200/1500/1800`), noise amplitude (`±45 mm` vs `±20 mm`), and recharge/depletion rates.
   - Python internal soil state diverges between `SoilModel` (`0.708`) and farmer mean (`0.668`).
4. **Hardcoded `Heat Stress` Masking (Python `weather.py`):**  
   `Heat Stress` never triggered across 500 simulated years because `if rainfall < 480.0: "Drought"` short-circuits `elif temperature > 23.5: "Heat Stress"`. Compound events (drought + heatwave) should be represented as multi-label/simultaneous stresses rather than mutually exclusive strings.
5. **No `fastapi` / `uvicorn` in Runtime Environment:**  
   The Python backend cannot start inside this container (`No module named 'fastapi'`, no `pip`). The Vite app cleanly skips spawning it and executes solely on the TypeScript engine.
6. **Binary Whole-Farm Allocation:**  
   Every farmer plants 100% of their land (60–150 ha) in a single crop. Real commercial farmers split acreage across multiple crops to hedge weather and price risk.
7. **Missing Soil Recovery & Active Management:**  
   Natural regeneration is a fixed constant (`0.018/yr`), while crop depletion ranges from `0.025` to `0.050/yr`. Soil fertility can therefore **only go down** over time—there is no nitrogen/phosphorus/potassium budgeting, fertilizer investment, cover cropping, or fallow option.
8. **Static Financial & Market World:**  
   There are no storage/grain silos across years, no external regional/global trade prices, no input-cost inflation (fuel, seed, fertilizer, irrigation energy), no credit/interest/debt, no crop insurance, and no bankruptcy or land-transfer mechanics.
9. **Fixed 10-Year Hardcoded Climate Shock Schedule:**  
   Both engines hardcode the exact same climate shocks for Years 1–10 (Year 3 & 9 drought, Year 6 excessive rain), preventing genuine long-horizon (30–50 yr) stochastic climate-regime testing or scenario selection (RCP/SSP projections).
10. **Disconnected Spatial Grid:**  
    Farmers carry `grid_position` coordinates, but there is no spatial modeling—no upstream/downstream water diversion priority, no shared aquifer drawdown gradient, no neighbor social learning, and no localized weather or pest spread.

---

## 4. Roadmap: What Needs to Be Improved to Reach True Simulation

### Priority 1 — Fix Core Causal & Behavioral Validity (High Impact)
1. **Eliminate Clairvoyant Decisions:** Separate *planting-time information* (lagged weather, noisy seasonal forecast with explicit skill error, lagged futures prices) from *harvest-time realization*.
2. **Introduce Portfolio Allocation:** Replace all-or-nothing single-crop argmax with **multi-crop fractional land allocation** (e.g., softmax/logit choice or mean-variance risk optimization) so farmers hedge risk and eliminate 27% basin-wide monocropping.
3. **Add Individualized Beliefs & Noise:** Give agents heterogeneous price expectations (adaptive, naive, trend-following, moving-average) and decision inertia to dampen artificial cobweb cycles.
4. **Unify to One Source of Truth:** Define one canonical JSON schema and parameter configuration (e.g., `simulation_config.json`) shared by both TS and Python engines, with automated cross-engine parity tests in CI.

### Priority 2 — Upgrade Biophysical Realism (Agronomy & Hydrology)
5. **Process-Based Daily/Monthly Water Balance:** Move from annual lump-sum arithmetic to sub-seasonal stages (planting, vegetative, flowering, grain-fill), tracking evapotranspiration (Penman-Monteith / Hargreaves approximation), soil water-holding capacity, runoff, seepage, and irrigation efficiency.
6. **Multi-Nutrient Soil Model:** Replace the single `soil_fertility` scalar with N/P/K balances, soil organic carbon (SOC), pH, salinity (from groundwater irrigation), plus active farmer inputs (fertilizer, cover crops, legume rotation, no-till, fallow).
7. **Compound Weather & Climate Scenarios:** Replace hardcoded Year 1–10 shocks with stochastic Markov/AR(1) climate generators supporting selectable scenarios (Baseline, Hot/Dry SSP2-4.5, Extreme Variability SSP5-8.5) and explicit compound extremes (heat + drought simultaneously).
8. **Pests, Disease & Yield Curves:** Add monoculture-triggered pest/disease pressure (giving crop rotation real biophysical payoff) and smooth non-linear degree-day / frost / heat-spike yield response curves.

### Priority 3 — Upgrade Economic, Institutional & Social Dynamics
9. **Dynamic Markets & Grain Storage:** Add carry-over grain inventories, futures/forward contracting, transport costs, and elastic links to an exogenous global commodity price so local zero-supply does not simply teleport prices to a hard `2.1×` cap.
10. **Full Farm Economics & Solvency:** Add variable input costs (seed, fertilizer, pumping energy scaled by aquifer depth!), fixed overhead, working-capital credit/debt, crop insurance payouts, and bankruptcy/exit or land-lease consolidation.
11. **Water Governance & Policy Levers:** Introduce actionable researcher policy controls: groundwater extraction caps, tiered water pricing, crop subsidies, drought relief, carbon credits, and drip-irrigation adoption incentives.
12. **Spatial & Multi-Agent Coupling:** Activate the spatial grid for upstream/downstream canal access, localized aquifer cones of depression, and neighbor-to-neighbor imitation/information sharing.

### Priority 4 — Validation, Calibration & Tooling
13. **Empirical Calibration & Backtesting:** Benchmark crop yield, water use (m³/t), and price volatility ranges against public agronomic datasets (e.g., FAOSTAT, USDA NASS) rather than hand-tuned prototype constants.
14. **Sensitivity Analysis & Batch Runner:** Build a headless Monte Carlo / Sobol sensitivity runner to sweep parameters across 500+ seeds, compare policies side by side, and export CSV/JSON experiment bundles.
15. **Automated Test Suite in Repo:** Convert these diagnostic checks into permanent Vitest/Pytest suites asserting conservation laws, bounds, determinism, schema parity, and realism thresholds (e.g., monocrop rate < 5%, aquifer depletion warnings).
16. **Phase 2 Policy Plug-In Readiness:** Once the deterministic rules and observation/action interfaces are causally clean, plug in alternative policies (behavioral heuristics, RL agents, or LLM-driven farmer agents) behind the exact same `FarmerPolicy` contract for controlled A/B benchmarking.

---

## 5. GitHub Upload Status

- **Workspace status:** This environment is not initialized as a local Git repository and has no Git remote configured (`fatal: not a git repository`).
- **Action needed:** This full test report has been saved to `SIMULATION_TEST_REPORT.md` in the project root. Use the **GitHub** button in the chat/workspace toolbar to connect and push the repository—including this report—to your GitHub account.
