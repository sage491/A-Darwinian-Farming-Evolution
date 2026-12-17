"""
AGROECOSYSTEM Simulation - Weather Dynamics
Deterministic climatic generation and weather impact modeling.
"""
import random
from dataclasses import dataclass, asdict
from typing import Dict
from backend.simulation.crops import Crop

@dataclass
class WeatherState:
    year: int
    rainfall: float            # Total season precipitation in mm
    temperature: float         # Mean season temperature in °C
    condition: str             # "Normal", "Drought", "Excessive Rainfall", "Heat Stress", "Favorable"
    rainfall_anomaly_pct: float# Percentage deviation from baseline (650 mm)
    temperature_anomaly: float # °C deviation from baseline (21.5 °C)

    def to_dict(self) -> Dict:
        return asdict(self)


class WeatherGenerator:
    """
    Deterministic pseudo-random weather generator.
    Produces reproducible environmental perturbations across simulation years.
    """
    BASELINE_RAINFALL = 650.0  # mm
    BASELINE_TEMP = 21.5       # °C

    CLIMATE_SHOCKS = {
        1: {"rain_mult": 1.02, "temp_shift": 0.2},   # baseline stable
        2: {"rain_mult": 1.15, "temp_shift": -0.4},  # favorable moisture
        3: {"rain_mult": 0.65, "temp_shift": 2.1},   # severe regional drought & heat
        4: {"rain_mult": 0.78, "temp_shift": 1.4},   # lingering dry conditions
        5: {"rain_mult": 1.05, "temp_shift": 0.1},   # return to normal
        6: {"rain_mult": 1.38, "temp_shift": -0.8},  # excessive rainfall & waterlogging risk
        7: {"rain_mult": 0.88, "temp_shift": 0.9},   # moderate dry spell
        8: {"rain_mult": 1.08, "temp_shift": -0.2},  # balanced conditions
        9: {"rain_mult": 0.70, "temp_shift": 2.4},   # secondary drought shock
        10: {"rain_mult": 1.12, "temp_shift": -0.1}, # stabilization year
    }

    def __init__(self, seed: int = 42):
        self.seed = seed
        self.rng = random.Random(seed)

    def reset(self, seed: int = 42):
        self.seed = seed
        self.rng = random.Random(seed)

    def generate(self, year: int) -> WeatherState:
        shock = self.CLIMATE_SHOCKS.get(year, {"rain_mult": 1.0, "temp_shift": 0.0})
        
        noise_rng = random.Random(self.seed * 1000 + year)
        rain_noise = noise_rng.uniform(-20.0, 20.0)
        temp_noise = noise_rng.uniform(-0.4, 0.4)

        rainfall = max(220.0, round(self.BASELINE_RAINFALL * shock["rain_mult"] + rain_noise, 1))
        temperature = round(self.BASELINE_TEMP + shock["temp_shift"] + temp_noise, 1)

        rain_anomaly = round(((rainfall - self.BASELINE_RAINFALL) / self.BASELINE_RAINFALL) * 100.0, 1)
        temp_anomaly = round(temperature - self.BASELINE_TEMP, 1)

        if rainfall < 480.0:
            condition = "Drought"
        elif rainfall > 820.0:
            condition = "Excessive Rainfall"
        elif temperature > 23.5:
            condition = "Heat Stress"
        elif rainfall >= 600.0 and rainfall <= 740.0 and abs(temp_anomaly) <= 1.0:
            condition = "Favorable"
        else:
            condition = "Normal"

        return WeatherState(
            year=year,
            rainfall=rainfall,
            temperature=temperature,
            condition=condition,
            rainfall_anomaly_pct=rain_anomaly,
            temperature_anomaly=temp_anomaly,
        )

    @staticmethod
    def calculate_yield_weather_factor(crop: Crop, weather: WeatherState, water_availability_ratio: float) -> float:
        """
        Computes multiplicative agronomic factor based on:
        1. Water satisfaction: Natural rainfall directly reaches field; irrigation covers deficit.
        2. Thermal stress: Deviations from crop optimal growth band.
        """
        # Crop water deficit after direct in-situ rainfall
        needed_irrigation = max(0.0, crop.water_requirement - weather.rainfall)
        supplied_irrigation = needed_irrigation * max(0.20, min(1.0, water_availability_ratio))
        total_water_received = weather.rainfall + supplied_irrigation

        water_ratio = total_water_received / crop.water_requirement

        if water_ratio >= 1.0:
            if water_ratio > 1.45:
                # Waterlogging stress (worse for wheat/maize than paddy rice)
                excess = water_ratio - 1.45
                water_factor = max(0.70, 1.05 - (excess * 0.40 if crop.name != "Rice" else excess * 0.08))
            else:
                water_factor = min(1.12, 0.96 + 0.12 * (water_ratio - 1.0))
        else:
            # Deficit: drought tolerance dampens the drop
            deficit = 1.0 - water_ratio
            penalty = deficit * (1.10 - (crop.drought_tolerance * 0.60))
            water_factor = max(0.35, 1.0 - penalty)

        # Thermal stress factor
        t = weather.temperature
        if crop.min_temp <= t <= crop.max_temp:
            temp_dist = abs(t - crop.optimal_temp)
            temp_factor = max(0.65, 1.04 - (temp_dist * 0.045))
        else:
            temp_factor = 0.45

        combined = water_factor * temp_factor
        return max(0.30, min(1.18, round(combined, 3)))
