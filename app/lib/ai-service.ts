const API_KEY = process.env.EXPO_PUBLIC_HUG_API_KEY;
const HF_MODEL = "meta-llama/Meta-Llama-3-8B-Instruct";
const HF_API_URL = "https://router.huggingface.co/v1/chat/completions";

export interface CategorizedSMS {
  amount: number;
  merchant: string;
  category: string;
  originalText: string;
}

export async function categorizeSMSBatch(messages: { body: string; date: number }[]): Promise<CategorizedSMS[]> {
  if (!API_KEY) {
    console.error('HUG_API_KEY is not defined');
    return [];
  }

  const prompt = `You are a highly reliable financial SMS parser for INDIAN BANK TRANSACTION MESSAGES.

TASK:
For EACH SMS message I give you, create ONE JSON object with the fields:
1. amount (number) – the DEBIT amount only, numeric value ONLY (e.g. 19.00). Strip currency text like "Rs.", "INR", "₹". Prefer the amount that is explicitly "debited for Rs." or similar.
2. merchant (string) – the payee / where the money went.
   - For UPI texts like "Your VPA ... is debited for Rs.19.00 and credited to gpayrecharge@okpayaxis (...)", always treat the receiver after "credited to" as the merchant.
   - Examples:
     - "gpayrecharge@okpayaxis" -> "Google Pay Recharge"
     - anything containing "punemahanagar" or "pmpml" -> "PMPML Transport"
     - handles starting with "paytm" (e.g. "paytmqr5xnpt6@ptys") -> "Paytm"
   - Ignore the bank name (like "SINDHUDURG DCC BANK") as merchant.
3. category (string) – ONE of: Food, Shopping, Transport, Bills, Housing, Essentials, General.
   - Transport: "punemahanagar", "pmpml", "bus", "metro", "uber", "ola", "rapido", "train".
   - Food: "swiggy", "zomato", "restaurant", "cafe", "pizza", "burger", "blinkit", "zepto".
   - Shopping: "amazon", "flipkart", "myntra", "ajio", "mall", "nykaa".
   - Bills: "recharge", "prepaid", "postpaid", "dth", "electricity", "gas", "water", "broadband", "jio", "vi", "airtel".
   - Housing: "rent", "maintenance", "furniture", "urban company".
   - Essentials: groceries or daily essentials that are not clearly Food or Shopping.
   - If no clear signal, use "General".
4. originalText (string) – the EXACT original SMS body as given.

STRICT FORMAT:
- Return ONLY a raw JSON array.
- The array MUST contain one object PER input message, in the SAME ORDER as the messages I send.
- No extra keys other than: amount, merchant, category, originalText.
- Do NOT wrap in markdown, and do NOT add explanations or any other text.

MESSAGES TO PROCESS:
${messages.map((m, i) => `${i + 1}. ${m.body}`).join('\n')}`;

  let retries = 2;
  while (retries > 0) {
    try {
      const startTime = Date.now();
      console.log(`[AI] Processing ${messages.length} messages with HF... Retries left: ${retries - 1}`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000); // 12s per attempt

      const response = await fetch(HF_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: HF_MODEL,
          messages: [{ role: "user", content: prompt }],
          max_tokens: 1200,
          temperature: 0,
        }),
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[AI] API Error ${response.status}: ${errorText}`);
        if (response.status === 503 || response.status === 429) {
          retries--;
          await new Promise(r => setTimeout(r, 2000)); // Wait 2s before retry
          continue;
        }
        return [];
      }

      const data = await response.json();
      const duration = Date.now() - startTime;
      console.log(`[AI] Response received in ${duration}ms`);

      if (!data.choices || !data.choices[0].message || !data.choices[0].message.content) {
        console.error('[AI] Unexpected response structure:', JSON.stringify(data));
        return [];
      }

      let content = data.choices[0].message.content;
      
      // Robust JSON Extraction: Find the first [ and last ]
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        console.error('[AI] No JSON array found in response');
        return [];
      }

      const result = JSON.parse(jsonMatch[0]);
      return Array.isArray(result) ? result : (result.results || result.expenses || []);
    } catch (error: any) {
      retries--;
      if (error.name === 'AbortError') {
        console.error('[AI] Request timed out. Retrying...');
      } else {
        console.error('[AI] AI Error:', error.message);
        if (retries > 0) await new Promise(r => setTimeout(r, 1000));
        else return [];
      }
    }
  }
  return [];
}
