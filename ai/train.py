import os
import joblib
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DATASET_PATH = os.path.join(
    BASE_DIR,
    "dataset",
    "smart_litter_box_simulation.csv"
)

MODEL_DIR = os.path.join(BASE_DIR, "models")

MODEL_PATH = os.path.join(
    MODEL_DIR,
    "smart_litter_model.pkl"
)

os.makedirs(MODEL_DIR, exist_ok=True)

print("=" * 55)
print("     PELATIHAN AI SMART LITTER BOX")
print("=" * 55)

data = pd.read_csv(DATASET_PATH)

fitur = [
    "duration_seconds",
    "weight_start_grams",
    "weight_max_grams",
    "weight_end_grams",
    "weight_change_grams",
    "weight_std_grams",
    "detected_ratio",
    "detected_count"
]

X = data[fitur]
y = data["label"]

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    random_state=42,
    stratify=y
)

print("\nJumlah seluruh data :", len(data))
print("Data pelatihan      :", len(X_train))
print("Data pengujian      :", len(X_test))

model = RandomForestClassifier(
    n_estimators=100,
    random_state=42,
    max_depth=10
)

print("\nSedang melatih model AI...")

model.fit(X_train, y_train)

prediksi = model.predict(X_test)

akurasi = accuracy_score(y_test, prediksi)

print("\n" + "=" * 55)
print("             HASIL PELATIHAN AI")
print("=" * 55)

print(f"\nAkurasi model: {akurasi * 100:.2f}%")

print("\nLaporan klasifikasi:")
print(
    classification_report(
        y_test,
        prediksi,
        zero_division=0
    )
)

print("\nMatriks kebingungan:")
print(confusion_matrix(y_test, prediksi))

joblib.dump(
    {
        "model": model,
        "features": fitur
    },
    MODEL_PATH
)

print("\nModel berhasil disimpan!")
print("Lokasi:", MODEL_PATH)

print("\n" + "=" * 55)
print("          PELATIHAN AI SELESAI")
print("=" * 55)
