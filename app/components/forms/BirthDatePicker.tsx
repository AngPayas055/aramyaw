"use client";
import { Select } from "antd";
type BirthDatePickerProps = {
  value?: string;
  onChange?: (value: string) => void;
  maxDate: string;
  label?: string;
  disabled?: boolean;
  required?: boolean;
};

const months = Array.from({ length: 12 }, (_, index) =>
  new Intl.DateTimeFormat("en-PH", {
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2000, index, 1))),
);

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

function getDaysInMonth(year: string, month: string): number {
  // A 400-year offset preserves leap years and avoids Date.UTC's handling of years 0–99.
  return new Date(Date.UTC(Number(year) + 400, Number(month), 0)).getUTCDate();
}

export default function BirthDatePicker({
  value = "",
  onChange,
  maxDate,
  label = "Birthdate",
  disabled = false,
  required = false,
}: BirthDatePickerProps) {
  const [year = "", month = "", day = ""] = value.split("-");
  const [maxYear, maxMonth, maxDay] = maxDate.split("-");

  const monthCount = year === maxYear ? Number(maxMonth) : 12;
  const dayCount =
    year && month
      ? year === maxYear && month === maxMonth
        ? Number(maxDay)
        : getDaysInMonth(year, month)
      : 0;

  function updateDate(nextYear: string, nextMonth: string, nextDay: string) {
    if (nextYear === maxYear && nextMonth > maxMonth) {
      nextMonth = "";
    }

    if (nextYear && nextMonth) {
      const lastDay =
        nextYear === maxYear && nextMonth === maxMonth
          ? Number(maxDay)
          : getDaysInMonth(nextYear, nextMonth);

      if (Number(nextDay) > lastDay) nextDay = "";
    } else {
      nextDay = "";
    }

    onChange?.([nextYear, nextMonth, nextDay].join("-"));
  }

  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2">{label}</legend>

      <div className="grid grid-cols-[1fr_1.5fr_1fr] gap-2">
        <div className="flex min-w-0 flex-col gap-1 text-sm">
          <span>Year</span>
          <Select<string>
            aria-label={`${label} year`}
            aria-required={required}
            className="w-full"
            placeholder="YYYY"
            value={year || undefined}
            disabled={disabled}
            showSearch={{ optionFilterProp: "label" }}
            options={Array.from({ length: Number(maxYear) }, (_, index) => {
              const optionYear = String(Number(maxYear) - index).padStart(4, "0");
              return { label: optionYear, value: optionYear };
            })}
            onChange={(nextYear) => updateDate(nextYear, month, day)}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1 text-sm">
          <span>Month</span>
          <Select<string>
            aria-label={`${label} month`}
            aria-required={required}
            className="w-full"
            placeholder="Month"
            value={month || undefined}
            disabled={disabled}
            options={months.slice(0, monthCount).map((name, index) => ({
              label: name,
              value: twoDigits(index + 1),
            }))}
            onChange={(nextMonth) => updateDate(year, nextMonth, day)}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1 text-sm">
          <span>Day</span>
          <Select<string>
            aria-label={`${label} day`}
            aria-required={required}
            className="w-full"
            placeholder="DD"
            value={day || undefined}
            disabled={disabled || !year || !month}
            options={Array.from({ length: dayCount }, (_, index) => ({
              label: String(index + 1),
              value: twoDigits(index + 1),
            }))}
            onChange={(nextDay) => updateDate(year, month, nextDay)}
          />
        </div>
      </div>
    </fieldset>
  );
}
