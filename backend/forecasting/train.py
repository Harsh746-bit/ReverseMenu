"""Offline synthetic benchmark. No production database access."""

from pathlib import Path
import json
import numpy as np
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import LinearRegression

SEED = 746
categories = ["Thali", "Rice bowls"]
periods = ["Lunch", "Dinner"]


def features(day, period, category):
    return [day % 7, day % 7 >= 5, period, category, day % 7 == 4 and period == 1]


def run():
    rng = np.random.default_rng(SEED)
    x = np.array([features(d, p, c) for d in range(210) for p in range(2) for c in range(2)])
    y = np.array(
        [
            max(1, round(17 - 7 * weekend + 6 * p - 4 * c + 8 * peak + 3 * np.sin(day) + rng.normal(0, 3)))
            for day, weekend, p, c, peak in x
        ]
    )
    train, val = 140 * 4, 175 * 4
    means = {
        (p, c): float(y[:train][(x[:train, 2] == p) & (x[:train, 3] == c)].mean())
        for p in range(2)
        for c in range(2)
    }

    def baseline(data):
        return np.array([means[p, c] for _, _, p, c, _ in data])

    models = {"Average": baseline}
    for name, model in [
        ("Linear", LinearRegression()),
        ("Forest", RandomForestRegressor(random_state=SEED, n_estimators=100)),
        ("Boosting", GradientBoostingRegressor(random_state=SEED)),
    ]:
        models[name] = model.fit(x[:train], y[:train]).predict

    def scores(start, end):
        actual = y[start:end]
        result = {}
        for name, predict in models.items():
            errors = np.abs(actual - predict(x[start:end]))
            result[name] = {
                "mae": float(errors.mean()),
                "rmse": float(np.sqrt(np.mean(errors**2))),
                "wape": float(errors.sum() / actual.sum()),
            }
        return result

    validation = scores(train, val)
    best = min(validation, key=lambda n: validation[n]["mae"])
    week = []
    for d in range(7):
        data = [features(d, p, c) for p in range(2) for c in range(2)]
        pred = models[best](data).round().astype(int).reshape(2, 2)
        week.append(
            dict(
                weekday=d,
                peak=periods[pred.sum(axis=1).argmax()],
                meals=int(pred.sum()),
                average=round(sum(baseline(data))),
                **dict(zip(categories, pred.sum(axis=0).tolist())),
            )
        )
    return dict(synthetic=True, selected=best, validation=validation, test=scores(val, None), week=week)


if __name__ == "__main__":
    Path(__file__).with_name("benchmark.json").write_text(json.dumps(run(), indent=2) + "\n")
