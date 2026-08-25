const SESSION_STORAGE_KEY = "linklore_currency_context_v1";
const SESSION_PROMPT_STORAGE_KEY = "linklore_currency_prompt_seen_v1";
const EXCHANGE_RATE_TIMEOUT_MS = 3000;

const WHOLE_NUMBER_CURRENCIES = new Set([
  "BDT",
  "IDR",
  "INR",
  "JPY",
  "KRW",
  "LKR",
  "MMK",
  "NPR",
  "PKR",
  "VND",
]);

const CURRENCY_DISPLAY_MAP = Object.freeze({
  USD: { prefix: "$", spaced: false },
  GBP: { prefix: "£", spaced: false },
  AED: { prefix: "AED", spaced: true },
  INR: { prefix: "Rs", spaced: true },
  PKR: { prefix: "Rs", spaced: true },
});

export const CURRENCY_OPTIONS = Object.freeze([
  Object.freeze({
    countryCode: "PK",
    countryName: "Pakistan",
    currency: "PKR",
    locale: "en-PK",
  }),
  Object.freeze({
    countryCode: "IN",
    countryName: "India",
    currency: "INR",
    locale: "en-IN",
  }),
  Object.freeze({
    countryCode: "US",
    countryName: "USA",
    currency: "USD",
    locale: "en-US",
  }),
  Object.freeze({
    countryCode: "AE",
    countryName: "UAE",
    currency: "AED",
    locale: "en-AE",
  }),
  Object.freeze({
    countryCode: "GB",
    countryName: "UK",
    currency: "GBP",
    locale: "en-GB",
  }),
]);

export const DEFAULT_CURRENCY_CONTEXT = Object.freeze({
  countryCode: "US",
  countryName: "USA",
  currency: "USD",
  rate: 1,
  locale: "en-US",
});

let memoryCache = null;
let pendingRequest = null;

function normalizeCurrencyCode(value) {
  return typeof value === "string" && value.trim()
    ? value.trim().toUpperCase()
    : "";
}

function normalizeCountryCode(value) {
  return typeof value === "string" && value.trim()
    ? value.trim().toUpperCase()
    : "";
}

function getSessionStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function getCurrencyOptionByCountry(countryCode) {
  const normalizedCountryCode = normalizeCountryCode(countryCode);

  return (
    CURRENCY_OPTIONS.find(
      (option) => option.countryCode === normalizedCountryCode
    ) || null
  );
}

function toCurrencyContext(option, rate = 1) {
  return {
    countryCode: option.countryCode,
    countryName: option.countryName,
    currency: option.currency,
    rate,
    locale: option.locale,
  };
}

function sanitizeCurrencyContext(value) {
  const option = getCurrencyOptionByCountry(value?.countryCode);
  const rate = Number(value?.rate);

  if (!option || !Number.isFinite(rate) || rate <= 0) {
    return null;
  }

  return toCurrencyContext(option, rate);
}

function readSessionCache() {
  const storage = getSessionStorage();

  if (!storage) {
    return null;
  }

  try {
    const rawValue = storage.getItem(SESSION_STORAGE_KEY);
    if (!rawValue) {
      return null;
    }

    return sanitizeCurrencyContext(JSON.parse(rawValue));
  } catch {
    return null;
  }
}

function persistSessionCache(currencyContext) {
  memoryCache = currencyContext;

  const storage = getSessionStorage();
  if (!storage) {
    return currencyContext;
  }

  try {
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(currencyContext));
  } catch {
    // Ignore storage errors and continue with in-memory cache.
  }

  return currencyContext;
}

function markCurrencyPromptSeen() {
  const storage = getSessionStorage();

  if (!storage) {
    return;
  }

  try {
    storage.setItem(SESSION_PROMPT_STORAGE_KEY, "1");
  } catch {
    // Ignore storage errors and continue without prompt persistence.
  }
}

async function fetchJsonWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    return response.json();
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * The keyless endpoint of the same provider. Same base currency (USD) and the
 * same rates object, under `rates` instead of `conversion_rates`. Used as a
 * fallback so conversion works without any env setup — before this existed,
 * a missing VITE_EXCHANGE_API_KEY made every non-USD selection silently
 * resolve back to USD and the nav converter appeared dead.
 */
const OPEN_RATE_ENDPOINT = "https://open.er-api.com/v6/latest/USD";

async function extractRate(data, currencyCode, ratesKey) {
  const rate = Number(data?.[ratesKey]?.[currencyCode]);
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error(`Missing exchange rate for ${currencyCode}`);
  }
  return rate;
}

async function fetchExchangeRate(currencyCode) {
  if (currencyCode === "USD") {
    return 1;
  }

  const apiKey = import.meta.env.VITE_EXCHANGE_API_KEY;

  if (apiKey) {
    try {
      const data = await fetchJsonWithTimeout(
        `https://v6.exchangerate-api.com/v6/${apiKey}/latest/USD`,
        EXCHANGE_RATE_TIMEOUT_MS
      );
      return extractRate(data, currencyCode, "conversion_rates");
    } catch {
      // Fall through to the keyless endpoint rather than failing the selection.
    }
  }

  const data = await fetchJsonWithTimeout(OPEN_RATE_ENDPOINT, EXCHANGE_RATE_TIMEOUT_MS);
  return extractRate(data, currencyCode, "rates");
}

export async function getCurrencyContext() {
  if (memoryCache) {
    return memoryCache;
  }

  const sessionCache = readSessionCache();
  if (sessionCache) {
    memoryCache = sessionCache;
    return sessionCache;
  }

  return DEFAULT_CURRENCY_CONTEXT;
}

export function shouldPromptForCurrencySelection() {
  const storage = getSessionStorage();

  if (!storage) {
    return false;
  }

  try {
    const hasSeenPrompt = storage.getItem(SESSION_PROMPT_STORAGE_KEY) === "1";
    return !hasSeenPrompt && !readSessionCache();
  } catch {
    return false;
  }
}

export function dismissCurrencyPrompt() {
  markCurrencyPromptSeen();
}

export async function selectCurrencyByCountry(countryCode) {
  const option = getCurrencyOptionByCountry(countryCode);
  markCurrencyPromptSeen();

  if (!option) {
    return persistSessionCache(DEFAULT_CURRENCY_CONTEXT);
  }

  if (option.currency === "USD") {
    return persistSessionCache(DEFAULT_CURRENCY_CONTEXT);
  }

  if (
    !pendingRequest ||
    pendingRequest.countryCode !== option.countryCode
  ) {
    pendingRequest = {
      countryCode: option.countryCode,
      promise: (async () => {
      try {
        const rate = await fetchExchangeRate(option.currency);
        return persistSessionCache(toCurrencyContext(option, rate));
      } catch {
        return persistSessionCache(DEFAULT_CURRENCY_CONTEXT);
      }
      })(),
    };
  }

  try {
    return await pendingRequest.promise;
  } finally {
    pendingRequest = null;
  }
}

export function parseUsdAmount(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const match = String(value ?? "").match(/\d+(\.\d+)?/);
  return match ? Number.parseFloat(match[0]) : 0;
}

export function getDiscountedUsdAmount(priceValue, discountValue) {
  const price = parseUsdAmount(priceValue);
  const discount = Number.parseFloat(String(discountValue ?? ""));
  const hasDiscount = Number.isFinite(discount) && discount > 0;

  return hasDiscount
    ? Number((price - (price * discount) / 100).toFixed(2))
    : price;
}

function getFractionDigits(currencyCode) {
  return WHOLE_NUMBER_CURRENCIES.has(currencyCode) ? 0 : 2;
}

function formatNumber(value, locale, fractionDigits) {
  try {
    return new Intl.NumberFormat(locale || undefined, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(value);
  } catch {
    return value.toFixed(fractionDigits);
  }
}

export function convertUsdAmount(
  usdAmount,
  currencyContext = DEFAULT_CURRENCY_CONTEXT
) {
  const amount = parseUsdAmount(usdAmount);
  const rate =
    Number.isFinite(currencyContext?.rate) && currencyContext.rate > 0
      ? currencyContext.rate
      : 1;
  const currency = normalizeCurrencyCode(currencyContext?.currency) || "USD";
  const fractionDigits = getFractionDigits(currency);
  const convertedAmount = amount * rate;
  const roundedAmount =
    fractionDigits === 0
      ? Math.round(convertedAmount)
      : Number(convertedAmount.toFixed(fractionDigits));

  return {
    amount: roundedAmount,
    currency,
    fractionDigits,
  };
}

export function formatUsdAmount(
  usdAmount,
  currencyContext = DEFAULT_CURRENCY_CONTEXT
) {
  const { amount, currency, fractionDigits } = convertUsdAmount(
    usdAmount,
    currencyContext
  );
  const displayConfig = CURRENCY_DISPLAY_MAP[currency] || {
    prefix: currency,
    spaced: true,
  };
  const formattedNumber = formatNumber(
    amount,
    currencyContext?.locale,
    fractionDigits
  );

  return displayConfig.spaced
    ? `${displayConfig.prefix} ${formattedNumber}`
    : `${displayConfig.prefix}${formattedNumber}`;
}
