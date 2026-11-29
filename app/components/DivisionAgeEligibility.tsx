import type { Division } from "@/types/division";

type Props = Pick<Division, "minAge" | "maxAge" | "ageCutoffDate">;

const dateFormat = new Intl.DateTimeFormat("en-PH", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function latestBirthDateForAge(cutoff: Date, age: number): Date {
  const date = new Date(cutoff);
  const cutoffMonth = date.getUTCMonth();

  date.setUTCFullYear(date.getUTCFullYear() - age);

  // Clamp February 29 to February 28 if the birth year isn't a leap year.
  if (date.getUTCMonth() !== cutoffMonth) {
    date.setUTCDate(0);
  }

  return date;
}

export default function DivisionAgeEligibility({
  minAge,
  maxAge,
  ageCutoffDate,
}: Props) {
  if (minAge == null && maxAge == null) {
    return <p>No age restriction for players.</p>;
  }

  if (minAge != null && maxAge != null && minAge > maxAge) {
    return <p>Maximum age must be at least the minimum age.</p>;
  }

  const cutoff = ageCutoffDate
    ? new Date(`${ageCutoffDate.slice(0, 10)}T00:00:00Z`)
    : null;

  if (!cutoff || Number.isNaN(cutoff.getTime())) {
    return <p>A cutoff date is required to calculate eligible birthdays.</p>;
  }

  const earliest = maxAge == null
    ? null
    : latestBirthDateForAge(cutoff, maxAge + 1);

  if (earliest) {
    earliest.setUTCDate(earliest.getUTCDate() + 1);
  }

  const latest = minAge == null
    ? null
    : latestBirthDateForAge(cutoff, minAge);

  return (
    <div className="space-y-1">
      <p>
        <strong>Eligible birthdays</strong>
      </p>
      <p>
        {earliest && latest
          ? `${dateFormat.format(earliest)} through ${dateFormat.format(latest)} (inclusive)`
          : earliest
            ? `Born on or after ${dateFormat.format(earliest)}`
            : latest && `Born on or before ${dateFormat.format(latest)}`}
      </p>
      <p className="text-sm">
        Player age is measured on {dateFormat.format(cutoff)}.
      </p>
    </div>
  );
}