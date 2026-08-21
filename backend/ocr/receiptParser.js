const Tesseract = require('tesseract.js');

// Matches amounts like: $12.99  Rs. 450  INR 1,250.00  Total: 39.50
const AMOUNT_LABEL_REGEX = /(total|amount due|grand total|balance due|net amount)[^\d]{0,10}([$₹]?\s?[\d,]+\.?\d{0,2})/i;
const GENERIC_AMOUNT_REGEX = /[$₹]\s?([\d,]+\.\d{2})|(?:rs\.?|inr|usd)\s?([\d,]+\.?\d{0,2})/i;
const ANY_DECIMAL_REGEX = /\b(\d{1,6}\.\d{2})\b/;

const DATE_REGEXES = [
  /\b(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})\b/, // 12/05/2026, 12-05-26
  /\b(\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2})\b/, // 2026-05-12
  /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2},?\s+\d{2,4}\b/i // May 12, 2026
];

function cleanAmount(raw) {
  if (!raw) return null;
  const num = parseFloat(raw.replace(/,/g, ''));
  return Number.isFinite(num) ? num : null;
}

function extractAmount(lines, fullText) {
  // 1. Prefer lines that mention "total" / "amount due" etc.
  for (const line of lines) {
    const match = line.match(AMOUNT_LABEL_REGEX);
    if (match) {
      const amt = cleanAmount(match[2].replace(/[$₹]/g, ''));
      if (amt !== null) return amt;
    }
  }
  // 2. Fall back to any currency-prefixed number anywhere in the text.
  const generic = fullText.match(GENERIC_AMOUNT_REGEX);
  if (generic) {
    const amt = cleanAmount(generic[1] || generic[2]);
    if (amt !== null) return amt;
  }
  // 3. Last resort: the largest decimal-looking number on the receipt
  //    (receipts commonly list the grand total as the largest amount).
  const decimals = [...fullText.matchAll(new RegExp(ANY_DECIMAL_REGEX, 'g'))]
    .map((m) => cleanAmount(m[1]))
    .filter((n) => n !== null);
  if (decimals.length > 0) return Math.max(...decimals);

  return null;
}

function extractDate(fullText) {
  for (const regex of DATE_REGEXES) {
    const match = fullText.match(regex);
    if (match) {
      const parsed = new Date(match[0]);
      if (!isNaN(parsed.getTime())) return parsed;
    }
  }
  return null;
}

function extractMerchant(lines) {
  // Heuristic: the merchant name is usually one of the first non-empty,
  // non-numeric lines at the top of a receipt (store name / logo text).
  for (const line of lines.slice(0, 6)) {
    const trimmed = line.trim();
    if (
      trimmed.length >= 3 &&
      trimmed.length <= 40 &&
      !/^\d+$/.test(trimmed) &&
      !/(receipt|invoice|www\.|http|tel:|phone)/i.test(trimmed)
    ) {
      return trimmed;
    }
  }
  return lines[0] ? lines[0].trim() : 'Unknown Merchant';
}

/**
 * Run OCR on a receipt image buffer and extract structured fields.
 * @param {Buffer} imageBuffer
 */
async function parseReceipt(imageBuffer) {
  const { data } = await Tesseract.recognize(imageBuffer, 'eng');
  const fullText = data.text || '';
  const lines = fullText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const amount = extractAmount(lines, fullText);
  const date = extractDate(fullText);
  const merchant = extractMerchant(lines);

  return {
    rawText: fullText,
    merchant,
    amount,
    date: date ? date.toISOString() : null,
    confidence: data.confidence ?? null
  };
}

module.exports = { parseReceipt };
