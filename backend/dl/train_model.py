import os
import pandas as pd
import tensorflow as tf
from tensorflow.keras import layers, models
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint

# ============================================================
# CONFIGURATION
# ============================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

TRAIN_CSV = os.path.join(BASE_DIR, "train.csv")
VAL_CSV = os.path.join(BASE_DIR, "validation.csv")

MODEL_DIR = os.path.join(BASE_DIR, "models")
os.makedirs(MODEL_DIR, exist_ok=True)

IMG_SIZE = (224, 224)
BATCH_SIZE = 32
NUM_CLASSES = 7
EPOCHS = 10

# HAM10000 class mapping
CLASS_NAMES = [
    "akiec",
    "bcc",
    "bkl",
    "df",
    "mel",
    "nv",
    "vasc"
]

CLASS_TO_INDEX = {
    name: index
    for index, name in enumerate(CLASS_NAMES)
}


# ============================================================
# FIND IMAGE
# ============================================================

def get_image_path(image_id):
    project_root = os.path.abspath(
        os.path.join(BASE_DIR, "..", "..")
    )

    part1 = os.path.join(
        project_root,
        "datasets",
        "HAM10000",
        "HAM10000_images_part_1",
        image_id + ".jpg"
    )

    part2 = os.path.join(
        project_root,
        "datasets",
        "HAM10000",
        "HAM10000_images_part_2",
        image_id + ".jpg"
    )

    if os.path.exists(part1):
        return part1

    if os.path.exists(part2):
        return part2

    return None


# ============================================================
# LOAD CSV
# ============================================================

print("=" * 60)
print("LIFEGUARD AI - DEEP LEARNING TRAINING")
print("=" * 60)

train_df = pd.read_csv(TRAIN_CSV)
val_df = pd.read_csv(VAL_CSV)

print()
print("Training images:", len(train_df))
print("Validation images:", len(val_df))

# Create image paths
train_df["path"] = train_df["image_id"].apply(get_image_path)
val_df["path"] = val_df["image_id"].apply(get_image_path)

# Remove missing files
train_df = train_df.dropna(subset=["path"])
val_df = val_df.dropna(subset=["path"])

print("Valid training images:", len(train_df))
print("Valid validation images:", len(val_df))


# ============================================================
# DATA GENERATOR
# ============================================================

def load_image(path, label):

    image = tf.io.read_file(path)

    image = tf.image.decode_jpeg(
        image,
        channels=3
    )

    image = tf.image.resize(
        image,
        IMG_SIZE
    )

    image = tf.cast(
        image,
        tf.float32
    ) / 255.0

    return image, label


def dataframe_to_dataset(df):

    paths = df["path"].values

    labels = [
        CLASS_TO_INDEX[x]
        for x in df["dx"]
    ]

    dataset = tf.data.Dataset.from_tensor_slices(
        (paths, labels)
    )

    dataset = dataset.map(
        load_image,
        num_parallel_calls=tf.data.AUTOTUNE
    )

    dataset = dataset.shuffle(1000)

    dataset = dataset.batch(BATCH_SIZE)

    dataset = dataset.prefetch(
        tf.data.AUTOTUNE
    )

    return dataset


train_dataset = dataframe_to_dataset(
    train_df
)

val_dataset = dataframe_to_dataset(
    val_df
)


# ============================================================
# DATA AUGMENTATION
# ============================================================

data_augmentation = tf.keras.Sequential([
    layers.RandomFlip("horizontal"),
    layers.RandomRotation(0.1),
    layers.RandomZoom(0.1),
])


# ============================================================
# TRANSFER LEARNING MODEL
# ============================================================

print()
print("Creating MobileNetV2 model...")

base_model = MobileNetV2(
    input_shape=(224, 224, 3),
    include_top=False,
    weights="imagenet"
)

# Initially freeze pretrained layers
base_model.trainable = False


inputs = layers.Input(
    shape=(224, 224, 3)
)

x = data_augmentation(inputs)

x = base_model(
    x,
    training=False
)

x = layers.GlobalAveragePooling2D()(x)

x = layers.Dropout(0.3)(x)

x = layers.Dense(
    128,
    activation="relu"
)(x)

x = layers.Dropout(0.2)(x)

outputs = layers.Dense(
    NUM_CLASSES,
    activation="softmax"
)(x)

model = models.Model(
    inputs,
    outputs
)


# ============================================================
# COMPILE
# ============================================================

model.compile(
    optimizer=tf.keras.optimizers.Adam(
        learning_rate=0.001
    ),
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"]
)


model.summary()


# ============================================================
# CALLBACKS
# ============================================================

model_path = os.path.join(
    MODEL_DIR,
    "skin_disease_model.keras"
)

callbacks = [

    EarlyStopping(
        monitor="val_loss",
        patience=3,
        restore_best_weights=True
    ),

    ModelCheckpoint(
        model_path,
        monitor="val_accuracy",
        save_best_only=True
    )

]


# ============================================================
# TRAINING
# ============================================================

print()
print("=" * 60)
print("STARTING TRAINING")
print("=" * 60)

history = model.fit(
    train_dataset,
    validation_data=val_dataset,
    epochs=EPOCHS,
    callbacks=callbacks
)


# ============================================================
# SAVE MODEL
# ============================================================

model.save(model_path)

print()
print("=" * 60)
print("TRAINING COMPLETE")
print("=" * 60)

print()
print("Model saved at:")
print(model_path)

print()
print("Final training accuracy:",
      history.history["accuracy"][-1])

print(
    "Final validation accuracy:",
    history.history["val_accuracy"][-1]
)

print()
print("Deep learning model is ready.")