import { GoogleGenerativeAI } from "@google/generative-ai";
import { authenticateApiRequest } from "../../../utils/apiAuth";

// API handler for generating product suggestions using Gemini AI
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const auth = await authenticateApiRequest(req);
    if (!auth.user) return res.status(auth.status).json({ error: auth.error });

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: "Gemini API key required for AI insights." });
    }

    const { productInfo, price } = req.body || {};

    if (!productInfo || typeof productInfo !== "object" || Array.isArray(productInfo)
        || typeof productInfo.productName !== "string" || productInfo.productName.trim().length < 1
        || productInfo.productName.length > 160
        || !productInfo.nutrients || typeof productInfo.nutrients !== "object"
        || Array.isArray(productInfo.nutrients)
        || (price !== undefined && (!Number.isFinite(Number(price)) || Number(price) < 0 || Number(price) > 10000000))) {
      return res.status(400).json({ error: "Product information is required" });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    // Create a structured prompt for Gemini
    const prompt = `Analyse this product for an Indian shopper. Use INR, Indian grocery alternatives and local packaging practices. Never invent retail prices or missing label data. Analyse the supplied portion and provide helpful suggestions in plain text (no markdown formatting). Format your response as a JSON object with the following structure:

{
  "recycling": "Clear instructions for recycling the packaging, written in plain text",
  "health": "Analysis of nutritional value and health implications, written in plain text",
  "alternatives": "2-3 healthier alternative products, written in plain text",
  "usage": "Best ways to use or consume this product, written in plain text",
  "environmental": "Environmental impact analysis, written in plain text"${
    price
      ? ',\n  "price": "Analysis of the price paid (₹' +
        price +
        ') compared to typical market prices for similar products, including whether it appears to be good value"'
      : ""
  }
}

Product Information:
- Name: ${productInfo.productName}
- Portion: ${productInfo.amount} ${productInfo.unit}
- Nutrients in this portion: ${JSON.stringify(productInfo.nutrients)}
- Brand: ${productInfo.brands}
- Nutrition Score: ${productInfo.nutriscore || "N/A"}
- NOVA Group: ${productInfo.novaGroup || "N/A"}
- Ingredients: ${productInfo.ingredients || "N/A"}
- Packaging: ${productInfo.packaging || "N/A"}${
      price ? "\n- Price Paid: ₹" + price : ""
    }

Please provide detailed suggestions in each category. Keep each suggestion concise but informative.
Do not use any markdown formatting (no **, -, #, etc.). Use simple plain text with regular punctuation.
Remember to format the response as a valid JSON object with the exact keys specified above.`;

    // Get response from Gemini
    const model = genAI.getGenerativeModel({ model: "gemini-3.1-flash-lite", generationConfig: { responseMimeType: "application/json" } });
    const result = await model.generateContent(prompt, { timeout: 20000 });
    const response = await result.response;
    const text = response.text();

    // Parse the JSON response
    let suggestions;
    try {
      suggestions = JSON.parse(text);

      // Clean any remaining markdown from the response
      Object.keys(suggestions).forEach((key) => {
        if (typeof suggestions[key] === "string") {
          suggestions[key] = suggestions[key]
            .replace(/\*\*/g, "") // Remove bold
            .replace(/\n\n/g, "\n") // Replace double newlines with single
            .replace(/^\s*[-•]\s*/gm, "") // Remove list markers
            .replace(/#{1,6}\s/g, "") // Remove headers
            .trim();
        }
      });
    } catch (error) {
      // If JSON parsing fails, use a more robust text extraction
      suggestions = {
        recycling:
          text.match(/recycling["']?\s*:\s*["']([^"']*)["']/i)?.[1] ||
          text
            .match(/Recycling Instructions:?(.*?)(?=Health Analysis:|$)/s)?.[1]
            ?.trim() ||
          "",

        health:
          text.match(/health["']?\s*:\s*["']([^"']*)["']/i)?.[1] ||
          text
            .match(/Health Analysis:?(.*?)(?=Alternative Suggestions:|$)/s)?.[1]
            ?.trim() ||
          "",

        alternatives:
          text.match(/alternatives["']?\s*:\s*["']([^"']*)["']/i)?.[1] ||
          text
            .match(/Alternative Suggestions:?(.*?)(?=Usage Tips:|$)/s)?.[1]
            ?.trim() ||
          "",

        usage:
          text.match(/usage["']?\s*:\s*["']([^"']*)["']/i)?.[1] ||
          text
            .match(/Usage Tips:?(.*?)(?=Environmental Impact:|$)/s)?.[1]
            ?.trim() ||
          "",

        environmental:
          text.match(/environmental["']?\s*:\s*["']([^"']*)["']/i)?.[1] ||
          text
            .match(/Environmental Impact:?(.*?)(?=Price Analysis:|$)/s)?.[1]
            ?.trim() ||
          "",

        price: price
          ? text.match(/price["']?\s*:\s*["']([^"']*)["']/i)?.[1] ||
            text.match(/Price Analysis:?(.*?)$/s)?.[1]?.trim() ||
            ""
          : undefined,
      };

      // Clean any markdown from extracted text
      Object.keys(suggestions).forEach((key) => {
        if (typeof suggestions[key] === "string") {
          suggestions[key] = suggestions[key]
            .replace(/\*\*/g, "")
            .replace(/\n\n/g, "\n")
            .replace(/^\s*[-•]\s*/gm, "")
            .replace(/#{1,6}\s/g, "")
            .trim();
        }
      });
    }

    if (!suggestions.alternatives && suggestions.healthier_alternatives) {
      suggestions.alternatives = suggestions.healthier_alternatives;
    }

    // Validate that we have at least some content
    if (Object.values(suggestions).every((v) => !v)) {
      throw new Error("Failed to generate meaningful suggestions");
    }

    return res.status(200).json({
      status: "success",
      suggestions,
    });
  } catch (error) {
    console.error("Error generating suggestions:", error);
    return res.status(500).json({
      status: "error",
      error: "Failed to generate suggestions",
    });
  }
}
