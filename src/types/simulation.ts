export interface WeatherState {
  year: number;
  rainfall: number;
  temperature: number;
  rainfall_anomaly_pct: number;
  temperature_anomaly: number;
  condition: 'Wet' | 'Normal' | 'Drought' | 'Heatwave';
}

export interface EnvironmentState {
  name: string;
  area: number;
  water_availability: number;
  water_storage_m3: number;
  water_usage_m3: number;
  water_stress_ratio: number;
  rainfall: number;
  temperature: number;
  weather_condition: string;
  rainfall_anomaly_pct: number;
  temperature_anomaly: number;
  soil: {
    fertility: number;
    organic_matter_pct: number;
    degradation_rate: number;
  };
}

export interface MarketState {
  prices: Record<string, number>;
  base_prices: Record<string, number>;
  supplies: Record<string, number>;
  demands: Record<string, number>;
  elasticity: number;
}

export interface FarmerAgent {
  id: number;
  name: string;
  land_area: number;
  cash: number;
  experience: number;
  risk_tolerance: number;
  preferred_crop: string;
  current_crop: string;
  crop_area: number;
  yield_per_ha: number;
  total_production: number;
  revenue: number;
  cost: number;
  profit: number;
  soil_fertility: number;
  grid_position: [number, number];
  water_satisfaction: number;
  historical_profits: number[];
  historical_crops: string[];
}

export interface AggregateStatistics {
  total_production: number;
  average_farmer_profit: number;
  total_water_usage: number;
  average_soil_fertility: number;
  crop_distribution: Record<string, number>;
}

export interface HistoryPoint {
  year: number;
  rainfall_mm: number;
  temp_c: number;
  condition: string;
  water_storage_m3: number;
  water_usage_m3: number;
  water_stress_ratio: number;
  soil_fertility: number;
  total_production: number;
  average_farmer_profit: number;
  crop_distribution: Record<string, number>;
  market_prices: Record<string, number>;
  market_supplies: Record<string, number>;
}

export interface EventLog {
  year: number;
  title: string;
  condition?: string;
  summary: string;
  key_metrics: {
    rainfall_mm?: number;
    temp_c?: number;
    soil_fertility?: number;
    water_storage_m3?: number;
    water_usage_m3?: number;
    total_production_t?: number;
    avg_profit_usd?: number;
    mean_fertility?: number;
  };
}

export interface SimulationState {
  current_year: number;
  max_years: number;
  seed: number;
  environment: EnvironmentState;
  market: MarketState;
  aggregate_statistics: AggregateStatistics;
  farmers: FarmerAgent[];
  history: HistoryPoint[];
  event_logs: EventLog[];
}

export interface CropDefinition {
  name: string;
  base_yield: number;
  water_requirement: number;
  min_temp: number;
  optimal_temp: number;
  max_temp: number;
  base_cost: number;
  base_price: number;
  soil_depletion: number;
  drought_tolerance: number;
}
