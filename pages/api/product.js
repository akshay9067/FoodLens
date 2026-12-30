import { indianProducts } from "../../utils/nutrition";

function parseProduct(data, barcode) {
  const n = data.nutriments || {};
  const unit = /ml|litre|\bl\b|\d+l\b/i.test(data.product_quantity_unit || data.quantity || data.serving_size || "") ? "ml" : "g";
  const serving = data.serving_size?.match(/(\d+(?:\.\d+)?)\s*(g|ml)\b/i);
  const tags = data.ingredients_analysis_tags || [];
  return {
    barcode,
    productName: data.product_name_en || data.product_name || data.generic_name || data.brands || barcode,
    brands: data.brands,
    quantity: data.quantity,
    image: data.image_front_url || data.image_url,
    category: data.categories_tags?.[0]?.replace(/^en:/, "").replaceAll("-", " "),
    categoryTag: data.categories_tags?.[0],
    basis: 100,
    unit,
    serving: serving?.[2].toLowerCase() === unit ? Number(serving[1]) : 100,
    values: {
      energy: n["energy-kcal_100g"], protein: n.proteins_100g, carbs: n.carbohydrates_100g,
      sugar: n.sugars_100g, added: n["added-sugars_100g"], fat: n.fat_100g,
      saturated: n["saturated-fat_100g"], trans: n["trans-fat_100g"], fibre: n.fiber_100g,
      sodium: Number.isFinite(n.sodium_100g) ? n.sodium_100g * 1000 :
        Number.isFinite(n.salt_100g) ? n.salt_100g * 400 : undefined,
    },
    ingredients: data.ingredients_text_en || data.ingredients_text,
    allergens: data.allergens_tags?.map(tag => tag.replace(/^en:/, "").replaceAll("-", " ")),
    vegetarian: tags.includes("en:vegetarian") || tags.includes("en:vegan"),
    nutriscore: /^[a-e]$/i.test(data.nutriscore_grade) ? data.nutriscore_grade : null,
    novaGroup: data.nova_group,
    packaging: data.packaging_tags?.map(tag => tag.replace(/^en:/, "")).join(", "),
    source: `https://world.openfoodfacts.org/product/${barcode}`,
  };
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const { barcode } = req.query;
  if (typeof barcode !== "string" || !/^\d{8,13}$/.test(barcode)) {
    return res.status(400).json({ error: "Enter an 8–13 digit barcode." });
  }
  const local = indianProducts.find(item => item.barcode === barcode);
  if (local) return res.status(200).json({ status: "success", product: local });

  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v3/product/${barcode}.json`, {
      headers: { "User-Agent": "FoodLens/1.0 (local food scanner)" },
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 404) return res.status(404).json({ error: "Barcode not found." });
    if (!response.ok) throw new Error("Catalogue unavailable");
    const { product } = await response.json();
    if (!product) return res.status(404).json({ error: "Barcode not found." });
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    return res.status(200).json({ status: "success", product: parseProduct(product, barcode) });
  } catch {
    return res.status(503).json({ error: "The catalogue is unavailable. Enter the details from the pack." });
  }
}
