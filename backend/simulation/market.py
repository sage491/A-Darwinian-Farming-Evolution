"""
AGROECOSYSTEM Simulation - Commodity Market Dynamics
Price discovery mechanism based on regional aggregate supply, baseline demand, and price elasticity.
"""
from dataclasses import dataclass, field, asdict
from typing import Dict, List, Any
from backend.simulation.crops import CROPS, Crop

@dataclass
class CropMarketData:
    crop_name: str
    base_price: float
    current_price: float
    price_change_pct: float
    total_supply: float        # Total metric tonnes harvested this year
    baseline_demand: float     # Regional consumer and export demand in tonnes
    demand: float              # Effective adjusted demand
    price_history: List[float] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "crop_name": self.crop_name,
            "base_price": round(self.base_price, 2),
            "current_price": round(self.current_price, 2),
            "price_change_pct": round(self.price_change_pct, 1),
            "total_supply": round(self.total_supply, 1),
            "baseline_demand": round(self.baseline_demand, 1),
            "demand": round(self.demand, 1),
            "price_history": [round(p, 2) for p in self.price_history],
        }


class Market:
    """
    Clears agricultural commodity markets after each harvest cycle.
    Updates crop prices using classic inverse price elasticity of demand.
    """
    # Baseline regional demand for 1,000 ha basin with 10 commercial farming operations
    BASELINE_DEMANDS = {
        "Wheat": 1200.0,  # Tonnes
        "Rice": 1500.0,   # Tonnes
        "Maize": 1800.0,  # Tonnes
    }
    # Elasticity coefficient (agricultural commodities have relatively inelastic demand, ~0.4 to 0.6)
    ELASTICITY = 0.55

    def __init__(self):
        self.commodities: Dict[str, CropMarketData] = {}
        self.reset()

    def reset(self):
        self.commodities = {}
        for name, crop in CROPS.items():
            base_dem = self.BASELINE_DEMANDS[name]
            self.commodities[name] = CropMarketData(
                crop_name=name,
                base_price=crop.base_price,
                current_price=crop.base_price,
                price_change_pct=0.0,
                total_supply=base_dem,
                baseline_demand=base_dem,
                demand=base_dem,
                price_history=[crop.base_price],
            )

    def update_market(self, harvested_supplies: Dict[str, float]) -> Dict[str, CropMarketData]:
        """
        Adjusts commodity prices based on total harvest supply vs demand.
        Shortage pushes prices up; glut lowers prices, within sustainable economic clamps [0.55x to 2.1x].
        """
        for crop_name, supply in harvested_supplies.items():
            if crop_name not in self.commodities:
                continue

            market_data = self.commodities[crop_name]
            market_data.total_supply = supply
            
            # Avoid divide-by-zero or extreme spikes if 0 supply
            effective_supply = max(20.0, supply)
            demand_ratio = market_data.baseline_demand / effective_supply

            # Multiplier with elasticity damping
            multiplier = demand_ratio ** self.ELASTICITY

            # Clamped bounds to avoid extreme collapse or hyperinflation
            bounded_multiplier = max(0.60, min(2.10, multiplier))
            new_price = round(market_data.base_price * bounded_multiplier, 2)

            price_change = round(((new_price - market_data.current_price) / market_data.current_price) * 100.0, 1)

            market_data.current_price = new_price
            market_data.price_change_pct = price_change
            market_data.demand = market_data.baseline_demand
            market_data.price_history.append(new_price)

        return self.commodities

    def to_dict(self) -> Dict[str, Any]:
        return {name: data.to_dict() for name, data in self.commodities.items()}
