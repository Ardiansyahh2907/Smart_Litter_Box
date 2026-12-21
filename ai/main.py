
import os
import asyncio
import logging
import threading
import joblib
import pandas as pd
import numpy as np

from contextlib import asynccontextmanager
from datetime import datetime, timezone, timedelta

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from supabase import create_client
from dotenv import load_dotenv


# =========================================================
# 1. KONFIGURASI
# =========================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

load_dotenv(os.path.join(BASE_DIR, ".env"))

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError(
        "Konfigurasi SUPABASE_URL atau SUPABASE_KEY belum tersedia di ai/.env."
    )

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)


# =========================================================
# 2. MEMUAT MODEL RANDOM FOREST
# =========================================================

MODEL_PATH = os.path.join(
    BASE_DIR,
    "models",
    "smart_litter_model.pkl"
)

if not os.path.exists(MODEL_PATH):
    raise RuntimeError(
        "Model AI tidak ditemukan. Jalankan train.py terlebih dahulu."
    )

data_model = joblib.load(MODEL_PATH)

model = data_model["model"]
fitur = data_model["features"]

FITUR_YANG_DIWAJIBKAN = [
    "duration_seconds",
    "weight_start_grams",
    "weight_max_grams",
    "weight_end_grams",
    "weight_change_grams",
    "weight_std_grams",
    "detected_ratio",
    "detected_count"
]

if fitur != FITUR_YANG_DIWAJIBKAN:
    raise RuntimeError(
        "Urutan atau nama fitur model tidak sesuai dengan konfigurasi backend."
    )


# =========================================================
# 3. KONFIGURASI PREDIKSI
# =========================================================

NAMA_AKTIVITAS = {
    "cat_visit": "Kunjungan kucing",
    "no_activity": "Tidak ada aktivitas",
    "object_detected": "Objek terdeteksi",
    "sensor_noise": "Gangguan pembacaan sensor"
}

WINDOW_SECONDS = 60
POLL_INTERVAL_SECONDS = 10
MINIMUM_READINGS = 5

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s"
)

logger = logging.getLogger("smart-litter-box-ai")

processing_lock = threading.Lock()


# =========================================================
# 4. VALIDASI DATA PREDIKSI MANUAL
# =========================================================

class SensorData(BaseModel):
    duration_seconds: float = Field(gt=0)

    weight_start_grams: float
    weight_max_grams: float
    weight_end_grams: float

    weight_change_grams: float

    weight_std_grams: float = Field(ge=0)

    detected_ratio: float = Field(ge=0, le=1)

    detected_count: int = Field(ge=0)


# =========================================================
# 5. MEMBUAT JENDELA PENGAMATAN 60 DETIK
# =========================================================

def get_latest_completed_window():
    now = datetime.now(timezone.utc)

    current_window = int(
        now.timestamp() // WINDOW_SECONDS
    )

    completed_window = current_window - 1

    start_timestamp = (
        completed_window * WINDOW_SECONDS
    )

    start = datetime.fromtimestamp(
        start_timestamp,
        tz=timezone.utc
    )

    end = start + timedelta(
        seconds=WINDOW_SECONDS
    )

    return start, end


def create_window_key(start):
    return start.strftime(
        "%Y-%m-%dT%H:%M:%SZ"
    )


# =========================================================
# 6. MENGAMBIL DAN MEMBENTUK FITUR SENSOR
# =========================================================

def build_sensor_features(readings):

    if len(readings) < MINIMUM_READINGS:
        return None

    weights = np.array(
        [
            float(item["weight_grams"])
            for item in readings
        ],
        dtype=float
    )

    if not np.isfinite(weights).all():
        raise ValueError(
            "Terdapat nilai berat sensor yang tidak valid."
        )

    detected_values = [
        item["detected"]
        for item in readings
    ]

    if any(
        not isinstance(value, bool)
        for value in detected_values
    ):
        raise ValueError(
            "Status deteksi sensor harus berupa boolean."
        )

    detected_count = int(
        sum(detected_values)
    )

    total_readings = len(readings)

    detected_ratio = (
        detected_count / total_readings
    )

    weight_start = float(weights[0])

    weight_max = float(
        np.max(weights)
    )

    weight_end = float(weights[-1])

    weight_change = max(
        0.0,
        weight_max - weight_start
    )

    weight_std = float(
        np.std(weights)
    )

    features = {
        "duration_seconds": float(WINDOW_SECONDS),

        "weight_start_grams": weight_start,

        "weight_max_grams": weight_max,

        "weight_end_grams": weight_end,

        "weight_change_grams": weight_change,

        "weight_std_grams": weight_std,

        "detected_ratio": float(detected_ratio),

        "detected_count": detected_count
    }

    return features


# =========================================================
# 7. PROSES PREDIKSI RANDOM FOREST
# =========================================================

def generate_prediction(features):

    data_baru = pd.DataFrame(
        [features],
        columns=fitur
    )

    hasil = model.predict(data_baru)[0]

    probabilitas = model.predict_proba(data_baru)[0]

    seluruh_probabilitas = {
        NAMA_AKTIVITAS.get(
            str(kelas),
            str(kelas)
        ): round(
            float(nilai) * 100,
            2
        )
        for kelas, nilai in zip(
            model.classes_,
            probabilitas
        )
    }

    indeks = list(
        model.classes_
    ).index(hasil)

    tingkat_keyakinan = round(
        float(probabilitas[indeks]) * 100,
        2
    )

    nama_aktivitas = NAMA_AKTIVITAS.get(
        str(hasil),
        str(hasil)
    )

    return {
        "aktivitas": str(hasil),

        "nama_aktivitas": nama_aktivitas,

        "tingkat_keyakinan": tingkat_keyakinan,

        "seluruh_probabilitas": seluruh_probabilitas
    }


# =========================================================
# 8. MENYIMPAN HASIL PREDIKSI OTOMATIS
# =========================================================

def predict_and_save(
    features,
    start,
    end,
    source_count
):

    window_key = create_window_key(start)

    hasil_prediksi = generate_prediction(
        features
    )

    hasil_simpan = {
        **hasil_prediksi,

        "durasi_pengamatan": WINDOW_SECONDS,

        "berat_kotoran_gram": features[
            "weight_change_grams"
        ],

        "window_start": start.isoformat(),

        "window_end": end.isoformat(),

        "source_reading_count": source_count,

        "sensor_features": features,

        "window_key": window_key,

        "created_at": datetime.now(
            timezone.utc
        ).isoformat()
    }

    try:
        response = (
            supabase
            .table("ai_predictions")
            .insert(hasil_simpan)
            .execute()
        )

        if not response.data:
            raise RuntimeError(
                "Supabase tidak mengembalikan data hasil penyimpanan."
            )

    except Exception:
        # Periksa apakah window sudah disimpan oleh
        # proses lain sebelum menyatakan penyimpanan gagal.
        existing = (
            supabase
            .table("ai_predictions")
            .select("id")
            .eq("window_key", window_key)
            .limit(1)
            .execute()
        )

        if existing.data:
            return {
                "success": True,
                "message": "Jendela pengamatan sudah pernah diproses.",
                "skipped": True,
                "window_key": window_key
            }

        raise

    logger.info(
        "Prediksi tersimpan: %s | Keyakinan: %.2f%% | Sampel: %s",
        hasil_prediksi["nama_aktivitas"],
        hasil_prediksi["tingkat_keyakinan"],
        source_count
    )

    return {
        "success": True,
        "message": "Prediksi otomatis berhasil disimpan.",
        "skipped": False,
        **hasil_simpan
    }


# =========================================================
# 9. MEMPROSES SATU JENDELA SENSOR
# =========================================================

def process_window(start, end):

    if not processing_lock.acquire(
        blocking=False
    ):
        return {
            "success": False,
            "message": "Proses prediksi lain sedang berjalan."
        }

    try:
        window_key = create_window_key(start)

        # Cek apakah jendela sudah pernah diproses.
        existing = (
            supabase
            .table("ai_predictions")
            .select("id")
            .eq("window_key", window_key)
            .limit(1)
            .execute()
        )

        if existing.data:
            return {
                "success": True,
                "message": "Jendela ini sudah pernah diproses.",
                "skipped": True,
                "window_key": window_key
            }

        # Ambil pembacaan sensor dari Supabase.
        response = (
            supabase
            .table("sensor_readings")
            .select(
                "id, weight_grams, detected, recorded_at"
            )
            .gte(
                "recorded_at",
                start.isoformat()
            )
            .lt(
                "recorded_at",
                end.isoformat()
            )
            .order(
                "recorded_at",
                desc=False
            )
            .execute()
        )

        readings = response.data or []

        # Validasi jumlah pembacaan.
        if len(readings) < MINIMUM_READINGS:

            return {
                "success": False,

                "message": (
                    f"Data sensor belum cukup. "
                    f"Diperlukan minimal {MINIMUM_READINGS} "
                    f"pembacaan, tersedia {len(readings)}."
                ),

                "source_reading_count": len(readings),

                "minimum_readings": MINIMUM_READINGS,

                "window_key": window_key
            }

        # Bentuk delapan fitur AI.
        features = build_sensor_features(
            readings
        )

        if features is None:
            return {
                "success": False,
                "message": "Fitur sensor belum dapat dibentuk.",
                "window_key": window_key
            }

        # Prediksi dan simpan ke Supabase.
        return predict_and_save(
            features,
            start,
            end,
            len(readings)
        )

    finally:
        processing_lock.release()


# =========================================================
# 10. PROSES JENDELA SENSOR TERBARU
# =========================================================

def process_latest_window():

    start, end = get_latest_completed_window()

    return process_window(
        start,
        end
    )


# =========================================================
# 11. WORKER PREDIKSI OTOMATIS
# =========================================================

async def automatic_prediction_worker():

    logger.info(
        "Layanan prediksi otomatis dimulai."
    )

    while True:

        try:
            result = await asyncio.to_thread(
                process_latest_window
            )

            if result.get("success"):

                if result.get("skipped"):
                    logger.debug(
                        result.get("message")
                    )

                else:
                    logger.info(
                        result.get("message")
                    )

            else:
                logger.info(
                    result.get("message")
                )

        except Exception:

            logger.exception(
                "Terjadi kesalahan pada proses prediksi otomatis."
            )

        await asyncio.sleep(
            POLL_INTERVAL_SECONDS
        )


# =========================================================
# 12. LIFESPAN FASTAPI
# =========================================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    task = asyncio.create_task(
        automatic_prediction_worker()
    )

    logger.info(
        "Smart Litter Box AI berhasil dijalankan."
    )

    yield

    task.cancel()

    try:
        await task

    except asyncio.CancelledError:

        logger.info(
            "Layanan prediksi otomatis dihentikan."
        )


# =========================================================
# 13. INISIALISASI FASTAPI
# =========================================================

app = FastAPI(
    title="Smart Litter Box AI",

    version="2.1.0",

    description=(
        "API prediksi otomatis aktivitas "
        "Smart Litter Box menggunakan Random Forest."
    ),

    lifespan=lifespan
)


# =========================================================
# 14. ENDPOINT HALAMAN UTAMA
# =========================================================

@app.get("/")
def home():

    return {
        "success": True,

        "message": "Smart Litter Box AI V2.1 aktif.",

        "model": "Random Forest",

        "automatic_prediction": True,

        "window_seconds": WINDOW_SECONDS,

        "minimum_readings": MINIMUM_READINGS,

        "poll_interval_seconds": POLL_INTERVAL_SECONDS,

        "endpoints": [
            "/health",
            "/predict",
            "/process-latest-window"
        ]
    }


# =========================================================
# 15. ENDPOINT STATUS SERVER
# =========================================================

@app.get("/health")
def health():

    return {
        "success": True,

        "status": "online",

        "model": "Random Forest",

        "automatic_prediction": True,

        "window_seconds": WINDOW_SECONDS,

        "minimum_readings": MINIMUM_READINGS
    }


# =========================================================
# 16. ENDPOINT PREDIKSI MANUAL
# =========================================================

@app.post("/predict")
def predict(data: SensorData):

    try:
        data_sensor = data.model_dump()

        hasil_prediksi = generate_prediction(
            data_sensor
        )

        hasil_simpan = {
            **hasil_prediksi,

            "durasi_pengamatan": int(
                data.duration_seconds
            ),

            "berat_kotoran_gram": max(
                0,
                data.weight_change_grams
            ),

            "created_at": datetime.now(
                timezone.utc
            ).isoformat()
        }

        response = (
            supabase
            .table("ai_predictions")
            .insert(hasil_simpan)
            .execute()
        )

        if not response.data:
            raise RuntimeError(
                "Hasil prediksi manual gagal disimpan."
            )

        return {
            "success": True,

            "message": "Prediksi manual berhasil disimpan.",

            **hasil_simpan
        }

    except Exception as error:

        logger.exception(
            "Prediksi manual gagal."
        )

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =========================================================
# 17. ENDPOINT PREDIKSI OTOMATIS MANUAL
# =========================================================

@app.post("/process-latest-window")
def process_latest_window_endpoint():

    try:
        return process_latest_window()

    except Exception as error:

        logger.exception(
            "Pemrosesan jendela sensor gagal."
        )

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
