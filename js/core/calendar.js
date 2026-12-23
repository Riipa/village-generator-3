/* Village calendar.
   A fantasy calendar keeps the sheet independent of the real world: 30 days per
   month, 12 months per year, counting from the year 1501. Day 0 is the day the
   village was rolled; days before that are negative. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const MONTH_DAYS = 30, MONTHS_PER_YEAR = 12, YEAR_BASE = 1501;

  /** Splits an absolute day count into { dayOfMonth, monthIndex, year }. */
  function dateOf(day) {
    const yearDays = MONTH_DAYS * MONTHS_PER_YEAR;
    const years = Math.floor(day / yearDays);
    const rest = Math.floor(day) - years * yearDays;
    return {
      dayOfMonth: (rest % MONTH_DAYS) + 1,
      monthIndex: Math.floor(rest / MONTH_DAYS),
      year: YEAR_BASE + years
    };
  }

  /**
   * Formats a day as "17. Blüemonde 1502".
   * lang optionally overrides the interface language for this one call, so a
   * German sheet can still show an English date in an exported file.
   */
  function formatDate(day, lang) {
    const active = DD.locale.getLang();
    const use = lang || active;
    const months = DD.DATA.names.months[use] || DD.DATA.names.months.de;
    const d = dateOf(day);
    return d.dayOfMonth + '. ' + months[d.monthIndex] + ' ' + d.year;
  }

  /** Season of a day; the simulation uses it for weather effects. */
  function seasonOf(day) {
    const m = dateOf(day).monthIndex;
    if (m <= 1 || m === 11) return 'winter';
    if (m <= 4) return 'spring';
    if (m <= 7) return 'summer';
    return 'autumn';
  }

  DD.calendar = { dateOf, formatDate, seasonOf, MONTH_DAYS, MONTHS_PER_YEAR, YEAR_BASE };
})(typeof window !== 'undefined' ? window : globalThis);
