const number = new Intl.NumberFormat("en-GB");
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

export const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(
    Date.UTC(2001, month, 1),
  ),
);

export const whole = (value: number) => number.format(value);

export const dayLabel = (day: number, startMonth: number) =>
  `Day ${day}, ${date.format(Date.UTC(2001, startMonth - 1, 1 + day))}`;
