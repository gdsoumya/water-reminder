import type { UnitPreference } from "../types";

const ML_PER_FLOZ = 29.5735;

export function mlToFloz(ml: number): number {
  return Math.round((ml / ML_PER_FLOZ) * 10) / 10;
}

export function flozToMl(floz: number): number {
  return Math.round(floz * ML_PER_FLOZ);
}

export function unitLabel(unit: UnitPreference): string {
  return unit === "floz" ? "fl oz" : "ml";
}

export function displayAmountShort(ml: number, unit: UnitPreference): string {
  return `${unit === "floz" ? mlToFloz(ml) : ml}`;
}

export function displayAmount(ml: number, unit: UnitPreference): string {
  return `${displayAmountShort(ml, unit)} ${unitLabel(unit)}`;
}

/** Format a Date as YYYY-MM-DD in local timezone (not UTC) */
export function localDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
