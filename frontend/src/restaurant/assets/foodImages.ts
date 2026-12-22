import chickenBiryaniImg from "./food/chicken-biryani.webp";
import jainMealsImg from "./food/jain-meals.webp";
import maharajaVegThaliImg from "./food/maharaja-veg-thali.webp";
import masalaDosaImg from "./food/masala-dosa.webp";
import northIndianDinnerImg from "./food/north-indian-dinner.webp";
import paneerRiceBowlImg from "./food/paneer-rice-bowl.webp";
import paneerThaliImg from "./food/paneer-thali.webp";
import pavBhajiImg from "./food/pav-bhaji.webp";
import pohaImg from "./food/poha.webp";
import rajmaChawalImg from "./food/rajma-chawal.webp";
import sandwichesImg from "./food/sandwiches.webp";
import upmaImg from "./food/upma.webp";
import vegBiryaniImg from "./food/veg-biryani.webp";

export const FALLBACK_DISH_IMAGE = maharajaVegThaliImg;

const CATEGORY_IMAGE_MAP: Array<{ keywords: string[]; image: string }> = [
  { keywords: ["maharaja veg thali"], image: maharajaVegThaliImg },
  { keywords: ["paneer thali"], image: paneerThaliImg },
  { keywords: ["north indian dinner", "paratha", "chole bhature"], image: northIndianDinnerImg },
  { keywords: ["chicken biryani", "chicken rice"], image: chickenBiryaniImg },
  { keywords: ["veg biryani", "veg pulao", "egg rice"], image: vegBiryaniImg },
  { keywords: ["paneer rice bowl"], image: paneerRiceBowlImg },
  { keywords: ["rajma chawal", "dal khichdi", "vegan"], image: rajmaChawalImg },
  { keywords: ["pav bhaji", "misal pav"], image: pavBhajiImg },
  { keywords: ["masala dosa", "idli", "south indian"], image: masalaDosaImg },
  { keywords: ["poha"], image: pohaImg },
  { keywords: ["upma"], image: upmaImg },
  { keywords: ["sandwich"], image: sandwichesImg },
  { keywords: ["jain"], image: jainMealsImg },
];

export function getDishImage(mealTitle: string): string {
  const normalized = mealTitle.trim().toLowerCase();
  for (const entry of CATEGORY_IMAGE_MAP) {
    if (entry.keywords.some((kw) => normalized.includes(kw))) {
      return entry.image;
    }
  }
  return FALLBACK_DISH_IMAGE;
}
