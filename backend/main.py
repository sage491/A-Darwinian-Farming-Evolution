"""
AGROECOSYSTEM - Backend Application Entry Point
FastAPI web server serving simulation APIs.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.api.routes import router

app = FastAPI(
    title="AGROECOSYSTEM Simulation API",
    description="Phase 1 Deterministic Multi-Agent Agricultural Research Prototype",
    version="1.0.0",
)

# Enable CORS for local Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)

@app.get("/")
def root():
    return {
        "status": "online",
        "system": "AGROECOSYSTEM Phase 1 Research Engine",
        "endpoints": [
            "/api/simulation/state",
            "/api/simulation/run",
            "/api/simulation/reset",
            "/api/simulation/farmers",
            "/api/simulation/history",
            "/api/simulation/crops",
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=False)
