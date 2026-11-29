"use client";

type BirthDatePickerProps = {
  value: string;
  onChange: (value: string) => void;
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

const selectClassName =
  "w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900 disabled:opacity-60";

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

function getDaysInMonth(year: string, month: string): number {
  // A 400-year offset preserves leap years and avoids Date.UTC's handling of years 0–99.
  return new Date(Date.UTC(Number(year) + 400, Number(month), 0)).getUTCDate();
}

export default function BirthDatePicker({
  value,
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

    onChange([nextYear, nextMonth, nextDay].join("-"));
  }

  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2">{label}</legend>

      <div className="grid grid-cols-[1fr_1.4fr_1fr] gap-2">
        <label className="flex min-w-0 flex-col gap-1 text-sm">
          Year
          <select
            className={selectClassName}
            value={year}
            required={required}
            onChange={(event) => updateDate(event.target.value, month, day)}
          >
            <option value="" disabled>YYYY</option>
            {Array.from({ length: Number(maxYear) }, (_, index) => {
              const optionYear = String(Number(maxYear) - index).padStart(4, "0");

              return (
                <option key={optionYear} value={optionYear}>
                  {optionYear}
                </option>
              );
            })}
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1 text-sm">
          Month
          <select
            className={selectClassName}
            value={month}
            required={required}
            onChange={(event) => updateDate(year, event.target.value, day)}
          >
            <option value="" disabled>Month</option>
            {months.slice(0, monthCount).map((name, index) => (
              <option key={name} value={twoDigits(index + 1)}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1 text-sm">
          Day
          <select
            className={selectClassName}
            value={day}
            disabled={!year || !month}
            required={required}
            onChange={(event) => updateDate(year, month, event.target.value)}
          >
            <option value="" disabled>DD</option>
            {Array.from({ length: dayCount }, (_, index) => (
              <option key={index + 1} value={twoDigits(index + 1)}>
                {index + 1}
              </option>
            ))}
          </select>
        </label>
      </div>
    </fieldset>
  );
}