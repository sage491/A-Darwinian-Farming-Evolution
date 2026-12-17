"""
AGROECOSYSTEM API Routes
Clean REST endpoints exposing simulation state and execution controls.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from backend.simulation.simulation import AgroecosystemSimulation
from backend.simulation.crops import CROPS

router = APIRouter(prefix="/api/simulation", tags=["simulation"])

# In-memory simulation instance for Phase 1
simulation_instance = AgroecosystemSimulation(seed=42)

class RunRequest(BaseModel):
    years: int = Field(default=1, ge=1, le=10, description="Number of years to advance simulation")

class ResetRequest(BaseModel):
    seed: Optional[int] = Field(default=42, description="Random seed for reproducible weather and dynamics")


@router.get("/state")
def get_simulation_state() -> Dict[str, Any]:
    """
    Returns full current simulation snapshot including year, environment, market,
    aggregate metrics, and farmer agents.
    """
    return simulation_instance.get_state()


@router.post("/run")
def run_simulation(req: RunRequest) -> Dict[str, Any]:
    """
    Advances simulation forward by requested years (clamped to max 10 years).
    """
    if simulation_instance.current_year >= simulation_instance.MAX_YEARS:
        raise HTTPException(
            status_code=400,
            detail=f"Simulation reached maximum horizon of {simulation_instance.MAX_YEARS} years. Please reset."
        )
    return simulation_instance.run(years=req.years)


@router.post("/reset")
def reset_simulation(req: Optional[ResetRequest] = None) -> Dict[str, Any]:
    """
    Resets the simulation to the initial deterministic state (year 0).
    """
    seed_val = req.seed if req is not None and req.seed is not None else 42
    return simulation_instance.reset(seed=seed_val)


@router.get("/farmers")
def get_farmers() -> List[Dict[str, Any]]:
    """
    Returns array of all 10 farmer agents with current and historical state.
    """
    return [f.to_dict() for f in simulation_instance.farmers]


@router.get("/history")
def get_history() -> List[Dict[str, Any]]:
    """
    Returns historical yearly metrics for longitudinal time-series analysis.
    """
    return simulation_instance.history


@router.get("/crops")
def get_crops() -> Dict[str, Any]:
    """
    Returns prototype crop definitions and agronomic assumptions.
    """
    return {
        name: {
            "name": c.name,
            "base_yield": c.base_yield,
            "water_requirement": c.water_requirement,
            "min_temp": c.min_temp,
            "optimal_temp": c.optimal_temp,
            "max_temp": c.max_temp,
            "base_cost": c.base_cost,
            "base_price": c.base_price,
            "soil_depletion": c.soil_depletion,
            "drought_tolerance": c.drought_tolerance,
        }
        for name, c in CROPS.items()
    }
