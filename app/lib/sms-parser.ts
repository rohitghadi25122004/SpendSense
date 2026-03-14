export interface ParsedExpense {
  amount: string;
  merchant: string;
  categoryName: string;
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Food: ['swiggy', 'zomato', 'restaurant', 'cafe', 'starbucks', 'mcdonalds', 'kfc', 'burger', 'pizza', 'blinkit', 'zepto'],
  Shopping: ['amazon', 'flipkart', 'myntra', 'ajio', 'reliance', 'mall', 'zara', 'h&m', 'shopping'],
  Transport: ['uber', 'ola', 'rapido', 'metro', 'petrol', 'fuel', 'shell', 'irctc', 'indigo', 'airtel'],
  Bills: ['recharge', 'electricity', 'water', 'gas', 'broadband', 'jio', 'vi', 'bill', 'insurance'],
  Housing: ['rent', 'maintenance', 'furniture', 'urban company'],
};

export function parseSMS(text: string): ParsedExpense | null {
  // 1. Extract Amount
  // Matches: ₹123.45, Rs. 123, INR 123, etc.
  const amountRegex = /(?:rs\.?|inr|₹)\s?([\d,]+\.?\d*)/i;
  const amountMatch = text.match(amountRegex);
  const amount = amountMatch ? amountMatch[1].replace(/,/g, '') : '';

  if (!amount) return null;

  // 2. Extract Merchant
  // Matches: at MerchantName, to MerchantName, on MerchantName
  const merchantRegex = /(?:at|to|on)\s+([A-Z0-9\s&]+?)(?:\s+using|\s+balance|\s+from|\s+on|\.)/i;
  let merchant = 'General Expense';
  const merchantMatch = text.match(merchantRegex);
  if (merchantMatch) {
    merchant = merchantMatch[1].trim();
  } else {
    // Fallback search for common names if the "at/to" pattern fails
    const allKeywords = Object.values(CATEGORY_KEYWORDS).flat();
    for (const kw of allKeywords) {
      if (text.toLowerCase().includes(kw)) {
        merchant = kw.charAt(0).toUpperCase() + kw.slice(1);
        break;
      }
    }
  }

  // 3. Determine Category
  let categoryName = 'Essentials'; // Default
  const lowerText = text.toLowerCase();
  
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => lowerText.includes(kw))) {
      categoryName = cat;
      break;
    }
  }

  return { amount, merchant, categoryName };
}
