import { reworded } from '../../shared/edition';

// Volunteers have no employer, and this edition's Start here speaks of "your organization", so the
// kept core steps do too. Only these phrases change; anything else that says "employer" is left.
export const ORG_WORDING = [
  ['Your employer', 'Your organization'],
  ['your employer', 'your organization'],
  ['my employer', 'my organization'],
  ['the employer', 'the organization'],
  ['their employer', 'their organization'],
];

export const orgWorded = (value) => reworded(value, ORG_WORDING);
