import csv
import random
import os

random.seed(42)

TOTAL_PER_CLASS = 500

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "dataset")

OUTPUT_FILE = os.path.join(
    DATASET_DIR,
    "smart_litter_box_simulation.csv"
)

os.makedirs(DATASET_DIR, exist_ok=True)

dataset = []


def generate_cat_visit():
    weight_start = random.uniform(3000, 4500)
    weight_increase = random.uniform(2000, 5000)
    weight_max = weight_start + weight_increase
    weight_end = weight_start + random.uniform(-100, 150)

    return {
        "duration_seconds": random.randint(20, 120),
        "weight_start_grams": round(weight_start, 2),
        "weight_max_grams": round(weight_max, 2),
        "weight_end_grams": round(weight_end, 2),
        "weight_change_grams": round(weight_max - weight_start, 2),
        "weight_std_grams": round(random.uniform(200, 900), 2),
        "detected_ratio": round(random.uniform(0.65, 1.0), 2),
        "detected_count": random.randint(15, 100),
        "label": "cat_visit"
    }


def generate_no_activity():
    weight_start = random.uniform(3000, 4500)
    weight_max = weight_start + random.uniform(0, 20)
    weight_end = weight_start + random.uniform(-10, 10)

    return {
        "duration_seconds": random.randint(20, 120),
        "weight_start_grams": round(weight_start, 2),
        "weight_max_grams": round(weight_max, 2),
        "weight_end_grams": round(weight_end, 2),
        "weight_change_grams": round(weight_max - weight_start, 2),
        "weight_std_grams": round(random.uniform(0, 5), 2),
        "detected_ratio": round(random.uniform(0, 0.05), 2),
        "detected_count": random.randint(0, 3),
        "label": "no_activity"
    }


def generate_sensor_noise():
    weight_start = random.uniform(3000, 4500)
    weight_change = random.uniform(500, 6000)
    weight_max = weight_start + weight_change
    weight_end = weight_start + random.uniform(-1000, 1000)

    return {
        "duration_seconds": random.randint(1, 120),
        "weight_start_grams": round(weight_start, 2),
        "weight_max_grams": round(weight_max, 2),
        "weight_end_grams": round(weight_end, 2),
        "weight_change_grams": round(weight_change, 2),
        "weight_std_grams": round(random.uniform(1000, 4000), 2),
        "detected_ratio": round(random.uniform(0, 0.8), 2),
        "detected_count": random.randint(0, 80),
        "label": "sensor_noise"
    }


def generate_object_detected():
    weight_start = random.uniform(3000, 4500)
    weight_change = random.uniform(50, 500)
    weight_max = weight_start + weight_change
    weight_end = weight_start + random.uniform(-20, 50)

    return {
        "duration_seconds": random.randint(1, 19),
        "weight_start_grams": round(weight_start, 2),
        "weight_max_grams": round(weight_max, 2),
        "weight_end_grams": round(weight_end, 2),
        "weight_change_grams": round(weight_change, 2),
        "weight_std_grams": round(random.uniform(10, 150), 2),
        "detected_ratio": round(random.uniform(0.5, 1.0), 2),
        "detected_count": random.randint(1, 15),
        "label": "object_detected"
    }


generators = [
    generate_cat_visit,
    generate_no_activity,
    generate_sensor_noise,
    generate_object_detected
]

for generator in generators:
    for _ in range(TOTAL_PER_CLASS):
        dataset.append(generator())

random.shuffle(dataset)

with open(OUTPUT_FILE, "w", newline="", encoding="utf-8") as file:
    fieldnames = list(dataset[0].keys())

    writer = csv.DictWriter(file, fieldnames=fieldnames)

    writer.writeheader()
    writer.writerows(dataset)

print("=" * 45)
print(" DATASET SMART LITTER BOX BERHASIL")
print("=" * 45)
print(f"Total data       : {len(dataset)}")
print(f"Jumlah per kelas : {TOTAL_PER_CLASS}")
print(f"Jumlah kelas     : {len(generators)}")
print(f"Lokasi file      : {OUTPUT_FILE}")
print("=" * 45)
