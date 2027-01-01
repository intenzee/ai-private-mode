/**
 * Words that say what a nearby number is, in English, Hindi and Hindi-English.
 * Patterns run on normalised text, so Hindi is written without dots under letters.
 */
export type LabelKind =
  | 'AADHAAR' | 'VID' | 'PAN' | 'CARD' | 'CVV' | 'PHONE' | 'LANDLINE' | 'ACCOUNT' | 'ACCOUNT_WEAK'
  | 'IFSC' | 'UPI' | 'EMAIL' | 'SECRET'
  /** Names a harmless number, such as "order number". */
  | 'HARMLESS'
  /** Only counts when it touches the number: "order 123", "Rs 500". */
  | 'HARMLESS_WEAK'
  /** A plain "code", which may be a one-time code. Treated like HARMLESS_WEAK for other numbers. */
  | 'CODE'
  /** A code for goods, such as "product code" or "SKU". */
  | 'PRODUCT';

const NUM = '(?:[ ._-]{0,2}(?:numbers?|nos?\\b\\.?|num\\b|nbr\\b|nambar|#|नंबर|नम्बर|नं\\.?|संख्या|क्रमांक))';
const IDISH = '(?:[ _-]?(?:numbers?|nos?\\b\\.?|num\\b|nambar|ids?\\b|codes?|ref(?:erence)?\\b|#|नंबर|नम्बर|नं\\.?|संख्या|क्रमांक|आईडी|कोड))';
const ORDERISH = 'order|invoice|inv|bill|transaction|txn|trans|tracking|booking|reference|ref|receipt|consignment|shipment|parcel|courier|delivery|docket|ticket|complaint|complain|request|case|application|registration|regn?|reg|roll|enroll?ment|serial|customer|client|consumer|user|member(?:ship)?|employee|emp|policy|folio|challan|awb|payment|refund|claim|voucher|patient|licen[cs]e|vehicle|engine|chassis|meter|passport|ration card|voter card|id card|identity card|sim card|sim|gift card|job card|report card|library card|loyalty card|ticket|batch|lot|part|model|session|device|report|sample|cheque|check|dd';
const ORDERISH_HI = 'ऑर्डर|आर्डर|इनवॉइस|इनवॉयस|चालान|बिल|ट्रांजैक्शन|ट्रांजेक्शन|लेनदेन|लेन-देन|ट्रैकिंग|बुकिंग|रसीद|शिकायत|टिकट|आवेदन|संदर्भ|रेफरेंस|ग्राहक|उपभोक्ता|रोल|पॉलिसी|सीरियल|पीएनआर';

/** Earlier entries win when two start at the same place. */
const SOURCES: [LabelKind, string, latin: boolean][] = [
  ['CODE', '(?:delivery|ride|trip|cab|pick-?up|sign-?in|log-?in)[ -]?codes?', true],
  ['HARMLESS', '(?:pin|zip|postal|area)[ -]?codes?|zip', true],
  ['HARMLESS', '(?:error|status|http|exit|response|country|dialling|source|promo|coupon|discount|referral|invite|gift|voucher|offer|dress|colou?r|hsn|sac|swift|bar|qr|stock|subject|course|centre|center|station|airport|state|city|currency|tax|job|plan|scheme|company|dealer|vendor|fault|reason|category|merchant|morse|paper|exam|college|school|language)[ -]?codes?', true],
  ['HARMLESS', 'पिन ?-?कोड|(?:प्रोमो|कूपन|एरर|देश|शाखा|ऑफर|प्रोडक्ट) ?कोड', false],
  ['SECRET', 'otps?|one[- ]?time[- ]?(?:password|passcode|pin|code)|verification code|pass ?words?|passwd|pwd|passcode|(?:atm |upi |card |t-?|m-?)?pin', true],
  ['SECRET', 'ओटीपी|पासवर्ड|(?:एटीएम |यूपीआई )?पिन', false],
  ['CVV', 'cvv2?|cvc2?|card (?:security|verification) (?:code|value)', true],
  ['CVV', 'सीवीवी', false],
  ['AADHAAR', `aa?d{1,2}h?a{1,2}r(?:[ -]?card)?${NUM}?|uidai|uid${NUM}?`, true],
  ['AADHAAR', `आधार(?! ?पर)(?: ?कार्ड)?(?: ?${NUM})?`, false],
  ['VID', 'vid|virtual id(?:entity)?', true],
  ['VID', 'वीआईडी|वर्चुअल आईडी', false],
  ['PAN', `pan(?:[ -]?card)?${NUM}?|permanent account number`, true],
  ['PAN', `पैन(?: ?कार्ड)?(?: ?${NUM})?`, false],
  ['PRODUCT', `(?:product|item|sku|model|part|coupon|promo|voucher|article|style|batch|serial)${IDISH}|sku|asin`, true],
  ['HARMLESS', `(?:${ORDERISH})(?: (?:transaction|order|payment|card))?${IDISH}+|utr${NUM}?|rrn${NUM}?|awb${NUM}?|pnr${NUM}?|isbn(?:-1[03])?|imei${NUM}?|iccid|gstin|gst${NUM}?|cin|ean|upc|hsn|cif${NUM}?|arn${NUM}?|uan${NUM}?|uhid|mrn|timestamp|epoch|(?:upi|imps|neft|rtgs)(?:[ -]?(?:ref(?:erence)?|txn|transaction)${IDISH}?| ?\\/| ?-(?= ?\\d))`, true],
  ['HARMLESS', `(?:${ORDERISH_HI}) ?${IDISH}`, false],
  ['HARMLESS_WEAK', `${ORDERISH}|id|product|item|version|build|number of|population|score|total|solve|calculate|sum|rs|inr|rupees|rupaye|amount|amt|balance|salary|price|cost|views|followers|value|revenue|gdp|profit|sales|quantity|qty|units|dollars|euros|people|users`, true],
  ['HARMLESS_WEAK', `${ORDERISH_HI}|राशि|रुपये|रूपये|रु|कुल|उत्पाद|₹|\\$|€|£`, false],
  ['CODE', 'codes?', true],
  ['CODE', 'कोड', false],
  ['IFSC', 'ifsc?(?:[ -]?codes?)?|branch code', true],
  ['IFSC', 'आईएफएससी|आइएफएससी', false],
  ['UPI', 'upi(?:[ -]?(?:ids?|address|handle))?|vpa|g ?pay|google pay|phonepe|paytm|bhim', true],
  ['UPI', 'यूपीआई', false],
  ['EMAIL', 'e-?mails?(?:[ -]?(?:id|address))?|mail(?: id)?|gmail', true],
  ['EMAIL', 'ईमेल|ई-मेल|मेल', false],
  ['ACCOUNT', `(?:a\\/c|acct?|ac|account|khata|khaata|khate)[ .]{0,2}${NUM}|a\\/c|acct|(?:beneficiary|savings|current|salary|loan) (?:a\\/c|account)|(?:bank|account) details`, true],
  ['ACCOUNT', `(?:खाता|खाते|अकाउंट|एकाउंट|अकाउन्ट)(?: की| का)? ?${NUM}|बैंक खाता`, false],
  ['ACCOUNT_WEAK', 'accounts?|khata|khaata|khate|khaate', true],
  ['ACCOUNT_WEAK', 'खाता|खाते|अकाउंट|एकाउंट|अकाउन्ट', false],
  ['CARD', `(?:credit|debit|atm)[ -]?cards?${NUM}?|cards?${NUM}?|visa|master ?card|rupay|amex|american express|maestro|diners`, true],
  ['CARD', `कार्ड(?: ?${NUM})?`, false],
  ['LANDLINE', `land ?line${NUM}?|tele ?phone${NUM}?|std${NUM}?|office (?:phone|number|no)`, true],
  ['LANDLINE', 'लैंडलाइन|टेलीफोन|दूरभाष', false],
  ['PHONE', `(?:phone|mobile|mob|cell|cell ?phone|tel|ph|whats ?app|contact|helpline|fone|fon|alternate|emergency)${NUM}?|wa\\.me|call(?:ing|ed)?|dial|sms|missed call|text me|reach me|ring me`, true],
  ['PHONE', `(?:फोन|मोबाइल|मोबाईल|व्हाट्सएप|व्हाट्सऐप|वॉट्सऐप|संपर्क|सम्पर्क|मो\\.|कॉल)(?: ?${NUM})?`, false],
];

const KINDS = SOURCES.map(([kind]) => kind);
const ALL = new RegExp(
  SOURCES.map(([, src, latin]) => (latin ? `((?<![A-Za-z])(?:${src})(?![A-Za-z]))` : `(${src})`)).join('|'),
  'gi',
);

export interface Label {
  kind: LabelKind;
  start: number;
  end: number;
}

export function findLabels(text: string): Label[] {
  const out: Label[] = [];
  for (const m of text.matchAll(ALL)) {
    let i = 1;
    while (m[i] === undefined) i++;
    out.push({ kind: KINDS[i - 1]!, start: m.index, end: m.index + m[0].length });
  }
  return out;
}
