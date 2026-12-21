from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from predict import predict_activity

app = FastAPI(
    title="Smart Litter Box AI",
    version="1.0.0"
)


class SensorData(BaseModel):
    duration_seconds: float = Field(ge=0)
    weight_start_grams: float = Field(ge=0)
    weight_max_grams: float = Field(ge=0)
    weight_end_grams: float = Field(ge=0)
    weight_change_grams: float = Field(ge=0)
    weight_std_grams: float = Field(ge=0)
    detected_ratio: float = Field(ge=0, le=1)
    detected_count: float = Field(ge=0)


@app.get("/")
def home():
    return {
        "success": True,
        "message": "Smart Litter Box AI API V1.0 aktif"
    }


@app.post("/predict")
def predict(data: SensorData):
    try:
        hasil = predict_activity(data.model_dump())

        return hasil

    except FileNotFoundError as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
