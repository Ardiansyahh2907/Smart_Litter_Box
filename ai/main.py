import os
import joblib
import pandas as pd

from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from supabase import create_client
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

load_dotenv(os.path.join(BASE_DIR, ".env"))

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError("Konfigurasi Supabase belum lengkap.")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

MODEL_PATH = os.path.join(
    BASE_DIR,
    "models",
    "smart_litter_model.pkl"
)

if not os.path.exists(MODEL_PATH):
    raise RuntimeError("Model AI belum ditemukan. Jalankan train.py.")

data_model = joblib.load(MODEL_PATH)

model = data_model["model"]
fitur = data_model["features"]

nama_aktivitas = {
    "cat_visit": "Kunjungan kucing",
    "no_activity": "Tidak ada aktivitas",
    "object_detected": "Objek terdeteksi",
    "sensor_noise": "Gangguan pembacaan sensor"
}

app = FastAPI(
    title="Smart Litter Box AI",
    version="1.0.0",
    description="API klasifikasi aktivitas Smart Litter Box"
)


class SensorData(BaseModel):
    duration_seconds: float = Field(ge=0)
    weight_start_grams: float
    weight_max_grams: float
    weight_end_grams: float
    weight_change_grams: float
    weight_std_grams: float = Field(ge=0)
    detected_ratio: float = Field(ge=0, le=1)
    detected_count: int = Field(ge=0)


@app.get("/")
def home():
    return {
        "success": True,
        "message": "Smart Litter Box AI V.1.0 aktif.",
        "model": "Random Forest",
        "endpoint": "/predict"
    }


@app.post("/predict")
def predict(data: SensorData):
    try:
        data_sensor = data.model_dump()

        data_baru = pd.DataFrame(
            [data_sensor],
            columns=fitur
        )

        hasil = model.predict(data_baru)[0]

        probabilitas = model.predict_proba(data_baru)[0]

        seluruh_probabilitas = {
            nama_aktivitas.get(kelas, str(kelas)): round(
                float(nilai) * 100, 2
            )
            for kelas, nilai in zip(
                model.classes_,
                probabilitas
            )
        }

        indeks = list(model.classes_).index(hasil)

        tingkat_keyakinan = round(
            float(probabilitas[indeks]) * 100,
            2
        )

        nama = nama_aktivitas.get(hasil, str(hasil))

        hasil_simpan = {
            "aktivitas": str(hasil),
            "nama_aktivitas": nama,
            "tingkat_keyakinan": tingkat_keyakinan,
            "seluruh_probabilitas": seluruh_probabilitas,
            "durasi_pengamatan": int(data.duration_seconds),
            "berat_kotoran_gram": max(
                0,
                data.weight_change_grams
            ),
            "created_at": datetime.now(timezone.utc).isoformat()
        }

        response = (
            supabase
            .table("ai_predictions")
            .insert(hasil_simpan)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=500,
                detail="Hasil prediksi gagal disimpan."
            )

        return {
            "success": True,
            "message": "Prediksi berhasil dan tersimpan di Supabase.",
            **hasil_simpan
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
