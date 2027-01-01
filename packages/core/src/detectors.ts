import { ifsc, pan } from './detectors/codes.ts';
import { email, upi } from './detectors/handles.ts';
import { aadhaar, account, card, phone } from './detectors/numbers.ts';
import { otp, password } from './detectors/secrets.ts';
import type { Detector } from './types.ts';

export const coreDetectors = (): Detector[] => [
  aadhaar(), card(), pan(), ifsc(), email(), upi(), phone(), account(), password(), otp(),
];
