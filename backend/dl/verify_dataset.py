import os
import pandas as pd

# ==============================
# PATHS
# ==============================

BASE_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

METADATA_PATH = os.path.join(
    BASE_DIR,
    "datasets",
    "HAM10000",
    "HAM10000_metadata.csv"
)

IMAGE_DIR_1 = os.path.join(
    BASE_DIR,
    "datasets",
    "HAM10000",
    "HAM10000_images_part_1"
)

IMAGE_DIR_2 = os.path.join(
    BASE_DIR,
    "datasets",
    "HAM10000",
    "HAM10000_images_part_2"
)

# ==============================
# LOAD METADATA
# ==============================

print("=" * 60)
print("HAM10000 DATASET VERIFICATION")
print("=" * 60)

df = pd.read_csv(METADATA_PATH)

print(f"\nMetadata records: {len(df)}")

# ==============================
# FIND IMAGES
# ==============================

image_files = {}

for folder in [IMAGE_DIR_1, IMAGE_DIR_2]:

    if not os.path.exists(folder):
        print(f"\nERROR: Folder not found:")
        print(folder)
        continue

    for filename in os.listdir(folder):

        if filename.lower().endswith(
            (".jpg", ".jpeg", ".png")
        ):
            image_id = os.path.splitext(filename)[0]
            image_files[image_id] = os.path.join(
                folder,
                filename
            )

print(f"Images found: {len(image_files)}")

# ==============================
# CHECK MAPPING
# ==============================

df["image_path"] = df["image_id"].map(image_files)

missing = df["image_path"].isna().sum()

print(f"Missing images: {missing}")

# ==============================
# CLASS DISTRIBUTION
# ==============================

print("\nClass distribution:")
print("-" * 40)

class_counts = df["dx"].value_counts()

for label, count in class_counts.items():

    percentage = (count / len(df)) * 100

    print(
        f"{label:6s} : {count:5d} "
        f"({percentage:.2f}%)"
    )

# ==============================
# BASIC DATA CHECK
# ==============================

print("\nDataset status:")
print("-" * 40)

if len(df) == 10015:
    print("✓ Metadata count correct")
else:
    print(
        f"⚠ Expected 10015 records, found {len(df)}"
    )

if len(image_files) == 10015:
    print("✓ Image count correct")
else:
    print(
        f"⚠ Expected 10015 images, found {len(image_files)}"
    )

if missing == 0:
    print("✓ Every metadata record has an image")
else:
    print(
        f"⚠ {missing} metadata records have no image"
    )

print("\nSample records:")
print(
    df[
        ["image_id", "dx", "age", "sex", "localization"]
    ].head(10).to_string(index=False)
)

print("\n" + "=" * 60)
print("VERIFICATION COMPLETE")
print("=" * 60)