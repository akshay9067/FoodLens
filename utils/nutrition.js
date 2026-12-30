// FSSAI Labelling and Display Regulations, 2020, regulation 5(3)(b).
export const referenceUrl = "https://fssai.gov.in/docs/food-law/notice-comment/5fd87c6a0f6adGazette_Notification_Labelling_Display_14_12_2020.pdf#page=32";

export const nutrients = [
  { key: "energy", name: "Energy", unit: "kcal", daily: 2000 },
  { key: "protein", name: "Protein", unit: "g" },
  { key: "carbs", name: "Carbohydrate", unit: "g" },
  { key: "sugar", name: "Total sugars", unit: "g" },
  { key: "added", name: "Added sugars", unit: "g", daily: 50 },
  { key: "fat", name: "Total fat", unit: "g", daily: 67 },
  { key: "saturated", name: "Saturated fat", unit: "g", daily: 22 },
  { key: "trans", name: "Trans fat", unit: "g", daily: 2 },
  { key: "sodium", name: "Sodium", unit: "mg", daily: 2000 },
  { key: "fibre", name: "Fibre", unit: "g" },
];

export function forPortion(product, amount) {
  return Object.fromEntries(nutrients.flatMap(({ key, name, unit }) => {
    const value = product.values[key];
    return Number.isFinite(value) ? [[`${name} (${unit})`, value * amount / product.basis]] : [];
  }));
}

// UK front-of-pack guidance, Annex 3, tables 2 and 3.
export const sugarGuide = "https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/566251/FoP_Nutrition_labelling_UK_guidance.pdf#page=19";

export function highSugarWarning({ values, unit, basis }, amount) {
  const sugar = values.sugar ?? values.added;
  if (!Number.isFinite(sugar) || !(basis > 0)) return null;
  const per100 = sugar * 100 / basis;
  const drink = unit === "ml";
  const addedOnly = values.sugar == null;
  if (per100 > (drink ? 11.25 : 22.5)) {
    return { grams: per100, size: 100, addedOnly };
  }

  // Larger servings also have a separate total sugar threshold.
  const portionSugar = sugar * amount / basis;
  if (amount > (drink ? 150 : 100) && portionSugar > (drink ? 13.5 : 27)) {
    return { grams: portionSugar, size: amount, addedOnly };
  }
  return null;
}

export const indianProducts = [
  {
    barcode: "8901764032271", productName: "Sprite 750 ml", brands: "Coca-Cola", category: "Soft drink",
    categoryTag: "en:beverages-and-beverages-preparations", quantity: "750 ml",
    basis: 100, unit: "ml", serving: 200,
    values: { energy: 40, protein: 0, carbs: 10, sugar: 9.8, added: 9.8, fat: 0, saturated: 0, fibre: 0, sodium: 14 },
    image: "https://images.openfoodfacts.org/images/products/890/176/403/2271/front_en.108.400.jpg",
    source: "https://world.openfoodfacts.org/product/8901764032271",
    ingredients: "Carbonated water, sugar, acidity regulators (330, 331(i)), preservative (211), sweetener (960), natural flavours",
    vegetarian: true, nutriscore: "e", novaGroup: 4, packaging: "plastic",
  },
  {
    barcode: "8901719134852", productName: "Parle-G", brands: "Parle", category: "Biscuits",
    basis: 100, unit: "g", serving: 15, allergens: ["Wheat", "Milk"],
    values: { energy: 454, protein: 6.9, carbs: 77.3, sugar: 25.5, added: 25, fat: 13, saturated: 6, trans: 0, sodium: 296 },
    source: "https://www.bigbasket.com/pd/302110/parle-gluco-biscuits-parle-g-120-g-pouch/",
  },
  {
    barcode: "8901058020748", productName: "Maggi 2-Minute Masala", brands: "Nestlé", category: "Instant noodles",
    basis: 100, unit: "g", serving: 70, quantity: "1.68 kg · 24 cakes",
    allergens: ["Wheat", "Groundnut (peanut)"],
    values: { energy: 389, protein: 8.2, carbs: 59.6, sugar: 1.8, added: 1.4, fat: 13.5, saturated: 8.2, trans: 0.13, sodium: 1028.3 },
    source: "https://www.bigbasket.com/pd/413975/maggi-noodles-168-kg-pouch/",
  },
  {
    barcode: "8901262010016", productName: "Amul Butter", brands: "Amul", category: "Butter",
    basis: 100, unit: "g", serving: 10, quantity: "100 g", allergens: ["Milk"],
    values: { energy: 722, fat: 80, carbs: 0, added: 0, protein: 0.5, sodium: 836 },
    source: "https://www.bigbasket.com/pd/104860/amul-butter-pasteurized-100-g-carton/",
  },
];
