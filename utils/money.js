const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export function inr(amount) {
  return rupees.format(Number(amount));
}

export function purchasePrice(scan) {
  return scan.currency === "INR" ? inr(scan.price) : `£${Number(scan.price).toFixed(2)}`;
}
