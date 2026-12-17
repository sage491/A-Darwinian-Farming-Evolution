"""
AGROECOSYSTEM Simulation - Regional Environment
Manages spatial domain parameters, water resources, and climate coupling.
"""
from dataclasses import dataclass, field
from typing import Dict, Any
from backend.simulation.weather import WeatherState, WeatherGenerator
from backend.simulation.soil import SoilModel, SoilState

@dataclass
class Region:
    name: str = "Valle Verde Agricultural Basin"
    area: float = 1000.0                       # Total cultivable area in hectares
    base_water_capacity: float = 850000.0      # Regional water storage baseline in m³
    current_water_storage: float = 850000.0    # Current available reservoir / aquifer water in m³
    water_availability: float = 1.0            # Normalized water supply index (0.0 to 1.0)
    water_usage: float = 0.0                   # Water consumed in current simulation year in m³
    water_stress_ratio: float = 0.0            # Ratio of demand to total available supply
    soil_model: SoilModel = field(default_factory=SoilModel)
    weather: WeatherState = field(default_factory=lambda: WeatherState(
        year=0, rainfall=650.0, temperature=21.5, condition="Baseline", rainfall_anomaly_pct=0.0, temperature_anomaly=0.0
    ))

    def reset(self, baseline_fertility: float = 0.85, baseline_quality: float = 0.82):
        self.current_water_storage = self.base_water_capacity
        self.water_availability = 1.0
        self.water_usage = 0.0
        self.water_stress_ratio = 0.0
        self.soil_model.reset(baseline_fertility, baseline_quality)
        self.weather = WeatherState(
            year=0, rainfall=650.0, temperature=21.5, condition="Baseline", rainfall_anomaly_pct=0.0, temperature_anomaly=0.0
        )

    def update_hydrology(self, weather: WeatherState, estimated_water_demand: float):
        """
        Calculates annual water balance:
        - Inflow from precipitation recharge into basin storage
        - Extraction from irrigation / crop evapotranspiration demand
        - Calculates water stress index
        """
        self.weather = weather

        # Precipitation recharge factor: 1 mm over 1000 ha is ~10,000 m³; recharge capture is ~18%
        natural_recharge = (weather.rainfall * 10000.0) * 0.18
        # Base environmental baseflow evaporation/outflow
        natural_loss = self.base_water_capacity * 0.12

        # Updated gross water pool before extraction
        gross_available = max(150000.0, min(self.base_water_capacity * 1.4, self.current_water_storage + natural_recharge - natural_loss))

        # Check water stress
        if gross_available > 0:
            self.water_stress_ratio = round(estimated_water_demand / gross_available, 2)
        else:
            self.water_stress_ratio = 2.0

        # Actual water delivered (if demand exceeds sustainable extraction limit of 70% storage)
        sustainable_limit = gross_available * 0.85
        actual_water_used = min(estimated_water_demand, sustainable_limit)
        self.water_usage = round(actual_water_used, 1)

        self.current_water_storage = max(80000.0, gross_available - actual_water_used)
        # Water availability ratio is fraction of demanded water that was successfully supplied
        if estimated_water_demand > 0:
            self.water_availability = max(0.30, min(1.0, actual_water_used / estimated_water_demand))
        else:
            self.water_availability = 1.0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "area": self.area,
            "water_availability": round(self.water_availability, 3),
            "water_storage_m3": round(self.current_water_storage, 0),
            "water_usage_m3": round(self.water_usage, 0),
            "water_stress_ratio": self.water_stress_ratio,
            "rainfall": self.weather.rainfall,
            "temperature": self.weather.temperature,
            "weather_condition": self.weather.condition,
            "rainfall_anomaly_pct": self.weather.rainfall_anomaly_pct,
            "temperature_anomaly": self.weather.temperature_anomaly,
            "soil": self.soil_model.state.to_dict(),
        }
