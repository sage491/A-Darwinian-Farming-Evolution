/**
 * AGROECOSYSTEM - Deterministic Simulation Engine
 * Port of the core 15-step agricultural model for seamless client/server execution.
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
    base_yield: 4.5,
    water_requirement: 4500,
    min_temp: 10.0,
    optimal_temp: 20.0,
    max_temp: 32.0,
    base_cost: 450.0,
    base_price: 220.0,
    soil_depletion: 0.04,
    drought_tolerance: 0.75,
  },
  Rice: {
    name: 'Rice',
    base_yield: 6.0,
    water_requirement: 9500,
    min_temp: 18.0,
    optimal_temp: 28.0,
    max_temp: 38.0,
    base_cost: 750.0,
    base_price: 340.0,
    soil_depletion: 0.07,
    drought_tolerance: 0.35,
  },
  Maize: {
    name: 'Maize',
    base_yield: 7.5,
    water_requirement: 6000,
    min_temp: 14.0,
    optimal_temp: 24.0,
    max_temp: 35.0,
    base_cost: 580.0,
    base_price: 190.0,
    soil_depletion: 0.055,
    drought_tolerance: 0.60,
  },
};

function pseudoRandom(seed: number, step: number): number {
  const x = Math.sin(seed * 9301 + step * 49297 + 233280) * 10000;
  return x - Math.floor(x);
}

export function createInitialFarmers(): FarmerAgent[] {
  const specs = [
    { id: 1, name: 'Avery Henderson', land_area: 120, risk_tolerance: 0.3, crop: 'Wheat', cash: 45000 },
    { id: 2, name: 'Mateo Morales', land_area: 80, risk_tolerance: 0.7, crop: 'Rice', cash: 32000 },
    { id: 3, name: 'Clara Johansson', land_area: 150, risk_tolerance: 0.4, crop: 'Maize', cash: 58000 },
    { id: 4, name: 'Darius Vance', land_area: 60, risk_tolerance: 0.2, crop: 'Wheat', cash: 22000 },
    { id: 5, name: 'Elena Rostova', land_area: 110, risk_tolerance: 0.6, crop: 'Rice', cash: 41000 },
    { id: 6, name: 'Kiran Patel', land_area: 90, risk_tolerance: 0.5, crop: 'Maize', cash: 36000 },
    { id: 7, name: 'Tariq Al-Mansoor', land_area: 140, risk_tolerance: 0.35, crop: 'Wheat', cash: 52000 },
    { id: 8, name: 'Nadia Chen', land_area: 70, risk_tolerance: 0.8, crop: 'Rice', cash: 29000 },
    { id: 9, name: 'Liam O’Connor', land_area: 100, risk_tolerance: 0.45, crop: 'Maize', cash: 39000 },
    { id: 10, name: 'Sora Takahashi', land_area: 80, risk_tolerance: 0.5, crop: 'Wheat', cash: 31000 },
  ];

  return specs.map((s, idx) => ({
    id: s.id,
    name: s.name,
    land_area: s.land_area,
    cash: s.cash,
    experience: 8 + (idx % 12),
    risk_tolerance: s.risk_tolerance,
    preferred_crop: s.crop,
    current_crop: s.crop,
    crop_area: s.land_area,
    yield_per_ha: 0.0,
    total_production: 0.0,
    revenue: 0.0,
    cost: 0.0,
    profit: 0.0,
    soil_fertility: 0.85,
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
  private waterStorageM3: number = 850000;
  private marketPrices: Record<string, number> = { Wheat: 220.0, Rice: 340.0, Maize: 190.0 };
  private rainfall: number = 650.0;
  private temperature: number = 21.5;
  private weatherCondition: 'Wet' | 'Normal' | 'Drought' | 'Heatwave' = 'Normal';
  private rainfallAnomalyPct: number = 0.0;
  private temperatureAnomaly: number = 0.0;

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
        rainfall_mm: 650.0,
        temp_c: 21.5,
        soil_fertility: 0.85,
        water_storage_m3: 850000,
      },
    });
  }

  public reset(seed: number = 42): SimulationState {
    this.seed = seed;
    this.currentYear = 0;
    this.farmers = createInitialFarmers();
    this.history = [];
    this.eventLogs = [];
    this.waterStorageM3 = 850000;
    this.marketPrices = { Wheat: 220.0, Rice: 340.0, Maize: 190.0 };
    this.rainfall = 650.0;
    this.temperature = 21.5;
    this.weatherCondition = 'Normal';
    this.rainfallAnomalyPct = 0.0;
    this.temperatureAnomaly = 0.0;
    this.recordBaseline();
    return this.getState();
  }

  public step(): SimulationState {
    if (this.currentYear >= this.maxYears) return this.getState();
    this.currentYear += 1;
    const year = this.currentYear;

    // STEP 1: Weather
    const rVal = pseudoRandom(this.seed, year * 17);
    const tVal = pseudoRandom(this.seed, year * 31);
    this.rainfallAnomalyPct = (rVal - 0.5) * 60; // -30% to +30%
    this.rainfall = Math.max(320, 650 * (1 + this.rainfallAnomalyPct / 100));
    this.temperatureAnomaly = (tVal - 0.5) * 4.0; // -2°C to +2°C
    this.temperature = 21.5 + this.temperatureAnomaly;

    if (this.rainfallAnomalyPct < -18) this.weatherCondition = 'Drought';
    else if (this.rainfallAnomalyPct > 18) this.weatherCondition = 'Wet';
    else if (this.temperatureAnomaly > 1.4) this.weatherCondition = 'Heatwave';
    else this.weatherCondition = 'Normal';

    // STEP 2 & 3 & 4: Farmer Observation & Crop Selection
    for (const farmer of this.farmers) {
      // Rule-based decision based on price & risk & expected weather
      let bestCrop = 'Wheat';
      let bestScore = -999999;
      for (const [cropName, cropDef] of Object.entries(CROPS)) {
        const p = this.marketPrices[cropName] || cropDef.base_price;
        const expectedYield = cropDef.base_yield * (0.8 + 0.2 * farmer.soil_fertility);
        const expectedMargin = (expectedYield * p) - cropDef.base_cost;
        const droughtPenalty = (1 - cropDef.drought_tolerance) * (this.rainfall < 550 ? 250 : 0);
        const riskPenalty = (1 - farmer.risk_tolerance) * (cropName === 'Rice' ? 120 : 40);
        const score = expectedMargin - droughtPenalty - riskPenalty;
        if (score > bestScore) {
          bestScore = score;
          bestCrop = cropName;
        }
      }
      farmer.current_crop = bestCrop;
      farmer.crop_area = farmer.land_area;
    }

    // STEP 5 & 6: Water Usage
    let totalWaterDemand = 0;
    for (const farmer of this.farmers) {
      const cropDef = CROPS[farmer.current_crop];
      totalWaterDemand += farmer.crop_area * cropDef.water_requirement;
    }

    const naturalRecharge = (this.rainfall / 650) * 450000;
    const availableWater = this.waterStorageM3 + naturalRecharge;
    const waterStressRatio = totalWaterDemand / Math.max(10000, availableWater);

    let waterSatisfaction = 1.0;
    if (waterStressRatio > 1.0) {
      waterSatisfaction = Math.max(0.4, 1.0 / waterStressRatio);
      this.waterStorageM3 = Math.max(50000, this.waterStorageM3 - (totalWaterDemand * 0.7));
    } else {
      waterSatisfaction = 1.0;
      this.waterStorageM3 = Math.min(1500000, this.waterStorageM3 + naturalRecharge - totalWaterDemand);
    }

    // STEP 7 & 8: Yield, Production, & Soil Update
    const supplies: Record<string, number> = { Wheat: 0, Rice: 0, Maize: 0 };
    let totalBasinProduction = 0;
    let totalBasinProfit = 0;

    for (const farmer of this.farmers) {
      const cropDef = CROPS[farmer.current_crop];
      farmer.water_satisfaction = waterSatisfaction;

      // Yield calculation
      const waterFactor = 0.5 + 0.5 * Math.min(1.0, waterSatisfaction / (1.05 - cropDef.drought_tolerance * 0.2));
      const soilFactor = 0.6 + 0.4 * farmer.soil_fertility;
      const tempDiff = Math.abs(this.temperature - cropDef.optimal_temp);
      const tempFactor = Math.max(0.5, 1.0 - (tempDiff * 0.03));

      const realizedYield = cropDef.base_yield * waterFactor * soilFactor * tempFactor;
      farmer.yield_per_ha = parseFloat(realizedYield.toFixed(2));
      farmer.total_production = parseFloat((farmer.yield_per_ha * farmer.crop_area).toFixed(1));
      supplies[farmer.current_crop] += farmer.total_production;
      totalBasinProduction += farmer.total_production;

      // Soil update
      const soilLoss = cropDef.soil_depletion;
      const soilRegen = 0.025;
      farmer.soil_fertility = Math.max(0.45, Math.min(1.0, farmer.soil_fertility - soilLoss + soilRegen));
    }

    // STEP 9, 10, 11: Market Clearing Prices
    const baseDemands: Record<string, number> = { Wheat: 1800, Rice: 2100, Maize: 2400 };
    for (const [cropName, cropDef] of Object.entries(CROPS)) {
      const supply = Math.max(100, supplies[cropName]);
      const baseDem = baseDemands[cropName];
      // Price elasticity formula
      const rawPrice = cropDef.base_price * Math.pow(baseDem / supply, 0.45);
      this.marketPrices[cropName] = Math.max(cropDef.base_price * 0.55, Math.min(cropDef.base_price * 1.95, rawPrice));
    }

    // STEP 12, 13, 14: Revenue & Farmer Profit
    for (const farmer of this.farmers) {
      const cropDef = CROPS[farmer.current_crop];
      const price = this.marketPrices[farmer.current_crop];
      farmer.revenue = Math.round(farmer.total_production * price);
      farmer.cost = Math.round(farmer.crop_area * cropDef.base_cost);
      farmer.profit = farmer.revenue - farmer.cost;
      farmer.cash += farmer.profit;
      farmer.historical_profits.push(farmer.profit);
      farmer.historical_crops.push(farmer.current_crop);
      totalBasinProfit += farmer.profit;
    }

    // STEP 15: Store Historical Telemetry
    const avgProfit = Math.round(totalBasinProfit / this.farmers.length);
    const meanSoil = this.farmers.reduce((acc, f) => acc + f.soil_fertility, 0) / this.farmers.length;
    const cropDistribution = {
      Wheat: this.farmers.filter((f) => f.current_crop === 'Wheat').length,
      Rice: this.farmers.filter((f) => f.current_crop === 'Rice').length,
      Maize: this.farmers.filter((f) => f.current_crop === 'Maize').length,
    };

    const historyEntry: HistoryPoint = {
      year,
      rainfall_mm: this.rainfall,
      temp_c: this.temperature,
      condition: this.weatherCondition,
      water_storage_m3: this.waterStorageM3,
      water_usage_m3: totalWaterDemand,
      water_stress_ratio: parseFloat(waterStressRatio.toFixed(2)),
      soil_fertility: parseFloat(meanSoil.toFixed(3)),
      total_production: totalBasinProduction,
      average_farmer_profit: avgProfit,
      crop_distribution: cropDistribution,
      market_prices: { ...this.marketPrices },
      market_supplies: { ...supplies },
    };

    this.history.push(historyEntry);

    // Event log
    this.eventLogs.push({
      year,
      title: `Year ${year} Harvest & Market Equilibrium`,
      condition: this.weatherCondition,
      summary: `Climate realized as ${this.weatherCondition} (${this.rainfall.toFixed(0)}mm rain, ${this.temperature.toFixed(1)}°C). Total water demand: ${(totalWaterDemand / 1000).toFixed(0)}k m³ (Stress: ${waterStressRatio.toFixed(2)}). Total harvest: ${Math.round(totalBasinProduction).toLocaleString()} t. Mean farmer profit: $${avgProfit.toLocaleString()}.`,
      key_metrics: {
        rainfall_mm: this.rainfall,
        temp_c: this.temperature,
        water_storage_m3: this.waterStorageM3,
        water_usage_m3: totalWaterDemand,
        total_production_t: Math.round(totalBasinProduction),
        avg_profit_usd: avgProfit,
        mean_fertility: parseFloat(meanSoil.toFixed(3)),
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
    const meanSoil = this.farmers.reduce((acc, f) => acc + f.soil_fertility, 0) / this.farmers.length;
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
        name: 'Regional Basin 1',
        area: 1000,
        water_availability: this.waterStorageM3,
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
          organic_matter_pct: meanSoil * 4.5,
          degradation_rate: 0.03,
        },
      },
      market: {
        prices: { ...this.marketPrices },
        base_prices: { Wheat: 220.0, Rice: 340.0, Maize: 190.0 },
        supplies: latest ? latest.market_supplies : { Wheat: 0, Rice: 0, Maize: 0 },
        demands: { Wheat: 1800, Rice: 2100, Maize: 2400 },
        elasticity: -0.5,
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
