import os
import joblib
import pandas as pd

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


def load_model():
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(
            "Model AI belum ditemukan. Jalankan train.py."
        )

    return joblib.load(MODEL_PATH)


def predict_activity(data_sensor):
    data_model = load_model()

    model = data_model["model"]

    if not all(kolom in data_sensor for kolom in FITUR):
        raise ValueError("Data sensor belum lengkap.")

    data_baru = pd.DataFrame(
        [[float(data_sensor[kolom]) for kolom in FITUR]],
        columns=FITUR
    )

    if not data_baru.notna().all().all():
        raise ValueError("Data sensor tidak boleh kosong.")

    if not (0 <= data_baru["detected_ratio"].iloc[0] <= 1):
        raise ValueError("Rasio deteksi harus antara 0 dan 1.")

    if (data_baru < 0).any().any():
        raise ValueError("Data sensor tidak boleh negatif.")

    hasil = model.predict(data_baru)[0]

    probabilitas = model.predict_proba(data_baru)[0]

    semua_probabilitas = {
        NAMA_AKTIVITAS.get(kelas, kelas): round(
            float(nilai) * 100, 2
        )
        for kelas, nilai in zip(model.classes_, probabilitas)
    }

    indeks = list(model.classes_).index(hasil)

    return {
        "success": True,
        "aktivitas": hasil,
        "nama_aktivitas": NAMA_AKTIVITAS.get(hasil, hasil),
        "tingkat_keyakinan": round(
            float(probabilitas[indeks]) * 100, 2
        ),
        "seluruh_probabilitas": semua_probabilitas
    }
