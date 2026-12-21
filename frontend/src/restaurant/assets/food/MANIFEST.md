# Restaurant Food Photography Asset Manifest

All food photographs in `frontend/src/restaurant/assets/food/` are original, watermark-free, locally bundled WebP assets generated via Gemini Nano Banana (`image-generator`) for ReverseMenu Phase 03B.

## Dedicated Generated WebP Assets (13)

| File | Dish Category | Format |
| --- | --- | --- |
| `maharaja-veg-thali.webp` | Maharaja Veg Thali | WebP |
| `paneer-thali.webp` | Paneer Thali | WebP |
| `north-indian-dinner.webp` | North Indian Dinner | WebP |
| `chicken-biryani.webp` | Chicken Biryani | WebP |
| `veg-biryani.webp` | Veg Biryani | WebP |
| `rajma-chawal.webp` | Rajma Chawal | WebP |
| `pav-bhaji.webp` | Pav Bhaji | WebP |
| `masala-dosa.webp` | Masala Dosa | WebP |
| `poha.webp` | Poha | WebP |
| `upma.webp` | Upma | WebP |
| `paneer-rice-bowl.webp` | Paneer Rice Bowl | WebP |
| `sandwiches.webp` | Sandwiches | WebP |
| `jain-meals.webp` | Jain Meals | WebP |

## Quota-Limited Categories (Mapped to Closest Culinary Match)
Image generation quota (`HTTP 429 RESOURCE_EXHAUSTED`) was reached before generating dedicated photos for the following 9 categories; they currently map to their closest culinary match in `foodImages.ts` and should be replaced once quota resets:
- `Chole Bhature`, `Paratha` -> `north-indian-dinner.webp`
- `Misal Pav` -> `pav-bhaji.webp`
- `Idli Vada` -> `masala-dosa.webp`
- `Chicken Rice Bowl` -> `chicken-biryani.webp`
- `Egg Rice`, `Veg Pulao` -> `veg-biryani.webp`
- `Dal Khichdi`, `Vegan Meals` -> `rajma-chawal.webp`
