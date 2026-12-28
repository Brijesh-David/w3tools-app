// Calendar arithmetic. Dates are UTC midnights, so clock changes can never add or lose a day.
import { lang } from './core.js';

export const DAY = 86400000;
export const fromInput = text => text ? new Date(`${text}T00:00:00Z`) : null;
export const toInput = date => date.toISOString().slice(0, 10);
export function today() {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export const addDays = (date, days) => new Date(date.getTime() + days * DAY);

// 31 January + 1 month = the last day of February
export function addMonths(date, months) {
    const first = new Date(date);
    first.setUTCDate(1);
    first.setUTCMonth(first.getUTCMonth() + months);
    const last = new Date(first);
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    first.setUTCDate(Math.min(date.getUTCDate(), last.getUTCDate()));
    return first;
}

export const daysBetween = (from, to) => Math.round((to - from) / DAY);

// Full years, months and days from an earlier to a later date
export function period(from, to) {
    let months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth();
    if (addMonths(from, months) > to) months--;
    return { years: Math.floor(months / 12), months: months % 12, days: daysBetween(addMonths(from, months), to), totalMonths: months };
}

export const longDate = date => new Intl.DateTimeFormat(lang() === 'gu' ? 'gu-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
