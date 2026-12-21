# Synthetic forecast benchmark

No historical campus demand feed is available. Run the offline training script in an isolated Python environment with backend/forecasting/requirements.txt. The API reads the saved benchmark.json when no stored forecasts exist.

```powershell
python -m pip install -r backend/forecasting/requirements.txt
python backend/forecasting/train.py
```

The generator uses NumPy seed 746. Each observation is one campus day index, weekday, meal period (lunch or dinner), category (thali or rice bowls) and nonnegative synthetic meal count. Features include weekend, period, category and Friday dinner. The target includes calendar effects and independent noise. First 140 days train, next 35 validate, last 35 test, four observations per day. Baseline means condition on training period and category. Models use no future counts. Selection minimizes validation MAE. Test metrics are reported once without refitting.

| Model | Validation MAE | Test MAE | Test RMSE | Test WAPE |
|---|---:|---:|---:|---:|
| Historical average | 4.958 | 4.843 | 5.859 | 29.11% |
| Linear | 2.524 | 2.678 | 3.285 | 16.10% |
| Random forest | 2.454 | 2.468 | 3.025 | 14.83% |
| Gradient boosting | 2.438 | 2.471 | 3.032 | 14.86% |

Gradient boosting won validation. Forest was slightly better on test. MAE and RMSE measure meals per category and period. WAPE divides summed absolute errors by positive actual volume. The next seven days repeat the fitted weekly pattern. Daily estimates sum rounded category and period predictions. Peak period is the larger period total. The restaurant suggestion adds a 10% planning buffer. Predictions never authorize preparation. These results cannot establish real campus accuracy. Real retraining requires timestamped demand and availability, holidays and event flags known at prediction time, and new chronological holdouts.
