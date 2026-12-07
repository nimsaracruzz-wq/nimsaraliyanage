import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js";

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
