"""
AGROECOSYSTEM Simulation - Crop Definitions & Agronomic Assumptions
Prototype assumptions normalized for multi-agent simulation research.
"""
from dataclasses import dataclass
from typing import Dict

@dataclass(frozen=True)
class Crop:
    name: str
    base_yield: float          # tonnes per hectare under optimal conditions
    water_requirement: float   # mm of water needed per growing season
    min_temp: float            # minimum viable temperature in °C
    optimal_temp: float        # optimal temperature in °C
    max_temp: float            # maximum heat tolerance threshold in °C
    base_cost: float           # production cost per hectare in USD (seed, fertilizer, machinery, labor)
    base_price: float          # baseline market selling price per tonne in USD
    soil_depletion: float      # nutrient extraction coefficient per crop cycle (0.01 to 0.06)
    drought_tolerance: float   # resilience factor under water deficit (0.0 = highly vulnerable, 1.0 = highly resistant)

# Prototype assumptions: normalized parameters calibrated for relative research dynamics.
# Wheat: hardy, lower water requirement, moderate yield, highly drought-resilient, lower initial cost.
# Rice: water-intensive, high baseline yield, high market price, high sensitivity to drought and water deficits.
# Maize: balanced nutritional uptake, high biomass yield, moderate water requirement, sensitive to heat stress.
CROPS: Dict[str, Crop] = {
    "Wheat": Crop(
        name="Wheat",
        base_yield=3.8,
        water_requirement=420.0,
        min_temp=12.0,
        optimal_temp=20.0,
        max_temp=32.0,
        base_cost=420.0,
        base_price=230.0,
        soil_depletion=0.025,
        drought_tolerance=0.75,
    ),
    "Rice": Crop(
        name="Rice",
        base_yield=5.2,
        water_requirement=980.0,
        min_temp=18.0,
        optimal_temp=26.0,
        max_temp=38.0,
        base_cost=740.0,
        base_price=310.0,
        soil_depletion=0.050,
        drought_tolerance=0.20,
    ),
    "Maize": Crop(
        name="Maize",
        base_yield=5.8,
        water_requirement=620.0,
        min_temp=15.0,
        optimal_temp=24.0,
        max_temp=35.0,
        base_cost=580.0,
        base_price=205.0,
        soil_depletion=0.040,
        drought_tolerance=0.50,
    ),
}
