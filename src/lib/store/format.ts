export const currencySymbol = (currency: string) => (currency === "INR" ? "₹" : `${currency} `);
export const formatPrice = (amount: number, currency: string) => `${currencySymbol(currency)}${amount.toLocaleString("en-IN")}`;
