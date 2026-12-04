// Small helpers used by app.js.

export const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];

/**
 * Create a DOM element: el('td', { className: 'x' }, 'text', otherElement).
 * Text is always added with textContent, never innerHTML, so data typed by
 * a user (e.g. a company called "<script>...") is shown as plain text and can
 * never run as code. This is how we prevent XSS (cross-site scripting).
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

/** Today's date as 'YYYY-MM-DD' in the browser's local time zone. */
export function todayISO() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

/** Whole days from today until the given 'YYYY-MM-DD' date (negative = in the past). */
export function daysUntil(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const [ty, tm, td] = todayISO().split('-').map(Number);
  // Date.UTC avoids daylight-saving shifts making a "day" 23 or 25 hours long.
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86_400_000);
}

const dateFormatter = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

/** '2026-03-05' -> 'Mar 5, 2026' (in the user's own locale). */
export function formatDate(isoDate) {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  return dateFormatter.format(new Date(y, m - 1, d));
}

const moneyFormatter = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

/** Show a salary range like "$60,000 – $75,000", or just one side if only one is set. */
export function formatSalary(min, max) {
  if (min == null && max == null) return '—';
  if (min != null && max != null) return `${moneyFormatter.format(min)} – ${moneyFormatter.format(max)}`;
  return min != null ? `From ${moneyFormatter.format(min)}` : `Up to ${moneyFormatter.format(max)}`;
}

/** Describe a follow-up date relative to today, with a CSS class for colour. */
export function describeFollowUp(isoDate) {
  if (!isoDate) return { text: '—', className: '' };
  const days = daysUntil(isoDate);
  if (days < 0) return { text: `${formatDate(isoDate)} (overdue)`, className: 'followup-overdue' };
  if (days === 0) return { text: 'Today', className: 'followup-soon' };
  if (days <= 7) return { text: `${formatDate(isoDate)} (in ${days}d)`, className: 'followup-soon' };
  return { text: formatDate(isoDate), className: '' };
}

/** Wait until the user stops typing before running fn (avoids one API call per keystroke). */
export function debounce(fn, delay = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
