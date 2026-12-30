import { saveRecord, readRecords } from "./supabaseClient";
import { forPortion } from "./nutrition";

export function saveProductScan(userId, product, price, amount) {
  return saveRecord("product_history", {
    user_id: userId,
    barcode: product.barcode || null,
    product_name: product.productName,
    brand: product.brands,
    price,
    currency: "INR",
    category: product.category,
    nutriscore: product.nutriscore || null,
    nova_group: product.novaGroup || null,
    image_url: product.image || null,
    scanned_at: new Date().toISOString(),
    nutrients: forPortion(product, amount),
    amount,
    product,
  });
}

export async function getUserScannedProducts(userId, limit = 10) {
  const result = await readRecords("product_history", userId);
  return { ...result, data: result.data?.slice(0, limit) };
}

export async function getUserStats(userId) {
  const { data, error } = await readRecords("product_history", userId);
  if (error) return { error };
  const purchases = data.filter(item => item.currency === "INR");
  const totalSpent = purchases.reduce((sum, item) => sum + Number(item.price), 0);
  return {
    data: {
      totalScans: data.length,
      totalSpent,
      averagePrice: purchases.length ? totalSpent / purchases.length : 0,
    },
  };
}
