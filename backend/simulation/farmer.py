"""
AGROECOSYSTEM Simulation - Farmer Agent Architecture
Multi-agent heterogeneous farm operators with modular decision policies.
"""
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Dict, List, Any
from backend.simulation.crops import CROPS, Crop

@dataclass
class Farmer:
    id: str
    name: str
    land_area: float           # Cultivated farm area in hectares (e.g. 75 - 135 ha)
    cash: float                # Working capital reserves in USD
    experience: int            # Years farming
    risk_tolerance: float      # Scale 0.0 (strictly conservative) to 1.0 (highly risk-seeking)
    preferred_crop: str        # Cultural/historical affinity ("Wheat", "Rice", "Maize")
    current_crop: str          # Current season crop selection
    crop_area: float           # Area dedicated to current crop (ha)
    yield_per_ha: float        # Observed harvest yield (tonnes/ha)
    total_production: float    # Gross harvest weight (tonnes)
    revenue: float             # Gross revenue from market sales (USD)
    cost: float                # Total operating expenditure (USD)
    profit: float              # Net annual operating profit (USD)
    soil_fertility: float      # Parcel-specific nutrient index (0.35 to 1.0)
    grid_position: Dict[str, int] # Row and col coordinate in regional farm layout
    water_satisfaction: float = 1.0 # Ratio of demanded irrigation delivered
    historical_profits: List[float] = field(default_factory=list)
    historical_crops: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "land_area": self.land_area,
            "cash": round(self.cash, 2),
            "experience": self.experience,
            "risk_tolerance": round(self.risk_tolerance, 2),
            "preferred_crop": self.preferred_crop,
            "current_crop": self.current_crop,
            "crop_area": self.crop_area,
            "yield_per_ha": round(self.yield_per_ha, 2),
            "total_production": round(self.total_production, 1),
            "revenue": round(self.revenue, 2),
            "cost": round(self.cost, 2),
            "profit": round(self.profit, 2),
            "soil_fertility": round(self.soil_fertility, 3),
            "grid_position": self.grid_position,
            "water_satisfaction": round(self.water_satisfaction, 2),
            "historical_profits": [round(p, 2) for p in self.historical_profits],
            "historical_crops": list(self.historical_crops),
        }


class FarmerPolicy(ABC):
    """
    Abstract strategy contract for farmer crop allocation decisions.
    Phase 1 implements RuleBasedFarmerPolicy.
    Phase 2 will introduce LLMFarmerPolicy adhering to this identical signature.
    """
    @abstractmethod
    def decide(
        self,
        farmer: Farmer,
        region_state: Dict[str, Any],
        market_state: Dict[str, Any],
        crop_definitions: Dict[str, Crop],
    ) -> str:
        pass


class RuleBasedFarmerPolicy(FarmerPolicy):
    """
    Deterministic bounded-rationality heuristic policy:
    - Balances expected economic returns, agronomic risk, hydrology, and individual farmer psychology.
    - Preserves agent heterogeneity across the 10 farms.
    """

    def decide(
        self,
        farmer: Farmer,
        region_state: Dict[str, Any],
        market_state: Dict[str, Any],
        crop_definitions: Dict[str, Crop],
    ) -> str:
        water_availability = region_state.get("water_availability", 1.0)
        rainfall = region_state.get("rainfall", 650.0)

        scores: Dict[str, float] = {}

        for crop_name, crop in crop_definitions.items():
            market_data = market_state.get(crop_name, {})
            current_price = market_data.get("current_price", crop.base_price)

            # Expected yield given farmer's soil fertility
            expected_yield = crop.base_yield * (farmer.soil_fertility / 0.85)
            expected_rev_per_ha = expected_yield * current_price
            expected_profit_per_ha = expected_rev_per_ha - crop.base_cost

            # Normalized economic baseline
            economic_weight = max(100.0, expected_profit_per_ha)

            # Hydrological viability
            water_factor = 1.0
            if rainfall < 500.0 or water_availability < 0.70:
                if crop_name == "Rice":
                    water_factor = 0.20
                elif crop_name == "Maize":
                    water_factor = 0.60
                elif crop_name == "Wheat":
                    water_factor = 1.60  # Wheat strongly favored in drought
            elif rainfall > 800.0:
                if crop_name == "Rice":
                    water_factor = 1.45
                elif crop_name == "Wheat":
                    water_factor = 0.80

            # Individual Risk Profile Factor
            # Conservative farmers prioritize Wheat; aggressive farmers seek high margins
            risk_weight = 1.0
            if farmer.risk_tolerance < 0.30:
                # Highly risk-averse
                risk_weight = 1.80 if crop_name == "Wheat" else 0.50
            elif farmer.risk_tolerance < 0.50:
                # Moderate conservative
                risk_weight = 1.30 if crop_name in ["Wheat", "Maize"] else 0.75
            elif farmer.risk_tolerance > 0.70:
                # Risk-tolerant
                risk_weight = 1.40 if crop_name in ["Rice", "Maize"] else 0.70

            # Farm historical specialty & equipment affinity
            specialty_factor = 1.35 if crop_name == farmer.preferred_crop else 0.90

            # Crop rotation damping (prevents severe monoculture exhaustion)
            recent_same_crop = sum(1 for c in farmer.historical_crops[-2:] if c == crop_name)
            rotation_penalty = 0.80 if recent_same_crop >= 2 else 1.0

            scores[crop_name] = economic_weight * water_factor * risk_weight * specialty_factor * rotation_penalty

        return max(scores, key=scores.get)


# 10 Heterogeneous Farmer Agents
INITIAL_FARMER_CONFIGS = [
    {
        "id": "F1",
        "name": "Arthur Vance",
        "land_area": 95.0,
        "cash": 38000.0,
        "experience": 24,
        "risk_tolerance": 0.22,
        "preferred_crop": "Wheat",
        "soil_fertility": 0.88,
        "grid_position": {"row": 0, "col": 0},
    },
    {
        "id": "F2",
        "name": "Elena Morales",
        "land_area": 120.0,
        "cash": 54000.0,
        "experience": 18,
        "risk_tolerance": 0.78,
        "preferred_crop": "Rice",
        "soil_fertility": 0.84,
        "grid_position": {"row": 0, "col": 1},
    },
    {
        "id": "F3",
        "name": "Kenji Sato",
        "land_area": 85.0,
        "cash": 34000.0,
        "experience": 12,
        "risk_tolerance": 0.52,
        "preferred_crop": "Maize",
        "soil_fertility": 0.82,
        "grid_position": {"row": 0, "col": 2},
    },
    {
        "id": "F4",
        "name": "Miriam O'Connor",
        "land_area": 110.0,
        "cash": 44000.0,
        "experience": 31,
        "risk_tolerance": 0.18,
        "preferred_crop": "Wheat",
        "soil_fertility": 0.87,
        "grid_position": {"row": 0, "col": 3},
    },
    {
        "id": "F5",
        "name": "Tariq Al-Mansoor",
        "land_area": 135.0,
        "cash": 62000.0,
        "experience": 16,
        "risk_tolerance": 0.85,
        "preferred_crop": "Rice",
        "soil_fertility": 0.86,
        "grid_position": {"row": 1, "col": 0},
    },
    {
        "id": "F6",
        "name": "Claire Dubois",
        "land_area": 90.0,
        "cash": 37000.0,
        "experience": 9,
        "risk_tolerance": 0.58,
        "preferred_crop": "Maize",
        "soil_fertility": 0.83,
        "grid_position": {"row": 1, "col": 1},
    },
    {
        "id": "F7",
        "name": "Henrik Lindqvist",
        "land_area": 105.0,
        "cash": 46000.0,
        "experience": 21,
        "risk_tolerance": 0.32,
        "preferred_crop": "Wheat",
        "soil_fertility": 0.85,
        "grid_position": {"row": 1, "col": 2},
    },
    {
        "id": "F8",
        "name": "Siddharth Rao",
        "land_area": 115.0,
        "cash": 51000.0,
        "experience": 15,
        "risk_tolerance": 0.72,
        "preferred_crop": "Rice",
        "soil_fertility": 0.89,
        "grid_position": {"row": 1, "col": 3},
    },
    {
        "id": "F9",
        "name": "Beatrice Rossi",
        "land_area": 75.0,
        "cash": 29000.0,
        "experience": 8,
        "risk_tolerance": 0.48,
        "preferred_crop": "Maize",
        "soil_fertility": 0.81,
        "grid_position": {"row": 2, "col": 0},
    },
    {
        "id": "F10",
        "name": "David Thorne",
        "land_area": 125.0,
        "cash": 59000.0,
        "experience": 26,
        "risk_tolerance": 0.28,
        "preferred_crop": "Wheat",
        "soil_fertility": 0.86,
        "grid_position": {"row": 2, "col": 1},
    },
]


def create_initial_farmers() -> List[Farmer]:
    farmers: List[Farmer] = []
    for cfg in INITIAL_FARMER_CONFIGS:
        f = Farmer(
            id=cfg["id"],
            name=cfg["name"],
            land_area=cfg["land_area"],
            cash=cfg["cash"],
            experience=cfg["experience"],
            risk_tolerance=cfg["risk_tolerance"],
            preferred_crop=cfg["preferred_crop"],
            current_crop=cfg["preferred_crop"],
            crop_area=cfg["land_area"],
            yield_per_ha=0.0,
            total_production=0.0,
            revenue=0.0,
            cost=0.0,
            profit=0.0,
            soil_fertility=cfg["soil_fertility"],
            grid_position=cfg["grid_position"],
            water_satisfaction=1.0,
            historical_profits=[],
            historical_crops=[],
        )
        farmers.append(f)
    return farmers
