import {
  createElement,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  CURRENCY_OPTIONS,
  DEFAULT_CURRENCY_CONTEXT,
  dismissCurrencyPrompt,
  formatUsdAmount,
  getCurrencyContext,
  selectCurrencyByCountry,
  shouldPromptForCurrencySelection,
} from "../utils/currency";

const CurrencyPricingContext = createContext(null);

export function CurrencyPricingProvider({ children }) {
  const [currencyContext, setCurrencyContext] = useState(
    DEFAULT_CURRENCY_CONTEXT
  );
  const [isUpdatingCurrency, setIsUpdatingCurrency] = useState(false);
  const [showCurrencyPrompt, setShowCurrencyPrompt] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    setShowCurrencyPrompt(shouldPromptForCurrencySelection());

    getCurrencyContext().then((resolvedContext) => {
      if (isMountedRef.current) {
        setCurrencyContext(resolvedContext);
      }
    });

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const setSelectedCountry = async (countryCode) => {
    setIsUpdatingCurrency(true);

    try {
      const resolvedContext = await selectCurrencyByCountry(countryCode);

      if (isMountedRef.current) {
        setCurrencyContext(resolvedContext);
        setShowCurrencyPrompt(false);
      }

      return resolvedContext;
    } finally {
      if (isMountedRef.current) {
        setIsUpdatingCurrency(false);
      }
    }
  };

  const closeCurrencyPrompt = () => {
    dismissCurrencyPrompt();
    setShowCurrencyPrompt(false);
  };

  const value = useMemo(
    () => ({
      currencyContext,
      currencyOptions: CURRENCY_OPTIONS,
      showCurrencyPrompt,
      closeCurrencyPrompt,
      isUpdatingCurrency,
      setSelectedCountry,
      formatUsdPrice: (usdAmount) => formatUsdAmount(usdAmount, currencyContext),
    }),
    [currencyContext, isUpdatingCurrency, showCurrencyPrompt]
  );

  return createElement(CurrencyPricingContext.Provider, { value }, children);
}

export default function useCurrencyPricing() {
  const context = useContext(CurrencyPricingContext);

  if (!context) {
    throw new Error(
      "useCurrencyPricing must be used within a CurrencyPricingProvider"
    );
  }

  return context;
}
