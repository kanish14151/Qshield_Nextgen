"""Small, reproducible PennyLane VQC demo trained on synthetic data only."""

from __future__ import annotations

import math
import random


def train_synthetic_classifier(layers: int = 2) -> dict:
    import pennylane as qml
    from pennylane import numpy as np

    seed = 2026
    rng = random.Random(seed)
    wire_count = 2
    train_size = 32
    validation_size = 16
    epochs = 8

    samples = []
    labels = []
    for _ in range(train_size + validation_size):
        features = [rng.uniform(-math.pi, math.pi), rng.uniform(-math.pi, math.pi)]
        label = 1.0 if math.sin(features[0]) * math.sin(features[1]) >= 0 else -1.0
        samples.append(features)
        labels.append(label)

    x_train = np.array(samples[:train_size], requires_grad=False)
    y_train = np.array(labels[:train_size], requires_grad=False)
    x_validation = samples[train_size:]
    y_validation = labels[train_size:]

    device = qml.device("default.qubit", wires=wire_count)

    @qml.qnode(device, interface="autograd", diff_method="backprop")
    def circuit(features, weights):
        qml.AngleEmbedding(features, wires=range(wire_count), rotation="Y")
        qml.StronglyEntanglingLayers(
            weights,
            wires=range(wire_count),
            ranges=[1] * layers,
        )
        return qml.expval(qml.PauliZ(0))

    weight_shape = qml.StronglyEntanglingLayers.shape(n_layers=layers, n_wires=wire_count)
    initial_weights = [rng.uniform(-0.15, 0.15) for _ in range(math.prod(weight_shape))]
    weights = np.array(initial_weights, requires_grad=True).reshape(weight_shape)

    def loss_fn(parameters):
        predictions = np.stack([circuit(features, parameters) for features in x_train])
        return np.mean((predictions - y_train) ** 2)

    optimizer = qml.AdamOptimizer(stepsize=0.08)

    def accuracy(predictions, targets):
        matches = sum((prediction >= 0) == (target >= 0) for prediction, target in zip(predictions, targets))
        return round(matches / len(targets), 4)

    history = {
        "epochs": [],
        "train_accuracy": [],
        "validation_accuracy": [],
        "train_mse": [],
        "validation_mse": [],
    }
    for epoch in range(1, epochs + 1):
        weights = optimizer.step(loss_fn, weights)
        train_predictions = [float(circuit(features, weights)) for features in x_train]
        validation_predictions = [float(circuit(features, weights)) for features in x_validation]
        history["epochs"].append(epoch)
        history["train_accuracy"].append(accuracy(train_predictions, labels[:train_size]))
        history["validation_accuracy"].append(accuracy(validation_predictions, y_validation))
        train_mse = sum(
            (prediction - target) ** 2
            for prediction, target in zip(train_predictions, labels[:train_size])
        ) / train_size
        validation_mse = sum(
            (prediction - target) ** 2
            for prediction, target in zip(validation_predictions, y_validation)
        ) / validation_size
        history["train_mse"].append(round(train_mse, 6))
        history["validation_mse"].append(round(validation_mse, 6))

    return {
        "model": "Variational Quantum Classifier (VQC)",
        "library": "PennyLane",
        "pennylane_version": qml.__version__,
        "device": "default.qubit (statevector simulator)",
        "wires": wire_count,
        "layers": layers,
        "epochs": epochs,
        "training_samples": train_size,
        "validation_samples": validation_size,
        "train_accuracy": history["train_accuracy"][-1],
        "validation_accuracy": history["validation_accuracy"][-1],
        "train_mse": history["train_mse"][-1],
        "history": history,
        "dataset": "Deterministic synthetic two-feature XOR-like classification; no patient data",
    }
