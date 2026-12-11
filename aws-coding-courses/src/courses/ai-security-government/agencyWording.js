import { reworded } from '../../shared/edition';

// Public servants work for an agency: this edition's Start here defines "your agency" once (any
// public office: city, county, state, tribal or federal; for a contractor, the office the contract
// is with), so the kept core steps say it too. Only these phrases change; anything else that says
// "employer" is left (two download lines in the core break before the word, on purpose kept).
export const AGENCY_WORDING = [
  ['Your employer', 'Your agency'],
  ['your employer', 'your agency'],
  ['my employer', 'my agency'],
  ['Our employer', 'Our agency'],
  ['the employer', 'the agency'],
  ['their employer', 'their agency'],
  ['most employers', 'most agencies'],
];

export const agencyWorded = (value) => reworded(value, AGENCY_WORDING);
