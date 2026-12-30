export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const { category, nutriscore, barcode } = req.query;
  if ((category && (typeof category !== "string" || category.length > 120))
      || (barcode && (typeof barcode !== "string" || !/^\d{8,13}$/.test(barcode)))
      || (nutriscore && (typeof nutriscore !== "string" || !/^[a-e]$/i.test(nutriscore)))) {
    return res.status(400).json({ error: "Invalid product filters." });
  }

  try {
    // Base URL for the Open Food Facts API
    let url = "https://world.openfoodfacts.org/api/v2/search";

    // Build query parameters
    const params = new URLSearchParams({
      countries_tags: "en:india",
      fields:
        "code,product_name,brands,nutriscore_grade,image_front_url,categories_tags",
      page_size: "6", // Limit results
      sort_by: "unique_scans_n", // Sort by popularity
    });

    // Add category filter if provided
    if (category) {
      params.append("categories_tags", category);
    }

    // Add nutriscore filter if provided (show same or better)
    if (nutriscore) {
      const nutriscores = ["a", "b", "c", "d", "e"];
      const currentIndex = nutriscores.indexOf(nutriscore.toLowerCase());
      if (currentIndex !== -1) {
        const betterScores = nutriscores.slice(0, currentIndex + 1);
        params.append("nutriscore_grade", betterScores.join("|"));
      }
    }

    // Make the API request
    const response = await fetch(`${url}?${params.toString()}`, { signal: AbortSignal.timeout(10000), headers: { "User-Agent": "FoodLens/1.0 (local food scanner)" } });

    if (!response.ok) {
      throw new Error(`API responded with status: ${response.status}`);
    }

    const data = await response.json();

    // Format the response
    const alternatives = data.products.filter(item => item.code !== barcode && item.product_name).map((product) => ({
      barcode: product.code,
      name: product.product_name,
      brand: product.brands,
      nutriscore: product.nutriscore_grade,
      image: product.image_front_url,
      categories: product.categories_tags,
    }));

    res.status(200).json({
      status: "success",
      count: alternatives.length,
      alternatives,
    });
  } catch (error) {
    console.error("Error fetching alternatives:", error);
    res.status(500).json({
      status: "error",
      error: "Failed to fetch alternative products",
    });
  }
}
