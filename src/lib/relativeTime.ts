const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

export function relativeTime(iso: string, now: number = Date.now()): string {
  const diff = now - new Date(iso).getTime();
  if (diff < MINUTE) return 'agora';
  if (diff < HOUR) {
    const m = Math.floor(diff / MINUTE);
    return `há ${m} ${m === 1 ? 'minuto' : 'minutos'}`;
  }
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    return `há ${h} ${h === 1 ? 'hora' : 'horas'}`;
  }
  if (diff < WEEK) {
    const d = Math.floor(diff / DAY);
    return `há ${d} ${d === 1 ? 'dia' : 'dias'}`;
  }
  if (diff < MONTH) {
    const w = Math.floor(diff / WEEK);
    return `há ${w} ${w === 1 ? 'semana' : 'semanas'}`;
  }
  if (diff < YEAR) {
    const mo = Math.floor(diff / MONTH);
    return `há ${mo} ${mo === 1 ? 'mês' : 'meses'}`;
  }
  const y = Math.floor(diff / YEAR);
  return `há ${y} ${y === 1 ? 'ano' : 'anos'}`;
}
