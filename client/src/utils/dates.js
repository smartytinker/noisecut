// The server stores times in UTC. These helpers convert to and from the time
// zone of the person using the page.

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatDate = (value) => dateFormat.format(new Date(value));
export const formatDateTime = (value) => dateTimeFormat.format(new Date(value));

// A date as the text a date and time input needs: 2026-01-31T09:30
export function toInputValue(value) {
  const date = new Date(value);
  const two = (number) => String(number).padStart(2, '0');
  const day = [
    String(date.getFullYear()).padStart(4, '0'),
    two(date.getMonth() + 1),
    two(date.getDate()),
  ].join('-');
  return `${day}T${two(date.getHours())}:${two(date.getMinutes())}`;
}

// The text from a date and time input as a UTC time for the server.
// An empty input becomes null, so the server can say the field is required.
export function fromInputValue(text) {
  return text === '' ? null : toUtc(text);
}

// The first and last moment of a day picked in a filter, such as 2026-01-31.
export const startOfDay = (day) => (day ? toUtc(`${day}T00:00:00`) : '');
export const endOfDay = (day) => (day ? toUtc(`${day}T23:59:59.999`) : '');

function toUtc(text) {
  const date = new Date(text);
  // Pass on anything unreadable, so the server can explain what is wrong.
  return Number.isNaN(date.getTime()) ? text : date.toISOString();
}

// Tunings can be entered in any order, so look for the latest date.
export function getLatestTuning(tuningLog) {
  return sortNewestFirst(tuningLog)[0] ?? null;
}

export function sortNewestFirst(tuningLog) {
  return [...tuningLog].sort((a, b) => new Date(b.date) - new Date(a.date));
}
