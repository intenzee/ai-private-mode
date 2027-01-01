import type { Detector } from '@pm/core';
import { findAddresses } from './address.ts';
import { findPeople } from './person.ts';

/** On-device detectors for names and addresses. Word lists and rules only: nothing is downloaded. */
export function nameDetectors(): Detector[] {
  return [
    { id: 'names:person', detect: findPeople },
    { id: 'names:address', detect: findAddresses },
  ];
}
