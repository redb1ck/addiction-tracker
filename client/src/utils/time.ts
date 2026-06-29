const DAY_MS = 86400000;

const plural = (value: number, forms: [string, string, string]) => {
  const abs = Math.abs(value) % 100;
  const last = abs % 10;

  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
};

export const getDaysSince = (date: string) => {
  const parsed = new Date(date);
  const year = parsed.getUTCFullYear();
  const timestamp = parsed.getTime();

  if (!Number.isFinite(timestamp) || year < 1900 || timestamp > Date.now()) {
    return 0;
  }

  return Math.max(0, Math.floor((Date.now() - timestamp) / DAY_MS));
};

export const formatDurationPartList = (totalDays: number) => {
  let rest = Math.max(0, Math.floor(totalDays));
  const years = Math.floor(rest / 365);
  rest %= 365;
  const months = Math.floor(rest / 30);
  rest %= 30;
  const weeks = Math.floor(rest / 7);
  const days = rest % 7;

  const parts = [
    years && `${years} ${plural(years, ["год", "года", "лет"])}`,
    months && `${months} ${plural(months, ["месяц", "месяца", "месяцев"])}`,
    weeks && `${weeks} ${plural(weeks, ["неделя", "недели", "недель"])}`,
    days && `${days} ${plural(days, ["день", "дня", "дней"])}`,
  ].filter(Boolean) as string[];

  return parts.length ? parts : ["0 дней"];
};

export const formatDurationParts = (totalDays: number) =>
  formatDurationPartList(totalDays).join(" ");
