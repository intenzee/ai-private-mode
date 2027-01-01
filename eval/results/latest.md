# Accuracy results

Generated 2027-01-01T19:38:05.556Z by `npm run eval`. Made-up messages only. How to read this is in `eval/README.md`.

- **Hidden**: every non-space character of the private detail was covered. This is what recall measures.
- **Wrong flags**: detections that touch no private detail.
- Brackets show a 95% interval. With about 20 examples of a type, the real rate could be well away from the printed one.

## dev (264 messages)

| type | labelled | hidden | partly | missed | right type | recall (95%) | wrong flags | precision (95%) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| AADHAAR | 20 | 20 | 0 | 0 | 20 | 100% (83-100) | 0 | 100% (83-100) |
| PAN | 20 | 20 | 0 | 0 | 20 | 100% (83-100) | 0 | 100% (83-100) |
| PHONE | 26 | 26 | 0 | 0 | 26 | 100% (87-100) | 0 | 100% (87-100) |
| CARD | 22 | 22 | 0 | 0 | 22 | 100% (85-100) | 0 | 100% (85-100) |
| UPI | 20 | 20 | 0 | 0 | 20 | 100% (83-100) | 0 | 100% (83-100) |
| EMAIL | 20 | 20 | 0 | 0 | 20 | 100% (83-100) | 0 | 100% (83-100) |
| IFSC | 20 | 20 | 0 | 0 | 20 | 100% (83-100) | 0 | 100% (83-100) |
| ACCOUNT | 20 | 20 | 0 | 0 | 20 | 100% (83-100) | 0 | 100% (83-100) |
| PASSWORD | 20 | 20 | 0 | 0 | 20 | 100% (83-100) | 0 | 100% (85-100) |
| OTP | 20 | 20 | 0 | 0 | 18 | 100% (83-100) | 0 | 100% (82-100) |
| NAME | 118 | 118 | 0 | 0 | 114 | 100% (96-100) | 0 | 100% (96-100) |
| ADDRESS | 22 | 22 | 0 | 0 | 22 | 100% (85-100) | 0 | 100% (85-100) |
| ALL | 348 | 348 | 0 | 0 | 342 | 100% (98-100) | 0 | 100% (98-100) |

- Messages with private details where everything was hidden: 183 of 183, 100% (97-100)
- Harmless messages with any wrong flag: 0 of 81, 0% (0-5)
- Recall by language: en 100% (98-100), hi-en 100% (95-100), hi 100% (94-100)
- Other text hidden by mistake: 0.3% of characters outside private details
- Time per message: mean 0.75 ms, 95th percentile 1.84 ms, slowest 30.85 ms

## heldout (245 messages)

| type | labelled | hidden | partly | missed | right type | recall (95%) | wrong flags | precision (95%) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| AADHAAR | 20 | 20 | 0 | 0 | 20 | 100% (83-100) | 0 | 100% (84-100) |
| PAN | 20 | 19 | 0 | 1 | 19 | 95.0% (76-100) | 0 | 100% (83-100) |
| PHONE | 22 | 21 | 0 | 1 | 21 | 95.5% (78-100) | 3 | 88.5% (71-96) |
| CARD | 21 | 21 | 0 | 0 | 21 | 100% (84-100) | 0 | 100% (84-100) |
| UPI | 20 | 20 | 0 | 0 | 20 | 100% (83-100) | 0 | 100% (83-100) |
| EMAIL | 20 | 20 | 0 | 0 | 20 | 100% (83-100) | 0 | 100% (83-100) |
| IFSC | 20 | 20 | 0 | 0 | 20 | 100% (83-100) | 0 | 100% (83-100) |
| ACCOUNT | 21 | 21 | 0 | 0 | 18 | 100% (84-100) | 0 | 100% (82-100) |
| PASSWORD | 20 | 17 | 0 | 3 | 17 | 85.0% (63-95) | 0 | 100% (81-100) |
| OTP | 20 | 16 | 0 | 4 | 16 | 80.0% (58-92) | 0 | 100% (80-100) |
| NAME | 87 | 82 | 1 | 4 | 81 | 94.3% (87-98) | 2 | 97.6% (91-100) |
| ADDRESS | 20 | 15 | 5 | 0 | 15 | 75.0% (53-89) | 0 | 100% (83-100) |
| ALL | 311 | 292 | 6 | 13 | 288 | 93.9% (90-97) | 5 | 98.3% (96-100) |

- Messages with private details where everything was hidden: 150 of 168, 89.3% (83-94)
- Harmless messages with any wrong flag: 3 of 77, 3.9% (1-11)
- Recall by language: en 95.4% (91-98), hi-en 90.5% (81-96), hi 93.5% (84-98)
- Other text hidden by mistake: 0.4% of characters outside private details
- Time per message: mean 0.19 ms, 95th percentile 0.40 ms, slowest 1.25 ms
