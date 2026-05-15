export class MarketCalendar {
  private static holidays: Set<string> = new Set();

  static isTradingTime(): boolean {
    const now = new Date();
    const dayOfWeek = now.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) return false;

    const dateStr = this.formatDate(now);
    if (this.holidays.has(dateStr)) return false;

    const hours = now.getHours();
    const minutes = now.getMinutes();
    const timeValue = hours * 60 + minutes;

    return timeValue >= 9 * 60 + 30 && timeValue <= 15 * 60;
  }

  static isMarketOpen(): boolean {
    return this.isTradingTime();
  }

  static nextOpenTime(): Date {
    const now = new Date();
    const candidate = new Date(now);
    candidate.setHours(9, 30, 0, 0);

    while (true) {
      if (candidate > now) {
        const dayOfWeek = candidate.getDay();
        const dateStr = this.formatDate(candidate);
        if (dayOfWeek !== 0 && dayOfWeek !== 6 && !this.holidays.has(dateStr)) {
          return candidate;
        }
      }
      candidate.setDate(candidate.getDate() + 1);
    }
  }

  static setHolidays(dates: string[]): void {
    this.holidays = new Set(dates);
  }

  static addHoliday(date: string): void {
    this.holidays.add(date);
  }

  private static formatDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
