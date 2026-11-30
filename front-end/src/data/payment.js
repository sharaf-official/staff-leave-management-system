// Payment helpers for the register wizard (kept out of the component file so React fast-refresh stays happy).

export const BANKS = ["Commercial Bank", "Sampath Bank", "Bank of Ceylon", "People's Bank", "Hatton National Bank", "NDB Bank"];
export const WALLETS = ["Genie", "FriMi", "eZ Cash", "mCash"];

export const addDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};
export const fmtDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const emptyPay = { method: "card", cardName: "", cardNumber: "", expiry: "", cvc: "", bank: BANKS[0], wallet: WALLETS[0], mobile: "" };

// returns an object of field errors (empty object = valid)
export function validatePay(p) {
  const e = {};
  if (p.method === "card") {
    const digits = p.cardNumber.replace(/\D/g, "");
    if (!p.cardName.trim()) e.cardName = "Enter the name on the card.";
    if (digits.length < 13 || digits.length > 19) e.cardNumber = "Enter a valid card number.";
    const m = p.expiry.match(/^(\d{2})\/(\d{2})$/);
    if (!m || +m[1] < 1 || +m[1] > 12) e.expiry = "Use MM/YY.";
    else {
      const end = new Date(2000 + +m[2], +m[1], 0, 23, 59, 59);
      if (end < new Date()) e.expiry = "This card has expired.";
    }
    if (!/^\d{3,4}$/.test(p.cvc)) e.cvc = "3 or 4 digits.";
  }
  if (p.method === "wallet" && p.mobile.replace(/\D/g, "").length < 9) e.mobile = "Enter the wallet mobile number.";
  return e;
}

// what is safe to send to the server (never the full card number or CVC)
export function payPayload(p) {
  if (p.method === "card") return { method: "card", last4: p.cardNumber.replace(/\D/g, "").slice(-4) };
  if (p.method === "bank") return { method: "bank", detail: p.bank };
  return { method: "wallet", detail: p.wallet };
}