/**
 * Telefone internacional com DDI. O número salvo é sempre no formato
 * +DDI seguido dos dígitos nacionais, sem espaços. Brasil mantém a regra
 * conhecida (DDD + 8 ou 9 dígitos, celular com 9). Os demais países aceitam
 * a quantidade típica de dígitos, sem travar demais.
 */
export interface PhoneCountry {
  /** Código ISO do país, usado como chave estável. */
  code: string;
  name: string;
  /** DDI sem o sinal de mais, ex.: "55". */
  dial: string;
  flag: string;
  minDigits: number;
  maxDigits: number;
  placeholder: string;
}

export const PHONE_COUNTRIES: PhoneCountry[] = [
  { code: "BR", name: "Brasil", dial: "55", flag: "🇧🇷", minDigits: 10, maxDigits: 11, placeholder: "(11) 99999-9999" },
  { code: "PT", name: "Portugal", dial: "351", flag: "🇵🇹", minDigits: 9, maxDigits: 9, placeholder: "912 345 678" },
  { code: "US", name: "Estados Unidos", dial: "1", flag: "🇺🇸", minDigits: 10, maxDigits: 10, placeholder: "(555) 123-4567" },
  { code: "ES", name: "Espanha", dial: "34", flag: "🇪🇸", minDigits: 9, maxDigits: 9, placeholder: "612 345 678" },
  { code: "AR", name: "Argentina", dial: "54", flag: "🇦🇷", minDigits: 10, maxDigits: 10, placeholder: "11 5555-5555" },
  { code: "MX", name: "México", dial: "52", flag: "🇲🇽", minDigits: 10, maxDigits: 10, placeholder: "55 1234 5678" },
  { code: "CL", name: "Chile", dial: "56", flag: "🇨🇱", minDigits: 9, maxDigits: 9, placeholder: "9 1234 5678" },
  { code: "CO", name: "Colômbia", dial: "57", flag: "🇨🇴", minDigits: 10, maxDigits: 10, placeholder: "300 123 4567" },
  { code: "PE", name: "Peru", dial: "51", flag: "🇵🇪", minDigits: 9, maxDigits: 9, placeholder: "912 345 678" },
  { code: "UY", name: "Uruguai", dial: "598", flag: "🇺🇾", minDigits: 8, maxDigits: 9, placeholder: "99 123 456" },
  { code: "PY", name: "Paraguai", dial: "595", flag: "🇵🇾", minDigits: 9, maxDigits: 9, placeholder: "981 123 456" },
  { code: "BO", name: "Bolívia", dial: "591", flag: "🇧🇴", minDigits: 8, maxDigits: 8, placeholder: "7123 4567" },
  { code: "VE", name: "Venezuela", dial: "58", flag: "🇻🇪", minDigits: 10, maxDigits: 10, placeholder: "412 123 4567" },
  { code: "GB", name: "Reino Unido", dial: "44", flag: "🇬🇧", minDigits: 10, maxDigits: 10, placeholder: "7400 123456" },
  { code: "DE", name: "Alemanha", dial: "49", flag: "🇩🇪", minDigits: 10, maxDigits: 11, placeholder: "151 12345678" },
  { code: "FR", name: "França", dial: "33", flag: "🇫🇷", minDigits: 9, maxDigits: 9, placeholder: "6 12 34 56 78" },
  { code: "IT", name: "Itália", dial: "39", flag: "🇮🇹", minDigits: 9, maxDigits: 10, placeholder: "312 345 6789" },
  { code: "JP", name: "Japão", dial: "81", flag: "🇯🇵", minDigits: 10, maxDigits: 11, placeholder: "90 1234 5678" },
  { code: "CA", name: "Canadá", dial: "1", flag: "🇨🇦", minDigits: 10, maxDigits: 10, placeholder: "(555) 123-4567" },
  { code: "AU", name: "Austrália", dial: "61", flag: "🇦🇺", minDigits: 9, maxDigits: 9, placeholder: "412 345 678" },
  { code: "AO", name: "Angola", dial: "244", flag: "🇦🇴", minDigits: 9, maxDigits: 9, placeholder: "923 123 456" },
  { code: "MZ", name: "Moçambique", dial: "258", flag: "🇲🇿", minDigits: 9, maxDigits: 9, placeholder: "84 123 4567" },
];

export const DEFAULT_PHONE_COUNTRY = PHONE_COUNTRIES[0];

export function phoneCountryByCode(code: string): PhoneCountry {
  return PHONE_COUNTRIES.find((country) => country.code === code) ?? DEFAULT_PHONE_COUNTRY;
}

function validNational(country: PhoneCountry, national: string): boolean {
  if (!/^\d+$/.test(national)) return false;
  if (national.length < country.minDigits || national.length > country.maxDigits) {
    return false;
  }
  if (country.code === "BR") {
    const ddd = Number(national.slice(0, 2));
    if (ddd < 11 || ddd > 99) return false;
    if (national.length === 11 && national[2] !== "9") return false;
  }
  return true;
}

/**
 * Normaliza para +DDI seguido dos dígitos nacionais, ou null se inválido.
 * Aceita o número já internacional ("+351 912 345 678") ou só a parte
 * nacional acompanhada do país escolhido no seletor.
 */
export function normalizeInternationalPhone(
  value: unknown,
  countryCode?: string,
): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;

  if (trimmed.startsWith("+")) {
    // DDI mais longo primeiro, para +598 não casar com um DDI menor.
    const candidates = [...PHONE_COUNTRIES].sort(
      (a, b) => b.dial.length - a.dial.length,
    );
    for (const country of candidates) {
      if (!digits.startsWith(country.dial)) continue;
      const national = digits.slice(country.dial.length);
      if (validNational(country, national)) return `+${country.dial}${national}`;
    }
    return null;
  }

  const country = countryCode
    ? phoneCountryByCode(countryCode)
    : DEFAULT_PHONE_COUNTRY;
  // Sem o sinal de mais, mas já com o DDI na frente e tamanho de sobra.
  const national =
    digits.startsWith(country.dial) &&
    digits.length > country.maxDigits &&
    validNational(country, digits.slice(country.dial.length))
      ? digits.slice(country.dial.length)
      : digits;
  if (!validNational(country, national)) return null;
  return `+${country.dial}${national}`;
}

/** Separa um telefone salvo em país e parte nacional, para preencher a tela. */
export function parseStoredPhone(phone: string | null | undefined): {
  country: PhoneCountry;
  national: string;
} {
  if (!phone) return { country: DEFAULT_PHONE_COUNTRY, national: "" };
  const digits = phone.replace(/\D/g, "");
  const candidates = [...PHONE_COUNTRIES].sort(
    (a, b) => b.dial.length - a.dial.length,
  );
  for (const country of candidates) {
    if (!digits.startsWith(country.dial)) continue;
    const national = digits.slice(country.dial.length);
    if (validNational(country, national)) return { country, national };
  }
  return { country: DEFAULT_PHONE_COUNTRY, national: digits };
}

/** Máscara leve enquanto digita: Brasil com DDD, demais em blocos. */
export function formatNationalPhone(country: PhoneCountry, value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, country.maxDigits);
  if (!digits) return "";
  if (country.code === "BR") {
    if (digits.length <= 2) return `(${digits}`;
    const ddd = digits.slice(0, 2);
    const rest = digits.slice(2);
    if (rest.length <= 4) return `(${ddd}) ${rest}`;
    const split = rest.length > 8 ? 5 : 4;
    return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
  }
  return digits.replace(/(\d{3})(?=\d)/g, "$1 ").trim();
}
