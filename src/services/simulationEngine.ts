/**
 * AGROECOSYSTEM - Deterministic Simulation Engine
 * Complete 15-step agricultural research model aligned with the Python backend specification.
 */
import {
  SimulationState,
  CropDefinition,
  FarmerAgent,
  EventLog,
  HistoryPoint,
} from '../types/simulation';

export const CROPS: Record<string, CropDefinition> = {
  Wheat: {
    name: 'Wheat',
    base_yield: 3.8,
    water_requirement: 4200, // 420 mm/season (1 mm over 1 ha = 10 m³)
    min_temp: 12.0,
    optimal_temp: 20.0,
    max_temp: 32.0,
    base_cost: 420.0,
    base_price: 230.0,
    soil_depletion: 0.025,
    drought_tolerance: 0.75,
  },
  Rice: {
    name: 'Rice',
    base_yield: 5.2,
    water_requirement: 9800, // 980 mm/season
    min_temp: 18.0,
    optimal_temp: 26.0,
    max_temp: 38.0,
    base_cost: 740.0,
    base_price: 310.0,
    soil_depletion: 0.050,
    drought_tolerance: 0.20,
  },
  Maize: {
    name: 'Maize',
    base_yield: 5.8,
    water_requirement: 6200, // 620 mm/season
    min_temp: 15.0,
    optimal_temp: 24.0,
    max_temp: 35.0,
    base_cost: 580.0,
    base_price: 205.0,
    soil_depletion: 0.040,
    drought_tolerance: 0.50,
  },
};

const BASELINE_DEMANDS: Record<string, number> = {
  Wheat: 1450.0,
  Rice: 1450.0,
  Maize: 1950.0,
};

const PRICE_ELASTICITY = 0.55;
const BASELINE_RAINFALL = 650.0;
const BASELINE_TEMP = 21.5;
const BASE_WATER_CAPACITY = 850000.0;

// Calibrated 10-year climate shock schedule mirroring backend/simulation/weather.py
const CLIMATE_SHOCKS: Record<number, { rain_mult: number; temp_shift: number }> = {
  1: { rain_mult: 1.02, temp_shift: 0.2 },   // baseline stable
  2: { rain_mult: 1.15, temp_shift: -0.4 },  // favorable moisture
  3: { rain_mult: 0.65, temp_shift: 2.1 },   // severe regional drought & heat
  4: { rain_mult: 0.78, temp_shift: 1.4 },   // lingering dry conditions
  5: { rain_mult: 1.05, temp_shift: 0.1 },   // return to normal
  6: { rain_mult: 1.38, temp_shift: -0.8 },  // excessive rainfall & waterlogging risk
  7: { rain_mult: 0.88, temp_shift: 0.9 },   // moderate dry spell
  8: { rain_mult: 1.08, temp_shift: -0.2 },  // balanced conditions
  9: { rain_mult: 0.70, temp_shift: 2.4 },   // secondary drought shock
  10: { rain_mult: 1.12, temp_shift: -0.1 }, // stabilization year
};

function pseudoRandom(seed: number, step: number): number {
  const x = Math.sin(seed * 9301 + step * 49297 + 233280) * 10000;
  return x - Math.floor(x);
}

export function createInitialFarmers(): FarmerAgent[] {
  // Sums to exactly 1,000 ha across 10 heterogeneous commercial farm agents
  const specs = [
    { id: 1, name: 'Avery Henderson', land_area: 120, experience: 24, risk_tolerance: 0.22, crop: 'Wheat', cash: 45000, fertility: 0.88 },
    { id: 2, name: 'Mateo Morales', land_area: 80, experience: 18, risk_tolerance: 0.78, crop: 'Rice', cash: 32000, fertility: 0.84 },
    { id: 3, name: 'Clara Johansson', land_area: 150, experience: 12, risk_tolerance: 0.52, crop: 'Maize', cash: 58000, fertility: 0.82 },
    { id: 4, name: 'Darius Vance', land_area: 60, experience: 31, risk_tolerance: 0.18, crop: 'Wheat', cash: 22000, fertility: 0.87 },
    { id: 5, name: 'Elena Rostova', land_area: 110, experience: 16, risk_tolerance: 0.85, crop: 'Rice', cash: 41000, fertility: 0.86 },
    { id: 6, name: 'Kiran Patel', land_area: 90, experience: 9, risk_tolerance: 0.58, crop: 'Maize', cash: 36000, fertility: 0.83 },
    { id: 7, name: 'Tariq Al-Mansoor', land_area: 140, experience: 21, risk_tolerance: 0.32, crop: 'Wheat', cash: 52000, fertility: 0.85 },
    { id: 8, name: 'Nadia Chen', land_area: 70, experience: 15, risk_tolerance: 0.72, crop: 'Rice', cash: 29000, fertility: 0.89 },
    { id: 9, name: 'Liam O’Connor', land_area: 100, experience: 8, risk_tolerance: 0.48, crop: 'Maize', cash: 39000, fertility: 0.81 },
    { id: 10, name: 'Sora Takahashi', land_area: 80, experience: 26, risk_tolerance: 0.28, crop: 'Wheat', cash: 31000, fertility: 0.86 },
  ];

  return specs.map((s, idx) => ({
    id: s.id,
    name: s.name,
    land_area: s.land_area,
    cash: s.cash,
    experience: s.experience,
    risk_tolerance: s.risk_tolerance,
    preferred_crop: s.crop,
    current_crop: s.crop,
    crop_area: s.land_area,
    yield_per_ha: 0.0,
    total_production: 0.0,
    revenue: 0.0,
    cost: 0.0,
    profit: 0.0,
    soil_fertility: s.fertility,
    grid_position: [Math.floor(idx / 5), idx % 5],
    water_satisfaction: 1.0,
    historical_profits: [],
    historical_crops: [],
  }));
}

export class DeterministicSimulationEngine {
  private currentYear: number = 0;
  private maxYears: number = 10;
  private seed: number;
  private farmers: FarmerAgent[];
  private history: HistoryPoint[] = [];
  private eventLogs: EventLog[] = [];
  private waterStorageM3: number = BASE_WATER_CAPACITY;
  private waterAvailability: number = 1.0;
  private marketPrices: Record<string, number> = {
    Wheat: CROPS.Wheat.base_price,
    Rice: CROPS.Rice.base_price,
    Maize: CROPS.Maize.base_price,
  };
  private rainfall: number = BASELINE_RAINFALL;
  private temperature: number = BASELINE_TEMP;
  private weatherCondition: string = 'Baseline';
  private rainfallAnomalyPct: number = 0.0;
  private temperatureAnomaly: number = 0.0;
  private soilMoisture: number = 0.65;
  private soilQuality: number = 0.82;

  constructor(seed: number = 42) {
    this.seed = seed;
    this.farmers = createInitialFarmers();
    this.recordBaseline();
  }

  private recordBaseline() {
    this.eventLogs.push({
      year: 0,
      title: 'Simulation Initialized',
      condition: 'Baseline',
      summary: `10 commercial farmer agents initialized across 1,000 ha regional basin. Baseline aquifer storage: ${(this.waterStorageM3 / 1000).toFixed(0)}k m³. Random seed: ${this.seed}.`,
      key_metrics: {
        rainfall_mm: BASELINE_RAINFALL,
        temp_c: BASELINE_TEMP,
        soil_fertility: this.getMeanSoilFertility(),
        water_storage_m3: BASE_WATER_CAPACITY,
      },
    });
  }

  private getMeanSoilFertility(): number {
    return parseFloat(
      (this.farmers.reduce((acc, f) => acc + f.soil_fertility, 0) / this.farmers.length).toFixed(3)
    );
  }

  public reset(seed: number = 42): SimulationState {
    this.seed = seed;
    this.currentYear = 0;
    this.farmers = createInitialFarmers();
    this.history = [];
    this.eventLogs = [];
    this.waterStorageM3 = BASE_WATER_CAPACITY;
    this.waterAvailability = 1.0;
    this.marketPrices = {
      Wheat: CROPS.Wheat.base_price,
      Rice: CROPS.Rice.base_price,
      Maize: CROPS.Maize.base_price,
    };
    this.rainfall = BASELINE_RAINFALL;
    this.temperature = BASELINE_TEMP;
    this.weatherCondition = 'Baseline';
    this.rainfallAnomalyPct = 0.0;
    this.temperatureAnomaly = 0.0;
    this.soilMoisture = 0.65;
    this.soilQuality = 0.82;
    this.recordBaseline();
    return this.getState();
  }

  private selectCropForFarmer(farmer: FarmerAgent): string {
    let bestCrop = farmer.preferred_crop;
    let bestScore = -Infinity;

    for (const [cropName, crop] of Object.entries(CROPS)) {
      const currentPrice = this.marketPrices[cropName] ?? crop.base_price;
      const expectedYield = crop.base_yield * (farmer.soil_fertility / 0.85);
      const expectedProfitPerHa = expectedYield * currentPrice - crop.base_cost;
      const economicWeight = Math.max(100.0, expectedProfitPerHa);

      // Hydrological viability response to rainfall & water availability
      let waterFactor = 1.0;
      if (this.rainfall < 500.0 || this.waterAvailability < 0.70) {
        if (cropName === 'Rice') waterFactor = 0.25;
        else if (cropName === 'Maize') waterFactor = 0.65;
        else if (cropName === 'Wheat') waterFactor = 1.55;
      } else if (this.rainfall > 800.0) {
        if (cropName === 'Rice') waterFactor = 1.45;
        else if (cropName === 'Wheat') waterFactor = 0.80;
      }

      // Heterogeneous risk attitude
      let riskWeight = 1.0;
      if (farmer.risk_tolerance < 0.30) {
        riskWeight = cropName === 'Wheat' ? 1.80 : 0.50;
      } else if (farmer.risk_tolerance < 0.50) {
        riskWeight = cropName === 'Wheat' || cropName === 'Maize' ? 1.30 : 0.75;
      } else if (farmer.risk_tolerance > 0.70) {
        riskWeight = cropName === 'Rice' || cropName === 'Maize' ? 1.40 : 0.70;
      }

      // Specialty/equipment affinity
      const specialtyFactor = cropName === farmer.preferred_crop ? 1.35 : 0.90;

      // Crop rotation damping after 2 consecutive seasons of identical crop
      const recentSame = farmer.historical_crops.slice(-2).filter((c) => c === cropName).length;
      const rotationPenalty = recentSame >= 2 ? 0.75 : 1.0;

      const score = economicWeight * waterFactor * riskWeight * specialtyFactor * rotationPenalty;
      if (score > bestScore) {
        bestScore = score;
        bestCrop = cropName;
      }
    }

    return bestCrop;
  }

  public step(): SimulationState {
    if (this.currentYear >= this.maxYears) return this.getState();
    this.currentYear += 1;
    const year = this.currentYear;

    // -------------------------------------------------------------
    // STEP 1: Generate Weather (climate shock schedule + seeded noise)
    // -------------------------------------------------------------
    const shock = CLIMATE_SHOCKS[year] || { rain_mult: 1.0, temp_shift: 0.0 };
    const rainNoise = (pseudoRandom(this.seed, year * 17) - 0.5) * 90.0; // ±45 mm
    const tempNoise = (pseudoRandom(this.seed, year * 31) - 0.5) * 1.4;  // ±0.7 °C

    this.rainfall = Math.max(240.0, parseFloat((BASELINE_RAINFALL * shock.rain_mult + rainNoise).toFixed(1)));
    this.temperature = parseFloat((BASELINE_TEMP + shock.temp_shift + tempNoise).toFixed(1));
    this.rainfallAnomalyPct = parseFloat((((this.rainfall - BASELINE_RAINFALL) / BASELINE_RAINFALL) * 100.0).toFixed(1));
    this.temperatureAnomaly = parseFloat((this.temperature - BASELINE_TEMP).toFixed(1));

    if (this.rainfall < 480.0) this.weatherCondition = 'Drought';
    else if (this.rainfall > 820.0) this.weatherCondition = 'Excessive Rainfall';
    else if (this.temperature > 23.5) this.weatherCondition = 'Heat Stress';
    else if (this.rainfall >= 600.0 && this.rainfall <= 740.0 && Math.abs(this.temperatureAnomaly) <= 1.0) {
      this.weatherCondition = 'Favorable';
    } else {
      this.weatherCondition = 'Normal';
    }

    // -------------------------------------------------------------
    // STEP 2, 3 & 4: Observe Environment & Select Crops
    // -------------------------------------------------------------
    for (const farmer of this.farmers) {
      farmer.current_crop = this.selectCropForFarmer(farmer);
    }

    // -------------------------------------------------------------
    // STEP 5: Allocate Land
    // -------------------------------------------------------------
    for (const farmer of this.farmers) {
      farmer.crop_area = farmer.land_area;
    }

    // -------------------------------------------------------------
    // STEP 6: Calculate Water Usage & Update Regional Hydrology
    // -------------------------------------------------------------
    // Direct rainfall meets part of crop ET; only supplementary irrigation draws from groundwater/reservoir.
    let totalIrrigationDemandM3 = 0.0;
    for (const farmer of this.farmers) {
      const crop = CROPS[farmer.current_crop];
      const waterReqMm = crop.water_requirement / 10.0;
      const supplementaryDepthMm = Math.max(40.0, waterReqMm - this.rainfall * 0.72);
      // 1 mm over 1 ha = 10 m³; groundwater covers 50% of supplementary demand (surface diversion covers remainder)
      const groundwaterNeed = supplementaryDepthMm * 10.0 * farmer.crop_area * 0.50;
      totalIrrigationDemandM3 += groundwaterNeed;
    }

    // Basin catchment recharge from annual precipitation
    const naturalRecharge = this.rainfall * 10000.0 * 0.14;
    const naturalLoss = BASE_WATER_CAPACITY * 0.10;
    const grossAvailable = Math.max(
      250000.0,
      Math.min(BASE_WATER_CAPACITY * 1.6, this.waterStorageM3 + naturalRecharge - naturalLoss)
    );

    const waterStressRatio = parseFloat((totalIrrigationDemandM3 / Math.max(10000.0, grossAvailable)).toFixed(2));
    const sustainableLimit = grossAvailable * 0.85;
    const actualWaterUsed = Math.round(Math.min(totalIrrigationDemandM3, sustainableLimit));

    this.waterStorageM3 = Math.round(Math.max(120000.0, grossAvailable - actualWaterUsed));
    this.waterAvailability =
      totalIrrigationDemandM3 > 0
        ? Math.max(0.35, Math.min(1.0, actualWaterUsed / totalIrrigationDemandM3))
        : 1.0;

    // -------------------------------------------------------------
    // STEP 7 & 9: Calculate Crop Yield & Production
    // -------------------------------------------------------------
    const cropCounts: Record<string, number> = { Wheat: 0, Rice: 0, Maize: 0 };
    const supplies: Record<string, number> = { Wheat: 0, Rice: 0, Maize: 0 };
    let totalBasinProduction = 0.0;

    for (const farmer of this.farmers) {
      const crop = CROPS[farmer.current_crop];
      cropCounts[crop.name] = (cropCounts[crop.name] || 0) + 1;
      farmer.water_satisfaction = parseFloat(this.waterAvailability.toFixed(2));

      const waterReqMm = crop.water_requirement / 10.0;
      const neededIrrigation = Math.max(0.0, waterReqMm - this.rainfall);
      const suppliedIrrigation = neededIrrigation * Math.max(0.20, Math.min(1.0, this.waterAvailability));
      const totalWaterReceived = this.rainfall + suppliedIrrigation;
      const waterRatio = totalWaterReceived / waterReqMm;

      let waterFactor = 1.0;
      if (waterRatio >= 1.0) {
        if (waterRatio > 1.45) {
          const excess = waterRatio - 1.45;
          waterFactor = Math.max(0.70, 1.05 - excess * (crop.name !== 'Rice' ? 0.40 : 0.08));
        } else {
          waterFactor = Math.min(1.12, 0.96 + 0.12 * (waterRatio - 1.0));
        }
      } else {
        const deficit = 1.0 - waterRatio;
        const penalty = deficit * (1.10 - crop.drought_tolerance * 0.60);
        waterFactor = Math.max(0.35, 1.0 - penalty);
      }

      let tempFactor = 0.45;
      if (this.temperature >= crop.min_temp && this.temperature <= crop.max_temp) {
        const tempDist = Math.abs(this.temperature - crop.optimal_temp);
        tempFactor = Math.max(0.65, 1.04 - tempDist * 0.045);
      }

      const weatherFactor = Math.max(0.30, Math.min(1.18, waterFactor * tempFactor));
      const soilFactor = Math.max(0.40, Math.min(1.20, farmer.soil_fertility / 0.85));
      const experienceFactor = 1.0 + (farmer.experience - 15) * 0.005;

      const realizedYield = crop.base_yield * weatherFactor * soilFactor * experienceFactor;
      farmer.yield_per_ha = Math.max(0.5, parseFloat(realizedYield.toFixed(2)));
      farmer.total_production = parseFloat((farmer.yield_per_ha * farmer.crop_area).toFixed(1));

      supplies[crop.name] += farmer.total_production;
      totalBasinProduction += farmer.total_production;
    }

    // -------------------------------------------------------------
    // STEP 8: Update Soil Dynamics (Regional & Parcel-Specific)
    // -------------------------------------------------------------
    const moistureRecharge = Math.min(1.0, this.rainfall / 800.0);
    this.soilMoisture = Math.max(0.15, Math.min(0.95, 0.35 * this.soilMoisture + 0.65 * moistureRecharge));

    for (const farmer of this.farmers) {
      const crop = CROPS[farmer.current_crop];
      const recharge = 0.018;
      farmer.soil_fertility = Math.max(
        0.35,
        Math.min(0.98, parseFloat((farmer.soil_fertility - crop.soil_depletion + recharge).toFixed(3)))
      );
    }

    const meanSoil = this.getMeanSoilFertility();
    const qualityDrift = meanSoil < 0.55 ? -0.005 : 0.002;
    this.soilQuality = Math.max(0.40, Math.min(0.95, parseFloat((this.soilQuality + qualityDrift).toFixed(3))));

    // -------------------------------------------------------------
    // STEP 10 & 11: Market Clearing Prices (Inverse Price Elasticity)
    // -------------------------------------------------------------
    for (const [cropName, crop] of Object.entries(CROPS)) {
      const supply = supplies[cropName] || 0;
      const effectiveSupply = Math.max(20.0, supply);
      const demandRatio = BASELINE_DEMANDS[cropName] / effectiveSupply;
      const rawMult = Math.pow(demandRatio, PRICE_ELASTICITY);
      const boundedMult = Math.max(0.60, Math.min(2.10, rawMult));
      this.marketPrices[cropName] = parseFloat((crop.base_price * boundedMult).toFixed(2));
    }

    // -------------------------------------------------------------
    // STEP 12, 13 & 14: Revenue, Costs & Farmer Profit
    // -------------------------------------------------------------
    let totalBasinProfit = 0.0;
    for (const farmer of this.farmers) {
      const crop = CROPS[farmer.current_crop];
      const price = this.marketPrices[farmer.current_crop];
      farmer.revenue = Math.round(farmer.total_production * price);
      farmer.cost = Math.round(farmer.crop_area * crop.base_cost);
      farmer.profit = farmer.revenue - farmer.cost;
      farmer.cash = Math.round(farmer.cash + farmer.profit);
      farmer.historical_profits.push(farmer.profit);
      farmer.historical_crops.push(farmer.current_crop);
      totalBasinProfit += farmer.profit;
    }

    // -------------------------------------------------------------
    // STEP 15: Store Historical Telemetry
    // -------------------------------------------------------------
    const avgProfit = Math.round(totalBasinProfit / this.farmers.length);
    const totalProdRounded = parseFloat(totalBasinProduction.toFixed(1));

    const historyEntry: HistoryPoint = {
      year,
      rainfall_mm: this.rainfall,
      temp_c: this.temperature,
      condition: this.weatherCondition,
      water_storage_m3: this.waterStorageM3,
      water_usage_m3: actualWaterUsed,
      water_stress_ratio: waterStressRatio,
      soil_fertility: meanSoil,
      total_production: totalProdRounded,
      average_farmer_profit: avgProfit,
      crop_distribution: { ...cropCounts },
      market_prices: { ...this.marketPrices },
      market_supplies: {
        Wheat: parseFloat(supplies.Wheat.toFixed(1)),
        Rice: parseFloat(supplies.Rice.toFixed(1)),
        Maize: parseFloat(supplies.Maize.toFixed(1)),
      },
    };
    this.history.push(historyEntry);

    const dominantCrop = Object.entries(cropCounts).sort((a, b) => b[1] - a[1])[0][0];
    const dominantPct = Math.round((cropCounts[dominantCrop] / this.farmers.length) * 100);

    this.eventLogs.push({
      year,
      title: `Year ${year} Harvest & Market Equilibrium`,
      condition: this.weatherCondition,
      summary: `Weather: ${this.weatherCondition} (${this.rainfall.toFixed(1)} mm, ${this.rainfallAnomalyPct >= 0 ? '+' : ''}${this.rainfallAnomalyPct.toFixed(1)}%; ${this.temperature.toFixed(1)} °C). Crop mix: ${dominantPct}% ${dominantCrop} (${cropCounts.Wheat}W / ${cropCounts.Rice}R / ${cropCounts.Maize}M). Basin extraction: ${Math.round(actualWaterUsed / 1000).toLocaleString()}k m³ (stress: ${waterStressRatio.toFixed(2)}). Harvest: ${Math.round(totalProdRounded).toLocaleString()} t. Mean profit: $${avgProfit.toLocaleString()}.`,
      key_metrics: {
        rainfall_mm: this.rainfall,
        temp_c: this.temperature,
        water_storage_m3: this.waterStorageM3,
        water_usage_m3: actualWaterUsed,
        total_production_t: Math.round(totalProdRounded),
        avg_profit_usd: avgProfit,
        mean_fertility: meanSoil,
      },
    });

    return this.getState();
  }

  public run(years: number = 1): SimulationState {
    for (let i = 0; i < years; i++) {
      if (this.currentYear >= this.maxYears) break;
      this.step();
    }
    return this.getState();
  }

  public getState(): SimulationState {
    const latest = this.history.length > 0 ? this.history[this.history.length - 1] : null;
    const meanSoil = this.getMeanSoilFertility();
    const cropDist = {
      Wheat: this.farmers.filter((f) => f.current_crop === 'Wheat').length,
      Rice: this.farmers.filter((f) => f.current_crop === 'Rice').length,
      Maize: this.farmers.filter((f) => f.current_crop === 'Maize').length,
    };

    return {
      current_year: this.currentYear,
      max_years: this.maxYears,
      seed: this.seed,
      environment: {
        name: 'Valle Verde Agricultural Basin',
        area: 1000,
        water_availability: parseFloat(this.waterAvailability.toFixed(3)),
        water_storage_m3: this.waterStorageM3,
        water_usage_m3: latest ? latest.water_usage_m3 : 0,
        water_stress_ratio: latest ? latest.water_stress_ratio : 0.0,
        rainfall: this.rainfall,
        temperature: this.temperature,
        weather_condition: this.weatherCondition,
        rainfall_anomaly_pct: this.rainfallAnomalyPct,
        temperature_anomaly: this.temperatureAnomaly,
        soil: {
          fertility: meanSoil,
          organic_matter_pct: parseFloat((meanSoil * 4.5).toFixed(2)),
          degradation_rate: 0.03,
        },
      },
      market: {
        prices: { ...this.marketPrices },
        base_prices: {
          Wheat: CROPS.Wheat.base_price,
          Rice: CROPS.Rice.base_price,
          Maize: CROPS.Maize.base_price,
        },
        supplies: latest ? { ...latest.market_supplies } : { Wheat: 0, Rice: 0, Maize: 0 },
        demands: { ...BASELINE_DEMANDS },
        elasticity: -PRICE_ELASTICITY,
      },
      aggregate_statistics: {
        total_production: latest ? latest.total_production : 0,
        average_farmer_profit: latest ? latest.average_farmer_profit : 0,
        total_water_usage: latest ? latest.water_usage_m3 : 0,
        average_soil_fertility: meanSoil,
        crop_distribution: cropDist,
      },
      farmers: JSON.parse(JSON.stringify(this.farmers)),
      history: JSON.parse(JSON.stringify(this.history)),
      event_logs: JSON.parse(JSON.stringify(this.eventLogs)),
    };
  }
}
