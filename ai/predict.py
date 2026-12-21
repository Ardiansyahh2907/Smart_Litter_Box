import os
import joblib
import pandas as pd
import numpy as np


# =========================================================
# 1. KONFIGURASI
# =========================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_PATH = os.path.join(
    BASE_DIR,
    "models",
    "smart_litter_model.pkl"
)

NAMA_AKTIVITAS = {
    "cat_visit": "Kunjungan kucing",
    "no_activity": "Tidak ada aktivitas",
    "object_detected": "Objek terdeteksi",
    "sensor_noise": "Gangguan pembacaan sensor"
}

FITUR = [
    "duration_seconds",
    "weight_start_grams",
    "weight_max_grams",
    "weight_end_grams",
    "weight_change_grams",
    "weight_std_grams",
    "detected_ratio",
    "detected_count"
]


# =========================================================
# 2. MEMUAT MODEL
# =========================================================

def load_model():

    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(
            "Model AI belum ditemukan. Jalankan train.py terlebih dahulu."
        )

    data_model = joblib.load(MODEL_PATH)

    if not isinstance(data_model, dict):
        raise ValueError(
            "Format file model tidak valid."
        )

    if "model" not in data_model or "features" not in data_model:
        raise ValueError(
            "File model tidak memiliki model atau daftar fitur."
        )

    if data_model["features"] != FITUR:
        raise ValueError(
            "Daftar fitur model tidak sesuai dengan konfigurasi predict.py."
        )

    return data_model


# Model dimuat sekali ketika modul pertama kali digunakan.
DATA_MODEL = load_model()

MODEL = DATA_MODEL["model"]


# =========================================================
# 3. VALIDASI INPUT SENSOR
# =========================================================

def validate_sensor_data(data_sensor):

    if not isinstance(data_sensor, dict):
        raise ValueError(
            "Data sensor harus berbentuk dictionary."
        )

    fitur_hilang = [
        kolom
        for kolom in FITUR
        if kolom not in data_sensor
    ]

    if fitur_hilang:
        raise ValueError(
            f"Data sensor belum lengkap: {fitur_hilang}"
        )

    try:
        values = {
            kolom: float(data_sensor[kolom])
            for kolom in FITUR
        }

    except (TypeError, ValueError):
        raise ValueError(
            "Semua fitur sensor harus berupa angka."
        )

    for kolom, nilai in values.items():

        if not np.isfinite(nilai):
            raise ValueError(
                f"Nilai {kolom} tidak valid."
            )

    if values["duration_seconds"] <= 0:
        raise ValueError(
            "Durasi pengamatan harus lebih dari 0."
        )

    if values["weight_std_grams"] < 0:
        raise ValueError(
            "Standar deviasi berat tidak boleh negatif."
        )

    if not 0 <= values["detected_ratio"] <= 1:
        raise ValueError(
            "Rasio deteksi harus berada antara 0 dan 1."
        )

    if (
        values["detected_count"] < 0
        or not values["detected_count"].is_integer()
    ):
        raise ValueError(
            "Jumlah deteksi harus berupa bilangan bulat nonnegatif."
        )

    if values["weight_max_grams"] < values["weight_start_grams"]:
        raise ValueError(
            "Berat maksimum tidak boleh lebih kecil dari berat awal."
        )

    return values


# =========================================================
# 4. PREDIKSI AKTIVITAS
# =========================================================

def predict_activity(data_sensor):

    values = validate_sensor_data(
        data_sensor
    )

    data_baru = pd.DataFrame(
        [[values[kolom] for kolom in FITUR]],
        columns=FITUR
    )

    hasil = MODEL.predict(
        data_baru
    )[0]

    probabilitas = MODEL.predict_proba(
        data_baru
    )[0]

    seluruh_probabilitas = {
        NAMA_AKTIVITAS.get(
            str(kelas),
            str(kelas)
        ): round(
            float(nilai) * 100,
            2
        )
        for kelas, nilai in zip(
            MODEL.classes_,
            probabilitas
        )
    }

    indeks = list(
        MODEL.classes_
    ).index(hasil)

    tingkat_keyakinan = round(
        float(probabilitas[indeks]) * 100,
        2
    )

    return {
        "success": True,

        "aktivitas": str(hasil),

        "nama_aktivitas": NAMA_AKTIVITAS.get(
            str(hasil),
            str(hasil)
        ),

        "tingkat_keyakinan": tingkat_keyakinan,

        "seluruh_probabilitas": seluruh_probabilitas
    }


# =========================================================
# 5. PENGUJIAN MANDIRI
# =========================================================

if __name__ == "__main__":

    data_contoh = {
        "duration_seconds": 60,
        "weight_start_grams": 3500,
        "weight_max_grams": 3550,
        "weight_end_grams": 3510,
        "weight_change_grams": 50,
        "weight_std_grams": 15,
        "detected_ratio": 0.7,
        "detected_count": 21
    }

    print("=" * 50)
    print("PENGUJIAN PREDIKSI SMART LITTER BOX")
    print("=" * 50)

    try:

        hasil = predict_activity(
            data_contoh
        )

        print("\nHasil prediksi:")

        for key, value in hasil.items():
            print(f"{key}: {value}")

    except Exception as error:

        print("\nPrediksi gagal:")
        print(error)

    print("\n" + "=" * 50)
