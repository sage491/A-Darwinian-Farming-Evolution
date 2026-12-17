"""
AGROECOSYSTEM Simulation - Soil Dynamics
Tracks regional and parcel-level soil health, moisture, and fertility trajectories.
"""
from dataclasses import dataclass, asdict
from typing import Dict
from backend.simulation.crops import Crop

@dataclass
class SoilState:
    quality: float    # Base structural/mineral soil quality index (0.0 - 1.0)
    moisture: float   # Soil volumetric water content index (0.0 - 1.0)
    fertility: float  # Bioavailable nitrogen/nutrient index (0.0 - 1.0)

    def to_dict(self) -> Dict:
        return {
            "quality": round(self.quality, 3),
            "moisture": round(self.moisture, 3),
            "fertility": round(self.fertility, 3),
        }


class SoilModel:
    """
    Updates soil state across simulated growing seasons.
    Simulates nutrient extraction, moisture recharge, and baseline replenishment.
    """
    def __init__(self, baseline_fertility: float = 0.85, baseline_quality: float = 0.82):
        self.state = SoilState(
            quality=baseline_quality,
            moisture=0.65,
            fertility=baseline_fertility,
        )

    def reset(self, baseline_fertility: float = 0.85, baseline_quality: float = 0.82):
        self.state = SoilState(
            quality=baseline_quality,
            moisture=0.65,
            fertility=baseline_fertility,
        )

    def update_soil(self, rainfall: float, crop_counts: Dict[str, int], total_farmers: int):
        """
        Updates regional aggregate soil state based on precipitation and crop composition.
        """
        # Moisture dynamics: recharge from rainfall (saturation threshold at ~850mm)
        recharge = min(1.0, rainfall / 800.0)
        # Evaporation / drainage balance
        new_moisture = max(0.15, min(0.95, 0.35 * self.state.moisture + 0.65 * recharge))

        # Fertility dynamics: aggregated depletion based on crop intensity
        total_depletion = 0.0
        for crop_name, count in crop_counts.items():
            if crop_name == "Rice":
                total_depletion += count * 0.045
            elif crop_name == "Maize":
                total_depletion += count * 0.038
            elif crop_name == "Wheat":
                total_depletion += count * 0.020

        avg_depletion = total_depletion / max(1, total_farmers)

        # Natural microbial recovery / mineral weathering replenishes ~0.015 per year
        natural_recovery = 0.018
        net_fertility_delta = natural_recovery - avg_depletion

        new_fertility = max(0.35, min(0.98, self.state.fertility + net_fertility_delta))

        # Quality degrades slowly if fertility is pushed below critical 0.50 threshold
        quality_drift = -0.005 if new_fertility < 0.55 else 0.002
        new_quality = max(0.40, min(0.95, self.state.quality + quality_drift))

        self.state = SoilState(
            quality=new_quality,
            moisture=new_moisture,
            fertility=new_fertility,
        )
        return self.state
