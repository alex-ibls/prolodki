import { DomainError } from "@/lib/errors";

export const textAreaLimit = 1000;
export const listingDescriptionLimit = textAreaLimit;

export function readTextArea(raw: string, label: string) {
  const value = raw.trim();
  if (value.length > textAreaLimit) {
    throw new DomainError(`${label} — не больше ${textAreaLimit} символов`);
  }
  return value;
}

export function readListingDescription(raw: string) {
  return readTextArea(raw, "Описание");
}
