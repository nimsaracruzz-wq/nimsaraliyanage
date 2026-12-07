import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

export type CountryOption = {
  code: CountryCode;
  name: string;
  dialCode: string;
};

const regionNames =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

function resolveRegionName(code: CountryCode): string {
  try {
    return regionNames?.of(code) || code;
  } catch {
    return code;
  }
}

export const ALL_COUNTRIES: CountryOption[] = (() => {
  const list: CountryOption[] = getCountries().map((code) => ({
    code,
    name: resolveRegionName(code),
    dialCode: `+${getCountryCallingCode(code)}`,
  }));

  list.sort((a, b) => {
    if (a.code === "LK") return -1;
    if (b.code === "LK") return 1;
    return a.name.localeCompare(b.name, "en");
  });

  return list;
})();

const COUNTRY_BY_CODE = new Map<string, CountryOption>(
  ALL_COUNTRIES.map((item) => [item.code, item]),
);

export function getCountryByCode(code?: string | null): CountryOption {
  if (code) {
    const found = COUNTRY_BY_CODE.get(code.toUpperCase());
    if (found) return found;
  }
  return COUNTRY_BY_CODE.get("LK") ?? ALL_COUNTRIES[0]!;
}

export function getCountryName(code?: string | null): string {
  return getCountryByCode(code).name;
}

export function isValidCountryCode(code?: string | null): boolean {
  return Boolean(code && COUNTRY_BY_CODE.has(code.toUpperCase()));
}

const SAMPLE_NATIONAL_DIGITS: Partial<Record<CountryCode, string>> = {
  LK: "0718969472",
  JP: "09012345678",
  US: "4155552671",
  CA: "4165550199",
  GB: "07911123456",
  AU: "0412345678",
  NZ: "0211234567",
  IN: "9876543210",
  AE: "0501234567",
  SA: "0501234567",
  QA: "55123456",
  SG: "91234567",
  MY: "0123456789",
  DE: "015123456789",
  FR: "0612345678",
  IT: "3123456789",
  ES: "612345678",
  NL: "0612345678",
  CH: "0781234567",
  SE: "0701234567",
  KR: "01012345678",
  CN: "13800138000",
  HK: "91234567",
  PK: "03001234567",
  BD: "01712345678",
  MV: "7771234",
  BR: "11987654321",
  ZA: "0711234567",
  NG: "08021234567",
};

/**
 * Returns a realistic, country-formatted example phone placeholder for any of
 * the 240+ supported countries using libphonenumber-js AsYouType rules.
 */
export function getPhonePlaceholder(countryCode: string): string {
  const country = getCountryByCode(countryCode);
  const sampleDigits = SAMPLE_NATIONAL_DIGITS[country.code] ?? "712345678";
  const formatted = new AsYouType(country.code).input(sampleDigits);
  return formatted || sampleDigits;
}

export type FormattedPhoneResult = {
  formatted: string;
  detectedCountry?: CountryCode;
  isValid: boolean;
  e164?: string;
};

/**
 * Live-formats a phone number using official ITU/libphonenumber-js rules for
 * any of the 240+ countries. If the user pastes an international number with
 * a leading `+`, automatically detects the matching country code.
 */
export function formatPhoneForCountry(raw: string, countryCode: string): FormattedPhoneResult {
  const cleaned = raw.replace(/[^\d+\s\-().]/g, "");
  const trimmed = cleaned.trim();
  if (!trimmed) {
    return { formatted: "", isValid: false };
  }

  let activeCountry = getCountryByCode(countryCode).code;
  let detectedCountry: CountryCode | undefined;

  if (trimmed.startsWith("+")) {
    const intlParsed = parsePhoneNumberFromString(trimmed);
    if (intlParsed?.country && isValidCountryCode(intlParsed.country)) {
      activeCountry = intlParsed.country;
      detectedCountry = intlParsed.country;
    }
    const formatter = new AsYouType();
    const formatted = formatter.input(trimmed);
    if (!detectedCountry) {
      const aytCountry = formatter.getCountry();
      if (aytCountry && isValidCountryCode(aytCountry)) {
        activeCountry = aytCountry;
        detectedCountry = aytCountry;
      }
    }
    const finalParsed = parsePhoneNumberFromString(formatted, activeCountry);
    return {
      formatted,
      ...(detectedCountry ? { detectedCountry } : {}),
      isValid: Boolean(finalParsed?.isValid()),
      ...(finalParsed?.isValid() ? { e164: finalParsed.number } : {}),
    };
  }

  // Strip non-digits for AsYouType so deleting/re-formatting across country switches stays clean
  const digitsOnly = trimmed.replace(/\D/g, "");
  if (!digitsOnly) {
    return { formatted: "", isValid: false };
  }

  const formatted = new AsYouType(activeCountry).input(digitsOnly);
  const parsed = parsePhoneNumberFromString(formatted, activeCountry);
  return {
    formatted,
    isValid: Boolean(parsed?.isValid()),
    ...(parsed?.isValid() ? { e164: parsed.number } : {}),
  };
}
