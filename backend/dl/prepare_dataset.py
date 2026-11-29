import os
import pandas as pd
from sklearn.model_selection import train_test_split

# ============================================================
# HAM10000 DATASET PREPARATION
# ============================================================

BASE_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

DATASET_DIR = os.path.join(
    BASE_DIR,
    "datasets",
    "HAM10000"
)

METADATA_PATH = os.path.join(
    DATASET_DIR,
    "HAM10000_metadata.csv"
)

IMAGE_DIR_1 = os.path.join(
    DATASET_DIR,
    "HAM10000_images_part_1"
)

IMAGE_DIR_2 = os.path.join(
    DATASET_DIR,
    "HAM10000_images_part_2"
)

OUTPUT_DIR = os.path.join(
    BASE_DIR,
    "backend",
    "dl"
)

# ============================================================
# LOAD METADATA
# ============================================================

print("=" * 60)
print("HAM10000 DATASET PREPARATION")
print("=" * 60)

df = pd.read_csv(METADATA_PATH)

print(f"\nTotal records: {len(df)}")

# ============================================================
# CREATE IMAGE MAPPING
# ============================================================

image_files = {}

for folder in [IMAGE_DIR_1, IMAGE_DIR_2]:

    for filename in os.listdir(folder):

        if filename.lower().endswith(
            (".jpg", ".jpeg", ".png")
        ):

            image_id = os.path.splitext(filename)[0]

            image_files[image_id] = os.path.join(
                folder,
                filename
            )

# ============================================================
# ADD IMAGE PATH
# ============================================================

df["image_path"] = df["image_id"].map(image_files)

# Remove records without images
df = df.dropna(subset=["image_path"]).copy()

print(f"Records with images: {len(df)}")

# ============================================================
# DISPLAY CLASS DISTRIBUTION
# ============================================================

print("\nOriginal class distribution:")
print("-" * 40)

print(df["dx"].value_counts())

# ============================================================
# FIRST SPLIT
# ============================================================
# 80% training
# 20% temporary
#
# Stratify ensures every class is represented.
# ============================================================

train_df, temp_df = train_test_split(
    df,
    test_size=0.20,
    random_state=42,
    stratify=df["dx"]
)

# ============================================================
# SECOND SPLIT
# ============================================================
# Temporary 20% is divided equally:
#
# 10% validation
# 10% testing
# ============================================================

val_df, test_df = train_test_split(
    temp_df,
    test_size=0.50,
    random_state=42,
    stratify=temp_df["dx"]
)

# ============================================================
# RESET INDEX
# ============================================================

train_df = train_df.reset_index(drop=True)
val_df = val_df.reset_index(drop=True)
test_df = test_df.reset_index(drop=True)

# ============================================================
# SAVE SPLITS
# ============================================================

train_path = os.path.join(
    OUTPUT_DIR,
    "train.csv"
)

val_path = os.path.join(
    OUTPUT_DIR,
    "validation.csv"
)

test_path = os.path.join(
    OUTPUT_DIR,
    "test.csv"
)

train_df.to_csv(train_path, index=False)
val_df.to_csv(val_path, index=False)
test_df.to_csv(test_path, index=False)

# ============================================================
# RESULTS
# ============================================================

print("\nDataset split:")
print("-" * 40)

print(f"Training   : {len(train_df)}")
print(f"Validation : {len(val_df)}")
print(f"Testing    : {len(test_df)}")

print("\nTraining distribution:")
print(train_df["dx"].value_counts())

print("\nValidation distribution:")
print(val_df["dx"].value_counts())

print("\nTesting distribution:")
print(test_df["dx"].value_counts())

# ============================================================
# FINAL CHECK
# ============================================================

total = (
    len(train_df)
    + len(val_df)
    + len(test_df)
)

print("\nTotal after splitting:", total)

if total == len(df):
    print("✓ Dataset split verified successfully")
else:
    print("⚠ Dataset split mismatch")

print("\nFiles created:")
print(train_path)
print(val_path)
print(test_path)

print("\n" + "=" * 60)
print("DATASET PREPARATION COMPLETE")
print("=" * 60)