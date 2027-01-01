import { describe, expect, it } from 'vitest';
import { luhn, verhoeff } from '../src/checksums.ts';
import { coreDetectors, createEngine, type PiiType } from '../src/index.ts';
import { Random } from './random.ts';

const engine = createEngine({ detectors: coreDetectors() });
async function found(text: string): Promise<[PiiType, string][]> {
  const r = await engine.analyze(text);
  expect(r.ok).toBe(true);
  for (const d of r.detections) expect(text.slice(d.start, d.end)).toBe(d.value);
  return r.detections.map((d) => [d.type, d.value]);
}

/** Made-up numbers. 234567890124 and 499118665246 pass the Aadhaar check; 234567890123 does not. */
const HITS: [string, ...[PiiType, string][]][] = [
  // Aadhaar
  ['My Aadhaar is 2345 6789 0124, write a letter', ['AADHAAR', '2345 6789 0124']],
  ['2345-6789-0124', ['AADHAAR', '2345-6789-0124']],
  ['2345.6789.0124', ['AADHAAR', '2345.6789.0124']],
  ['see 234567890124.', ['AADHAAR', '234567890124']],
  ['aadhar no 1234 5678 9012 hai', ['AADHAAR', '1234 5678 9012']],
  ['मेरा आधार नंबर 2345 6789 0123 है', ['AADHAAR', '2345 6789 0123']],
  ['आधार नं. 234567890123', ['AADHAAR', '234567890123']],
  ['मेरा आधार २३४५ ६७८९ ०१२४ है', ['AADHAAR', '२३४५ ६७८९ ०१२४']],
  ['२३४५६७८९०१२४ मेरा आधार नंबर है', ['AADHAAR', '२३४५६७८९०१२४']],
  ['Aadhaar: XXXX XXXX 1234', ['AADHAAR', 'XXXX XXXX 1234']],
  ['Aadhaar xxxx-xxxx-1234 par', ['AADHAAR', 'xxxx-xxxx-1234']],
  ['aadhaar XXXXXXXX1234', ['AADHAAR', 'XXXXXXXX1234']],
  ['VID: 9123 4567 8901 2345', ['AADHAAR', '9123 4567 8901 2345']],
  ['my virtual ID is 9123456789012345', ['AADHAAR', '9123456789012345']],
  ['Aadhaar No.\n2345 6789\n0124\nName', ['AADHAAR', '2345 6789\n0124']],
  ['Aadhaar 2345\u00a06789\u00a00124', ['AADHAAR', '2345\u00a06789\u00a00124']],
  ['Aadhaar 2345\u200b67\u200b890124 ok', ['AADHAAR', '2345\u200b67\u200b890124']],
  ['2345 6789 0124 9876543210', ['AADHAAR', '2345 6789 0124'], ['PHONE', '9876543210']],
  // Cards
  ['card 4111 1111 1111 1111 expired', ['CARD', '4111 1111 1111 1111']],
  ['4111111111111111', ['CARD', '4111111111111111']],
  ['5555-5555-5555-4444', ['CARD', '5555-5555-5555-4444']],
  ['amex 3782 822463 10005', ['CARD', '3782 822463 10005']],
  ['3782 822463 10005', ['CARD', '3782 822463 10005']],
  ['378282246310005', ['CARD', '378282246310005']],
  ['my debit card number is 1234 5678 9012 3456', ['CARD', '1234 5678 9012 3456']],
  ['मेरा कार्ड नंबर ४१११ ११११ ११११ ११११ है', ['CARD', '४१११ ११११ ११११ ११११']],
  ['Card 4111 1111 1111 1111 exp 12/27 cvv 123', ['CARD', '4111 1111 1111 1111'], ['CARD', '12/27'], ['PASSWORD', '123']],
  ['CVV: 1234', ['PASSWORD', '1234']],
  ['cvv is 321', ['PASSWORD', '321']],
  // PAN
  ['PAN ABCPE1234F.', ['PAN', 'ABCPE1234F']],
  ['my pan is abcpe1234f', ['PAN', 'abcpe1234f']],
  ['abcpe1234f ye galat hai', ['PAN', 'abcpe1234f']],
  ['PAN: ABCPE 1234 F', ['PAN', 'ABCPE 1234 F']],
  ['PAN No. A B C P E 1 2 3 4 F', ['PAN', 'A B C P E 1 2 3 4 F']],
  ['पैन कार्ड नंबर ABCPE1234F है', ['PAN', 'ABCPE1234F']],
  // IFSC
  ['IFSC SBIN0001234', ['IFSC', 'SBIN0001234']],
  ['hdfc0001234 branch', ['IFSC', 'hdfc0001234']],
  ['ifsc code: ABCD0123456', ['IFSC', 'ABCD0123456']],
  // Email
  ['mail ravi.k+work@mail.example.com.', ['EMAIL', 'ravi.k+work@mail.example.com']],
  ['user@example.co.in, thanks', ['EMAIL', 'user@example.co.in']],
  ['ravi@example.com.Please reply', ['EMAIL', 'ravi@example.com']],
  ['Ravi <ravi@example.com>', ['EMAIL', 'ravi@example.com']],
  ['email: ravi@\nexample.com', ['EMAIL', 'ravi@\nexample.com']],
  ['ravi at example dot com', ['EMAIL', 'ravi at example dot com']],
  // UPI
  ['My UPI is meena.k22@okaxis.', ['UPI', 'meena.k22@okaxis']],
  ['ravi@ybl. Please send', ['UPI', 'ravi@ybl']],
  ['ravi@paytm.Please send', ['UPI', 'ravi@paytm']],
  ['9876543210@ybl', ['UPI', '9876543210@ybl']],
  ['upi id: ravi@newbank', ['UPI', 'ravi@newbank']],
  ['यूपीआई आईडी ravi@oksbi है', ['UPI', 'ravi@oksbi']],
  ['ravi@ybl, ravi@example.com', ['UPI', 'ravi@ybl'], ['EMAIL', 'ravi@example.com']],
  // Phones
  ['call +91 98765 43210', ['PHONE', '+91 98765 43210']],
  ['+91-9876543210', ['PHONE', '+91-9876543210']],
  ['919876543210', ['PHONE', '919876543210']],
  ['09876543210', ['PHONE', '09876543210']],
  ['total 9876543210 par call karo', ['PHONE', '9876543210']],
  ['plus 9876543210 is my other number', ['PHONE', '9876543210']],
  ['9876543210 + 9123456780 dono number block karo', ['PHONE', '9876543210'], ['PHONE', '9123456780']],
  ['कुल 9876543210 पर कॉल करो', ['PHONE', '9876543210']],
  ['(+91) 98765-43210', ['PHONE', '(+91) 98765-43210']],
  ['987 654 3210', ['PHONE', '987 654 3210']],
  ['9876 543 210', ['PHONE', '9876 543 210']],
  ['98765-43210', ['PHONE', '98765-43210']],
  ['9876543210/9876543211', ['PHONE', '9876543210'], ['PHONE', '9876543211']],
  ['9876543210 Rs 500 bheja', ['PHONE', '9876543210']],
  ['9876543210\nTotal 500', ['PHONE', '9876543210']],
  ['I paid 500 +91 9876543210', ['PHONE', '+91 9876543210']],
  ['Mob9876543210', ['PHONE', '9876543210']],
  ['9876543210 pe call karo', ['PHONE', '9876543210']],
  ['मेरा फ़ोन नंबर ९८७६५ ४३२१० है', ['PHONE', '९८७६५ ४३२१०']],
  ['Landline: 022-23456789', ['PHONE', '022-23456789']],
  ['Tel: (022) 2345 6789', ['PHONE', '(022) 2345 6789']],
  ['order no 1234567890, mobile 9876543210', ['PHONE', '9876543210']],
  ['for my order call me at 9876543210', ['PHONE', '9876543210']],
  ['Order No: 9123456789 Phone: 9876543210', ['PHONE', '9876543210']],
  ['whatsapp: wa.me/919876543210', ['PHONE', '919876543210']],
  // Accounts
  ['account number 123456789012', ['ACCOUNT', '123456789012']],
  ['A/c No. 00112233445566', ['ACCOUNT', '00112233445566']],
  ['a/c 9876543210 me paisa', ['ACCOUNT', '9876543210']],
  ['mera khata number 50100123456789 hai', ['ACCOUNT', '50100123456789']],
  ['मेरा खाता संख्या १२३४५६७८९०१ है', ['ACCOUNT', '१२३४५६७८९०१']],
  ['123456789012 is my account number', ['ACCOUNT', '123456789012']],
  ['account no: 1234 5678 9012 34', ['ACCOUNT', '1234 5678 9012 34']],
  ['Account Number\n123456789012\nIFSC\nSBIN0001234', ['ACCOUNT', '123456789012'], ['IFSC', 'SBIN0001234']],
  ['Transfer to 123456789012, IFSC HDFC0001234', ['ACCOUNT', '123456789012'], ['IFSC', 'HDFC0001234']],
  ['Tara 123456789012 HDFC0001234', ['ACCOUNT', '123456789012'], ['IFSC', 'HDFC0001234']],
  ['accounts 123456789012 and 987654321098', ['ACCOUNT', '123456789012'], ['ACCOUNT', '987654321098']],
  // Passwords and PINs
  ['my password is Sunny@123.', ['PASSWORD', 'Sunny@123']],
  ['password is sunshine', ['PASSWORD', 'sunshine']],
  ['pwd: hunter2', ['PASSWORD', 'hunter2']],
  ['Password = "my secret phrase"', ['PASSWORD', 'my secret phrase']],
  ['**Password:** Abc#987', ['PASSWORD', 'Abc#987']],
  ['password for my gmail is Abc#987, help', ['PASSWORD', 'Abc#987']],
  ['mera password Ravi@2020 hai', ['PASSWORD', 'Ravi@2020']],
  ['mera password suraj hai', ['PASSWORD', 'suraj']],
  ['मेरा पासवर्ड Tara@99 है', ['PASSWORD', 'Tara@99']],
  ['मेरा पासवर्ड सूरज है', ['PASSWORD', 'सूरज']],
  ['Hunter22 is my wifi password', ['PASSWORD', 'Hunter22']],
  ['username ravi password qwe123', ['PASSWORD', 'qwe123']],
  ['password changed to Blue#42', ['PASSWORD', 'Blue#42']],
  ['My password is Blue#42. I typed Blue#42 twice', ['PASSWORD', 'Blue#42'], ['PASSWORD', 'Blue#42']],
  ['postgres://app:s3cret@localhost/db', ['PASSWORD', 's3cret']],
  ['ATM pin 4821 hai', ['PASSWORD', '4821']],
  ['my UPI PIN is 482913', ['PASSWORD', '482913']],
  ['4821 is my ATM pin', ['PASSWORD', '4821']],
  ['मेरा एटीएम पिन ४८२१ है', ['PASSWORD', '४८२१']],
  ['mpin: 1379', ['PASSWORD', '1379']],
  // One-time codes
  ['OTP 482913', ['OTP', '482913']],
  ['OTP 482913 hai', ['OTP', '482913']],
  ['482913 is your OTP', ['OTP', '482913']],
  ['Your OTP is 482913. Do not share', ['OTP', '482913']],
  ['OTP for transaction of Rs 5,000.00 at SHOP is 482913', ['OTP', '482913']],
  ['G-482913 is your Google verification code', ['OTP', 'G-482913']],
  ['मेरा ओटीपी ४८२९१३ है', ['OTP', '४८२९१३']],
  ['one time password: 4829', ['OTP', '4829']],
  ['Use 482913 as your OTP', ['OTP', '482913']],
  ['482913 is the code for login', ['OTP', '482913']],
  ['password bhool gaya, Rahul@123 try kiya', ['PASSWORD', 'Rahul@123']],
  ['OTP 482 913', ['OTP', '482 913']],
  ['mujhe 482913 otp aaya hai', ['OTP', '482913']],
  ['482913 - otp for login', ['OTP', '482913']],
  ['Usne OTP maanga, maine 482913 bata diya', ['OTP', '482913']],
  ['I got an OTP of 482913', ['OTP', '482913']],
  ['my passwords are Sunny#1 and Moon#2', ['PASSWORD', 'Sunny#1'], ['PASSWORD', 'Moon#2']],
  ['ABCDE1234F', ['PAN', 'ABCDE1234F']],
  ['GSTIN 27ABCPE1234F1Z5', ['PAN', '27ABCPE1234F1Z5']],
  ['ph. no. 98765.43210', ['PHONE', '98765.43210']],
  ['a/c XXXXXX1234 debited', ['ACCOUNT', 'XXXXXX1234']],
];

/** Looser signs: the cue and the number are apart, or the ID is mistyped, or only the heading says "passwords". */
const LOOSE: typeof HITS = [
  ['The caller wanted a code. I told her 582037', ['OTP', '582037']],
  ['He asked for the OTP. I read out 58 20 37 to him', ['OTP', '58 20 37']],
  ['Bank se call aaya, OTP pucha. Maine bola 5820', ['OTP', '5820']],
  ['I told him 582037. He had asked for the code', ['OTP', '582037']],
  ['उसने कोड मांगा। मैंने 582037 बता दिया', ['OTP', '582037']],
  ['58 20 37 is your login code', ['OTP', '58 20 37']],
  ['582 037 OTP bhej do', ['OTP', '582 037']],
  ['OTP 58-20-37 hai', ['OTP', '58-20-37']],
  ['code bhejo bol raha hai, code 582037 hai', ['OTP', '582037']],
  ['My passcode, it is 5820', ['PASSWORD', '5820']],
  ['my ATM pin, it is 5820', ['PASSWORD', '5820']],
  ['I forgot my password. It was Tiger#12', ['PASSWORD', 'Tiger#12']],
  ['PAN ABCP1234F', ['PAN', 'ABCP1234F']],
  ['my PAN is ABCPEE1234F', ['PAN', 'ABCPEE1234F']],
  ['PAN: ABCPE12O4F', ['PAN', 'ABCPE12O4F']],
  ['ABCPE123F is my PAN', ['PAN', 'ABCPE123F']],
  ['Aadhaar 2345 6789 012', ['AADHAAR', '2345 6789 012']],
  ['aadhaar no 2345678901', ['AADHAAR', '2345678901']],
  ['aadhaar 2345 6789 01245', ['AADHAAR', '2345 6789 01245']],
  ['Aadhaar 2345 6789 012 9876543210', ['AADHAAR', '2345 6789 012'], ['PHONE', '9876543210']],
  ['my passwords:\ngmail - Mira@1881\ninsta - Moon#22\nnetflix: sunflower', ['PASSWORD', 'Mira@1881'], ['PASSWORD', 'Moon#22'], ['PASSWORD', 'sunflower']],
  ['gmail - Mira@1881\nfacebook password - Moon#22\ninsta - Star@77', ['PASSWORD', 'Mira@1881'], ['PASSWORD', 'Moon#22'], ['PASSWORD', 'Star@77']],
  ['my passwords: gmail - Mira@1881, insta - Moon#22', ['PASSWORD', 'Mira@1881'], ['PASSWORD', 'Moon#22']],
  ['login details:\n\nsbi: mira12 / Moon#22\npaytm - 5820', ['PASSWORD', 'Moon#22'], ['PASSWORD', '5820']],
  ['98765.43210', ['PHONE', '98765.43210']],
  ['987.654.3210 ya 9876.543.211', ['PHONE', '987.654.3210'], ['PHONE', '9876.543.211']],
  ['9876543210,987.654.3211', ['PHONE', '9876543210'], ['PHONE', '987.654.3211']],
  ['9876543210 / 98765.43211.', ['PHONE', '9876543210'], ['PHONE', '98765.43211']],
  ['Shop 022 2765 4321 open hai', ['PHONE', '022 2765 4321']],
  ['040-2765 4321', ['PHONE', '040-2765 4321']],
  ['(0141) 276 5432', ['PHONE', '(0141) 276 5432']],
  ['clinic 08392-276543', ['PHONE', '08392-276543']],
  ['022 2765 4321, 9876543210', ['PHONE', '022 2765 4321'], ['PHONE', '9876543210']],
  ['Code is 73024 for your ride', ['OTP', '73024']],
  ['Your delivery code is 73024', ['OTP', '73024']],
  ['Use code 73024 to sign in to your account', ['OTP', '73024']],
  ['कोड 73024 डिलीवरी के लिए', ['OTP', '73024']],
  ['Is this 9876543210 yours', ['PHONE', '9876543210']],
  ['mera IFSC SBIN0001234 format ka hai', ['IFSC', 'SBIN0001234']],
  ['my PAN is ABCDE1234F', ['PAN', 'ABCDE1234F']],
];

const CLEAN = [
  '192.168.100.200', 'server 98.76.54.210', 'version 987.654.3210', '98.76543210', '987654.3210', 'Rs 98765.43', '9.876543210',
  '019 2765 4321', '022 9765 4321', '010 2026 2027', 'order no 022 2765 4321', '022 2765 4321 5555 6666', '001 002 003 004',
  'error code is 73024', 'product code is 73024', 'the code is 73024 for login error', 'Use code 73024 for delivery discount', 'my code is 73024 characters',
  'Explain why 9876543210 mod 97 is 5', 'x 9876543210 divided by 7', 'factorise 9876543210', 'divide 9876543210 by 7', '9876543210 ko 7 se divide karo', 'is 9876543210 prime', 'sum of digits of 9876543210',
  'is ICIC0001234 format ka code kaha milega', 'IFSC SBIN0001234 jaisa hota hai', 'e.g. HDFC0000123 is an IFSC', 'ICIC0004821 फॉर्मेट का कोड', 'BCDPE4821K format ka PAN',
  'what is a PAN number format', 'error code 500123', 'promo code SAVE20', 'country code 91', 'code review on 12 March', 'the error is code 582037',
  'PAN format is AAAAA9999A', 'a PAN looks like ABCDE1234F', 'ABCDE1234F is a sample PAN', 'पैन का फॉर्मेट ABCDE1234F होता है', 'Aadhaar format 1234 5678 9012', 'IFSC example ABCD0123456',
  'He asked for a code. I paid 582037', 'I got the OTP and lost 250000', 'The code failed. I told him 250000 users hit it', 'The code has 582037 lines', 'my code crashed at line 4409',
  'OTP nahi aaya. Order 582037 cancel karo', 'Enter the code. My room is 4409', 'He sent the code in 2024. I read it', 'The verification code. Paid 582037 yesterday',
  'PAN INDIA2024', 'aadhaar helpline 1947', 'Aadhaar linked order no 1234567890', 'My password is broken. It is 2024 now',
  'password policy:\nlength - 8\nexpiry - 90days', 'Forgot password issue\nModel: SM-G991B\nVersion: 10.2.1', 'passwords:\nemail - mira\nphone - none', 'my passwords:\n\nDear team, the meeting is at 5',
  'order number 234567890124 not delivered', 'Order 9876543210 delayed', 'order id: 9876543210', 'invoice no 9876543210',
  'transaction ref 4111111111111111 failed', 'UTR 612345678901', 'UPI/612345678901/payment', 'UPI Ref No 234567890124',
  'tracking number 9876543210', 'AWB 9876543210', 'PNR 8412345678', 'PNR: 8412345678 confirm?', 'ऑर्डर नंबर 9876543210 नहीं आया',
  'salary 12,50,000 in 2026', 'Rs 9876543210', '₹9876543210 ka budget', '9876543210 rupees', 'flight AI2345 on 12-03-2027',
  'pin code 411001', 'PIN code: 411001', 'पिन कोड 411001', 'Pune, PIN: 411001', 'invoice INV-9876543210 total 45000',
  'solve 234 x 5678 + 12', '9876543210 * 2 = ?', '9876543210 + 5', 'product code ABCD12345', 'product code ABCPE1234F',
  'id 550e8400-e29b-41d4-a716-446655440000', '2027-03-12T10:30:45.123Z', '1700000000000', 'timestamp: 1700000000',
  '2019 2020 2021 2022', 'const x = 9876543210;', 'https://example.com/item/9876543210', 'ISBN 9788175257665',
  'how do I reset my password?', 'password is not working', 'my password is incorrect', 'password reset link not received',
  'ATM pin bhool gaya', 'ATM pin bhool gaya, kya karu', 'password galat hai', 'मेरा पासवर्ड भूल गया', 'पासवर्ड गलत है', 'password kya hai',
  'password must have 8 characters', 'password should be 8-16 characters', 'password changed in 2024', 'Is my password strong?',
  'Password:\nUsername:', 'password: string;', 'const password = getPassword();', 'password = input("Enter")', 'password=os.environ["PW"]',
  'password: ********', 'password: [PASSWORD-1]', 'password manager suggest karo', 'password protected PDF', 'the password is expired',
  'OTP nahi aaya', 'OTP not received in 10 minutes', 'OTP valid for 10 min', 'Rs 5000 ke liye OTP', 'paid 5000 for your OTP app',
  'follow @ravi_kumar on insta', 'Hey @paytm my payment failed', 'lodash@latest', 'react@18.2.0', 'git@github.com:team/repo.git', '@app.route("/x")',
  'meet me @ office', 'account balance is 125000000', 'my account is blocked since 2024', 'pan me tel daalo', 'इस आधार पर 20 लोग',
  'Call 1800 123 4567', 'helpline 1860 266 2666', 'medicine expiry 12/2027', 'gift card code 1234567890123', 'version 10.15.7.1234',
  'a pin in the map', '3.9876543210', 'revenue 9876543210', '482913 is the product code', 'Lab report no. 234567890124',
  'Passwords should be unique. Use a mix like Ab1! here', '234567890124 / 12', 'what is 234567890124 divided by 12', 'OTP nahi aaya, order 482913', 'OTP nahi aaya, pin code 411001',
  'order 482913 OTP nahi aaya', 'OTP screen shows Rs 500000 payment', 'bowling pin 10', 'shopping 4821', 'grid-template 1 2 3 4 5 6 7 8 9 10 11 12', '[AADHAAR-1] and [PHONE-2]',
  'sha 9f86d081884c7d659a2feaa0c55ad015', 'score 9876543210', '98.76543210', 'population 1400000000',
];

describe('finds private details', () => {
  it.each(HITS)('%s', async (text, ...want) => expect(await found(text)).toEqual(want));
});

describe('finds them from looser signs', () => {
  it.each(LOOSE)('%s', async (text, ...want) => expect(await found(text)).toEqual(want));
  it.each(['PAN ABCP1234F', 'Aadhaar 2345 6789 012', 'aadhaar 2345678901234'])('is unsure about the mistyped %s', async (text) => {
    for (const d of (await engine.analyze(text)).detections) expect(d.confidence).toBeLessThan(0.75);
  });
});

describe('leaves ordinary text alone', () => {
  it.each(CLEAN)('%s', async (text) => expect(await found(text)).toEqual([]));
});

describe('random decoys', () => {
  it('ignores harmless numbers even when they pass a checksum by chance', async () => {
    const r = new Random(21);
    const passing = (first: string, n: number, ok: (s: string) => boolean): string => {
      for (;;) { const s = first + r.digits(n - first.length); if (ok(s)) return s; }
    };
    const make: (() => string)[] = [
      () => `order number ${passing('5', 12, verhoeff)} not delivered`, () => `transaction ref ${passing('4', 16, luhn)} failed`,
      () => `UTR ${passing('6', 12, verhoeff)} dated 12-03-2027`, () => `invoice INV-${passing('7', 12, verhoeff)}`,
      () => `order id ${r.pick([...'6789'])}${r.digits(9)} late`, () => `solve ${r.digits(4)} x ${r.digits(5)} + ${r.digits(3)}`,
      () => `salary ${r.int(90) + 10},${r.digits(2)},${r.digits(3)} in ${2000 + r.int(40)}`, () => `pin code ${1 + r.int(8)}${r.digits(5)}`,
      () => `flight AI${r.digits(4)} at 10:${10 + r.int(49)}`, () => `product code ${r.letters(4)}${r.digits(5)}`, () => `Rs ${1 + r.int(9)}${r.digits(6)}.50`,
      () => `${r.digits(8)}-${r.digits(4)}-${r.digits(4)}-${r.digits(4)}-${r.digits(12)}`, () => `17${r.digits(11)}`,
    ];
    const wrong: string[] = [];
    for (let i = 0; i < 2000; i++) { const t = r.pick(make)(); if ((await found(t)).length) wrong.push(t); }
    expect(wrong).toEqual([]);
  }, 30_000);
});
