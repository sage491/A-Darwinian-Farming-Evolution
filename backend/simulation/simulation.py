"""
AGROECOSYSTEM Simulation - Core Simulation Engine
Orchestrates the 15-step deterministic annual agricultural cycle.
"""
from typing import Dict, List, Any, Optional
from backend.simulation.crops import CROPS, Crop
from backend.simulation.weather import WeatherGenerator, WeatherState
from backend.simulation.soil import SoilModel, SoilState
from backend.simulation.environment import Region
from backend.simulation.farmer import Farmer, FarmerPolicy, RuleBasedFarmerPolicy, create_initial_farmers
from backend.simulation.market import Market

class AgroecosystemSimulation:
    """
    Main long-horizon agricultural simulation controller.
    Runs deterministic annual cycles with 10 farmer agents across 1 regional basin.
    """
    MAX_YEARS = 10

    def __init__(self, seed: int = 42, policy: Optional[FarmerPolicy] = None):
        self.seed = seed
        self.weather_gen = WeatherGenerator(seed=seed)
        self.region = Region()
        self.market = Market()
        self.farmers: List[Farmer] = create_initial_farmers()
        self.farmer_policy: FarmerPolicy = policy or RuleBasedFarmerPolicy()
        self.current_year: int = 0
        self.history: List[Dict[str, Any]] = []
        self.event_logs: List[Dict[str, Any]] = []

        # Record initial baseline year 0 state
        self._record_baseline_state()

    def reset(self, seed: Optional[int] = None):
        if seed is not None:
            self.seed = seed
        self.weather_gen.reset(seed=self.seed)
        self.region.reset()
        self.market.reset()
        self.farmers = create_initial_farmers()
        self.current_year = 0
        self.history = []
        self.event_logs = []
        self._record_baseline_state()
        return self.get_state()

    def _record_baseline_state(self):
        # Initial snapshot before Year 1 begins
        initial_log = {
            "year": 0,
            "title": "Simulation Initialized",
            "summary": "10 commercial farmers established across 1,000 ha basin. Baseline conditions set. Seed: " + str(self.seed),
            "key_metrics": {
                "rainfall_mm": 650.0,
                "temp_c": 21.5,
                "soil_fertility": 0.85,
                "water_storage_m3": 850000,
            }
        }
        self.event_logs.append(initial_log)

    def step(self) -> Dict[str, Any]:
        """
        Executes one full annual simulation cycle following the strict 15-step sequence:
        1. Generate weather
        2. Update environment
        3. Farmers observe environment
        4. Farmers select crops
        5. Allocate land
        6. Calculate water usage
        7. Calculate crop yield
        8. Update soil
        9. Calculate production
        10. Calculate market supply
        11. Update prices
        12. Calculate revenue
        13. Calculate costs
        14. Calculate farmer profit
        15. Store historical state
        """
        if self.current_year >= self.MAX_YEARS:
            return self.get_state()

        next_year = self.current_year + 1

        # -------------------------------------------------------------
        # STEP 1: Generate Weather
        # -------------------------------------------------------------
        weather = self.weather_gen.generate(next_year)

        # -------------------------------------------------------------
        # STEP 2: Update Environment (Preliminary Hydrology)
        # -------------------------------------------------------------
        # Estimate total water demand from preliminary crop assignments or prior year
        # Will be finalized after crop selection

        # -------------------------------------------------------------
        # STEP 3 & 4: Farmers observe environment & select crops
        # -------------------------------------------------------------
        region_dict = self.region.to_dict()
        region_dict["rainfall_anomaly_pct"] = weather.rainfall_anomaly_pct
        region_dict["rainfall"] = weather.rainfall
        region_dict["temperature"] = weather.temperature
        market_dict = self.market.to_dict()

        for farmer in self.farmers:
            selected_crop_name = self.farmer_policy.decide(
                farmer=farmer,
                region_state=region_dict,
                market_state=market_dict,
                crop_definitions=CROPS,
            )
            farmer.current_crop = selected_crop_name

        # -------------------------------------------------------------
        # STEP 5: Allocate Land
        # -------------------------------------------------------------
        for farmer in self.farmers:
            farmer.crop_area = farmer.land_area

        # -------------------------------------------------------------
        # STEP 6: Calculate Water Usage
        # -------------------------------------------------------------
        # Total irrigation / crop evapotranspiration demand:
        # 1 mm over 1 ha is 10 m³. Deficit = max(0, crop.water_requirement - weather.rainfall)
        total_irrigation_demand_m3 = 0.0
        for farmer in self.farmers:
            crop = CROPS[farmer.current_crop]
            # If rainfall covers requirement, supplementary irrigation demand is lower
            supplementary_depth_mm = max(60.0, crop.water_requirement - (weather.rainfall * 0.70))
            farmer_water_need = supplementary_depth_mm * 10.0 * farmer.crop_area
            total_irrigation_demand_m3 += farmer_water_need

        # Update hydrology in regional basin
        self.region.update_hydrology(weather, total_irrigation_demand_m3)
        regional_water_satisfaction = self.region.water_availability

        # -------------------------------------------------------------
        # STEP 7: Calculate Crop Yield
        # -------------------------------------------------------------
        crop_counts: Dict[str, int] = {"Wheat": 0, "Rice": 0, "Maize": 0}
        total_harvest_supplies: Dict[str, float] = {"Wheat": 0.0, "Rice": 0.0, "Maize": 0.0}

        for farmer in self.farmers:
            crop = CROPS[farmer.current_crop]
            crop_counts[crop.name] += 1
            farmer.water_satisfaction = regional_water_satisfaction

            # Weather and water factor
            weather_factor = WeatherGenerator.calculate_yield_weather_factor(
                crop=crop,
                weather=weather,
                water_availability_ratio=regional_water_satisfaction,
            )

            # Soil fertility factor relative to 0.85 baseline
            soil_factor = max(0.40, min(1.20, farmer.soil_fertility / 0.85))

            # Farmer management experience factor (+0.5% per year of experience)
            experience_factor = 1.0 + (farmer.experience - 15) * 0.005

            actual_yield = round(crop.base_yield * weather_factor * soil_factor * experience_factor, 2)
            farmer.yield_per_ha = max(0.5, actual_yield)

            # -------------------------------------------------------------
            # STEP 9: Calculate Production
            # -------------------------------------------------------------
            farmer.total_production = round(farmer.yield_per_ha * farmer.crop_area, 1)
            total_harvest_supplies[crop.name] += farmer.total_production

        # -------------------------------------------------------------
        # STEP 8: Update Soil (Aggregated and Parcel-specific)
        # -------------------------------------------------------------
        self.region.soil_model.update_soil(
            rainfall=weather.rainfall,
            crop_counts=crop_counts,
            total_farmers=len(self.farmers),
        )

        for farmer in self.farmers:
            crop = CROPS[farmer.current_crop]
            # Individual plot soil depletion and modest natural replenishment
            depletion = crop.soil_depletion
            recharge = 0.018
            farmer.soil_fertility = max(0.35, min(0.98, round(farmer.soil_fertility - depletion + recharge, 3)))

        # -------------------------------------------------------------
        # STEP 10 & 11: Calculate Market Supply & Update Prices
        # -------------------------------------------------------------
        self.market.update_market(total_harvest_supplies)

        # -------------------------------------------------------------
        # STEP 12, 13 & 14: Calculate Revenue, Costs & Profit
        # -------------------------------------------------------------
        total_regional_revenue = 0.0
        total_regional_cost = 0.0
        total_regional_profit = 0.0

        for farmer in self.farmers:
            crop = CROPS[farmer.current_crop]
            market_price = self.market.commodities[crop.name].current_price

            farmer.revenue = round(farmer.total_production * market_price, 2)
            farmer.cost = round(crop.base_cost * farmer.crop_area, 2)
            farmer.profit = round(farmer.revenue - farmer.cost, 2)

            # Update farmer cash reserves and histories
            farmer.cash = round(farmer.cash + farmer.profit, 2)
            farmer.historical_profits.append(farmer.profit)
            farmer.historical_crops.append(farmer.current_crop)

            total_regional_revenue += farmer.revenue
            total_regional_cost += farmer.cost
            total_regional_profit += farmer.profit

        self.current_year = next_year

        # -------------------------------------------------------------
        # STEP 15: Store Historical State
        # -------------------------------------------------------------
        total_production = round(sum(total_harvest_supplies.values()), 1)
        avg_profit = round(total_regional_profit / len(self.farmers), 2)
        avg_yield = round(sum(f.yield_per_ha for f in self.farmers) / len(self.farmers), 2)
        mean_fertility = round(sum(f.soil_fertility for f in self.farmers) / len(self.farmers), 3)

        history_entry = {
            "year": self.current_year,
            "weather": weather.to_dict(),
            "total_production": total_production,
            "production_by_crop": {k: round(v, 1) for k, v in total_harvest_supplies.items()},
            "crop_distribution": dict(crop_counts),
            "average_farmer_profit": avg_profit,
            "average_yield": avg_yield,
            "total_revenue": round(total_regional_revenue, 2),
            "total_cost": round(total_regional_cost, 2),
            "water_usage_m3": round(self.region.water_usage, 0),
            "water_availability": round(self.region.water_availability, 3),
            "water_stress_ratio": self.region.water_stress_ratio,
            "soil_fertility": mean_fertility,
            "market_prices": {name: d.current_price for name, d in self.market.commodities.items()},
        }
        self.history.append(history_entry)

        # Factual research activity log entry
        dominant_crop = max(crop_counts, key=crop_counts.get)
        dominant_pct = int(round((crop_counts[dominant_crop] / len(self.farmers)) * 100))

        log_summary_parts = [
            f"Weather: {weather.condition} ({weather.rainfall} mm, {weather.rainfall_anomaly_pct:+.1f}%; {weather.temperature} °C).",
            f"Crop choice: {dominant_pct}% farmers chose {dominant_crop} ({crop_counts['Wheat']}W / {crop_counts['Rice']}R / {crop_counts['Maize']}M).",
            f"Basin water extraction: {int(self.region.water_usage):,} m³ (stress index: {self.region.water_stress_ratio}).",
            f"Harvest: {total_production:,} t total. Mean farmer net profit: ${avg_profit:,.2f}.",
        ]

        self.event_logs.append({
            "year": self.current_year,
            "title": f"Year {self.current_year} Harvest & Market Clearing",
            "condition": weather.condition,
            "summary": " ".join(log_summary_parts),
            "key_metrics": {
                "rainfall_mm": weather.rainfall,
                "water_usage_m3": self.region.water_usage,
                "total_production_t": total_production,
                "avg_profit_usd": avg_profit,
                "mean_fertility": mean_fertility,
            }
        })

        return self.get_state()

    def run(self, years: int = 1) -> Dict[str, Any]:
        """
        Runs the simulation forward by the requested number of years (up to MAX_YEARS).
        """
        for _ in range(years):
            if self.current_year >= self.MAX_YEARS:
                break
            self.step()
        return self.get_state()

    def get_state(self) -> Dict[str, Any]:
        """
        Returns full structured simulation state for the API.
        """
        # Aggregate stats
        if self.history:
            latest = self.history[-1]
            agg = {
                "total_production": latest["total_production"],
                "average_farmer_profit": latest["average_farmer_profit"],
                "total_water_usage": latest["water_usage_m3"],
                "average_soil_fertility": latest["soil_fertility"],
                "crop_distribution": latest["crop_distribution"],
            }
        else:
            agg = {
                "total_production": 0.0,
                "average_farmer_profit": 0.0,
                "total_water_usage": 0.0,
                "average_soil_fertility": 0.85,
                "crop_distribution": {"Wheat": 4, "Rice": 3, "Maize": 3},
            }

        return {
            "current_year": self.current_year,
            "max_years": self.MAX_YEARS,
            "seed": self.seed,
            "environment": self.region.to_dict(),
            "market": self.market.to_dict(),
            "aggregate_statistics": agg,
            "farmers": [f.to_dict() for f in self.farmers],
            "history": self.history,
            "event_logs": self.event_logs,
        }
