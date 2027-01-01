import type { Detection } from '@pm/core';
import { firstNameLevel, isStop, wordKey } from './lexicon.ts';

const SOURCE = 'names:address';

/*
 * An address is read as pieces between commas and line breaks. A piece can show a unit
 * ("Flat 304", "मकान नंबर 45"), a street or area word, a town or a PIN code. Neighbouring pieces
 * are joined, and the group counts as an address only when it points at one place: a unit or a
 * building number with a street or area, or a village with its post office, district or PIN code.
 */

const LATIN = '[a-z]';
const DEVA = '[\\u0900-\\u097f]';
const B = `(?<!${LATIN}|${DEVA}|\\d)`;
const E = `(?!${LATIN}|${DEVA})`;
const any = (list: string): string => list.trim().split(/\s*\|\s*|\n/).filter(Boolean).join('|');

const NUMBER_WORD = '(?:no|nos|number|num|nbr|nambar|नं|नंबर|नम्बर|संख्या|क्र)';
const UNIT_ID = '(?:#\\s?)?(?:[a-z]{1,3}[-/ ]?)?[\\d०-९]{1,5}(?:[-/][a-z\\d०-९]{1,5}){0,4}[a-z]?(?![\\d%])';
const UNIT = new RegExp(
  `${B}(?:(?:${any(`flat|house|h|hno|plot|room|rm|shop|door|d|office|quarter|qtr|qr|villa|bungalow|kothi|unit|suite|block|blk|ward|makan|makaan|khasra|gali|gala|apt|apartment|building|bldg|survey|shed|tower|wing
    फ्लैट|मकान|म|प्लॉट|प्लाट|दुकान|कमरा|क्वार्टर|क्वाटर|वार्ड|गली|कोठी|हाउस|घर|ऑफिस|ब्लॉक`)})(?![a-z\\u0900-\\u097f])\\.?\\s?(?:${NUMBER_WORD}\\.?)?\\s?[:#-]?\\s?${UNIT_ID}${E}`
  + `|(?:post|p\\.?\\s?o\\.?)\\s?box\\s?(?:no\\.?\\s?)?\\d{1,6}|#\\s?\\d{1,5}(?:[-/][a-z\\d]{1,5}){0,3}(?![\\d%])|(?:${any('h|d|q|म|मु')})\\.\\s?(?:no|नं|n)\\.?\\s?[:#-]?\\s?${UNIT_ID}${E})`, 'giu');
/** Units strong enough on their own. "Block 4" or "Ward 7" often just follows a street. */
const LEAD_NUMBER = new RegExp(`^(?:#\\s?)?(?:[a-z]{1,2}[-/ ]?)?[\\d०-९]{1,4}(?:[-/][a-z\\d०-९]{1,5}){0,4}[a-z]?(?=$|\\s|\\.)`, 'iu');
const STREET_WORD = any(`road|rd|street|st|marg|lane|gali|galli|cross|main|salai|sarani|path|highway|avenue|bypass|chowk|circle|bazar|bazaar|market|mandi|ring road
  मार्ग|रोड|सड़क|गली|चौक|बाजार|मंडी|सरणी|पथ`);
const AREA_WORD = any(`nagar|colony|sector|sec(?=[\\s-]{0,2}\\d)|phase|layout|enclave|vihar|extension|extn|society|soc|apartment|apartments|apts|residency|heights|towers|tower|complex|chawl|mohalla|muhalla|bagh|puram|garden|gardens|park|estate|bhavan|bhawan|building|floor|block|stage|township|niwas|nivas|villa|khand|kunj|ganj|peth|wadi|pada|bye lane|hostel|campus|plaza|chambers|arcade|cantt|cantonment
  नगर|कॉलोनी|कालोनी|सेक्टर|विहार|एन्क्लेव|सोसायटी|सोसाइटी|अपार्टमेंट|मोहल्ला|मुहल्ला|बाग|पुरम|पार्क|मंजिल|तल|टॉवर|भवन|निवास|कुंज|गंज|खंड|बस्ती`);
const NEAR_WORD = any('near|opp|opposite|behind|beside|next to|off|ke paas|ke samne|ke pichhe|ke saamne|के पास|के सामने|के पीछे|के निकट|निकट|समीप');
const VILLAGE_WORD = any('village|vill|vpo|gaon|gram|gaav|ग्राम|गांव|गाँव|मौजा');
const RURAL_WORD = any('post|post office|p\\.?\\s?o|po|tehsil|teh|taluka|taluk|tq|mandal|district|dist|distt|jila|zila|thana|p\\.?s|पोस्ट|डाकघर|तहसील|तालुका|जिला|ज़िला|थाना|प्रखंड');
const STATES = any(`andhra pradesh|arunachal pradesh|assam|bihar|chhattisgarh|goa|gujarat|haryana|himachal pradesh|himachal|jharkhand|karnataka|kerala|madhya pradesh|maharashtra|manipur|meghalaya|mizoram|nagaland|odisha|orissa|punjab|rajasthan|sikkim|tamil nadu|tamilnadu|telangana|tripura|uttar pradesh|uttarakhand|west bengal|delhi|jammu|kashmir|ladakh|puducherry|u\\.?p|m\\.?p|a\\.?p|h\\.?p|w\\.?b|t\\.?n|j\\s?&\\s?k
  उत्तर प्रदेश|मध्य प्रदेश|बिहार|राजस्थान|हरियाणा|पंजाब|झारखंड|उत्तराखंड|छत्तीसगढ़|महाराष्ट्र|गुजरात|दिल्ली|हिमाचल प्रदेश|पश्चिम बंगाल|ओडिशा|कर्नाटक|उ\\.\\s?प्र|म\\.\\s?प्र|उ\\.\\s?प्र\\.`);
const CITIES = any(`agra|ahmedabad|ajmer|aligarh|allahabad|prayagraj|amravati|amritsar|asansol|aurangabad|bangalore|bareilly|belgaum|bengaluru|bhilai|bhopal|bhubaneswar|bikaner|bokaro|chandigarh|chennai|coimbatore|cuttack|dehradun|dhanbad|durgapur|erode|faridabad|gandhinagar|gaya|ghaziabad|gorakhpur|guntur|gurgaon|gurugram|guwahati|gwalior|haldwani|howrah|hubli|hyderabad|imphal|indore|jabalpur|jaipur|jalandhar|jalgaon|jammu|jamnagar|jamshedpur|jhansi|jodhpur|kanpur|karnal|kochi|kolhapur|kolkata|kollam|kota|kottayam|kozhikode|lucknow|ludhiana|madurai|mangalore|mangaluru|mathura|meerut|moradabad|mumbai|muzaffarpur|mysore|mysuru|nagpur|nanded|nashik|navi mumbai|nellore|new delhi|noida|greater noida|panipat|patiala|patna|pune|raipur|rajkot|ranchi|rohtak|rourkela|saharanpur|salem|shillong|shimla|siliguri|solapur|sonipat|srinagar|surat|thane|thiruvananthapuram|thrissur|tirunelveli|tirupati|trichy|udaipur|ujjain|vadodara|varanasi|vellore|vijayawada|visakhapatnam|vizag|warangal
  आगरा|अजमेर|अलीगढ़|इंदौर|इलाहाबाद|प्रयागराज|उज्जैन|उदयपुर|कानपुर|कोटा|कोलकाता|गाजियाबाद|गोरखपुर|ग्वालियर|चंडीगढ़|चेन्नई|जबलपुर|जयपुर|जोधपुर|जौनपुर|झांसी|देहरादून|धनबाद|नई दिल्ली|नागपुर|नोएडा|पटना|पुणे|फरीदाबाद|बरेली|बीकानेर|भोपाल|मथुरा|मुंबई|मुरादाबाद|मेरठ|रांची|रायपुर|लखनऊ|वाराणसी|सहारनपुर|सूरत|हैदराबाद|गुरुग्राम`);

const has = (list: string, flags = 'iu'): RegExp => new RegExp(`${B}(?:${list})${E}`, flags);
const RE = {
  street: has(STREET_WORD), area: has(AREA_WORD), near: has(NEAR_WORD), village: has(VILLAGE_WORD), rural: has(RURAL_WORD),
  state: has(STATES), city: has(CITIES),
};
const EVIDENCE = has([STREET_WORD, AREA_WORD, RURAL_WORD, STATES, CITIES, VILLAGE_WORD].join('|'), 'giu');
const PIN = /(?<![\d०-९])[1-9१-९][\d०-९]{2}\s?[\d०-९]{3}(?![\d०-९])/u;
/** Words that say an address comes next. */
const LEAD_IN = has(any(`address|residing at|resident of|live at|lives at|living at|stay at|staying at|r/o|deliver to|ship to|pick me up from|office|flat is|house is|home is|ghar|niwasi|pata|pate|rehta|rehte|located at|moved to
  घर(?!\\s?(?:नं|नंबर|संख्या|[\\d०-९]))|पता|निवासी|पते|रहता|रहते`), 'giu');
/** A piece with one of these is a sentence or another field, not part of an address. */
const SENTENCE = has(any(`is|was|are|were|has|have|had|will|would|should|please|write|draft|make|because|which|who|what|when|how|why|my|your|his|her|their|our|i|we|you|they|lift|rent|phone|mobile|email|aadhaar|pan|contact|ph|tel|account
  hai|hain|tha|thi|ho|kar|karo|karna|likho|likh|mujhe|mera|meri|mere|naam|ne|ko|phone|bhej|bheje|bhejna|rehte|rehta|raha|rahi|rahe|ye|yeh|aur|liye
  है|हैं|था|थी|थे|में|मेरा|मेरी|मेरे|मुझे|को|ने|लिखो|लिख|लिखिए|लिखें|फोन|मोबाइल|आधार|पैन|नाम|और|कृपया|यह|इस|किराया`));
const FIELD = /^\s*[\p{L}\p{M}][\p{L}\p{M}'’. ]{0,24}\s?[:=]/u;
/** "at 14 tilak road": a building number with a street, typed in lower case. */
const INNER_STREET = new RegExp(`(?<=\\s)\\d{1,4}(?:[-/][a-z\\d]{1,4}){0,3}(?=(?:\\s\\p{L}{2,20}){1,3}\\s(?:${STREET_WORD})${E})`, 'iu');
const SHORT_PLACE = /^\s*(?:[\p{L}\p{M}.'’()-]+(?:\s+|$)){1,5}$/u;

interface Piece {
  start: number;
  end: number;
  text: string;
  unit: boolean;
  lead: boolean;
  street: boolean;
  area: boolean;
  near: boolean;
  village: boolean;
  rural: boolean;
  town: boolean;
  pin: boolean;
  /** Where the address begins inside a piece that also holds other words. */
  cutStart: number;
  /** Where the address ends inside a piece that runs on into a sentence. */
  cutEnd: number;
  /** Follows words such as "address" or "resident of". */
  cued: boolean;
  /** The piece holds other words before or after its address part. */
  before: boolean;
  after: boolean;
  breakAfter: boolean;
}

const lastEnd = (re: RegExp, s: string, from = 0): number => {
  let end = -1;
  for (const m of s.matchAll(re)) if (m.index >= from) end = m.index + m[0].length;
  return end;
};

function readPiece(text: string, start: number, end: number, breakAfter: boolean): Piece {
  let s = text.slice(start, end);
  const lead = s.length - s.trimStart().length;
  start += lead;
  s = s.trim();
  end = start + s.length;

  let cutStart = 0;
  let before = false;
  let cued = false;
  // "My new address is Flat 304" and "Address: 12": begin after the last lead-in.
  // One that follows the PIN code belongs to the next sentence.
  const leadIn = lastEnd(LEAD_IN, s);
  const firstPin = PIN.exec(s);
  if (leadIn >= 0 && leadIn < s.length && !(firstPin && firstPin.index < leadIn)) {
    const skip = /^\s*(?:is|hai|है|ye|at|in|no)?\s*(?:[:\-–]|hai|है)?\s*/iu.exec(s.slice(leadIn))![0].length;
    cutStart = leadIn + skip;
    before = true;
    cued = true;
  } else {
    const field = FIELD.exec(s);
    if (field) { cutStart = field[0].length + /^\s*/.exec(s.slice(field[0].length))![0].length; before = true; }
  }
  UNIT.lastIndex = cutStart;
  const unitMatch = UNIT.exec(s);
  const village = RE.village.exec(s.slice(cutStart));
  let unit = false;
  if (unitMatch) {
    unit = true;
    if (unitMatch.index > cutStart) {
      const head = s.slice(cutStart, unitMatch.index);
      // "Sai Residency Flat 4" keeps its first words, "parcel to Flat 4" does not.
      if (!RE.area.test(head) && !RE.street.test(head) || SENTENCE.test(head)) { cutStart = unitMatch.index; before = true; }
    }
  } else if (village && village.index > 0 && !/^\s*\p{Lu}/u.test(s.slice(cutStart))) {
    cutStart += village.index;
    before = true;
  }
  let body = s.slice(cutStart);
  const numbered = LEAD_NUMBER.exec(body);
  let leadNumber = numbered !== null;
  // A number further in: "shift to 27 Park Street", "gate of B-703".
  if (!leadNumber && !unit) {
    const inner = /(?<=\s)(?:[A-Za-z]{1,2}[-/]\d{1,4}|\d{1,4}(?:[-/][A-Za-z\d]{1,4}){0,3})(?=\s+\p{Lu}|$)/u.exec(body) ?? INNER_STREET.exec(body);
    if (inner && (SENTENCE.test(body.slice(0, inner.index)) || /\b(?:at|from|to|in|of|pe|flat|parcel)\s$/i.test(body.slice(0, inner.index)))) {
      cutStart += inner.index;
      before = true;
      body = s.slice(cutStart);
      leadNumber = true;
    }
  }
  const pin = PIN.exec(body);
  let cutEnd = s.length;
  let after = false;
  if (pin) {
    cutEnd = cutStart + pin.index + pin[0].length;
  } else if (SENTENCE.test(body) || body.length > 60) {
    const evidence = lastEnd(EVIDENCE, s, cutStart);
    const unitEnd = unitMatch ? unitMatch.index + unitMatch[0].length : numbered ? cutStart + numbered[0].length : -1;
    const stop = SENTENCE.exec(body);
    cutEnd = Math.max(evidence, unitEnd);
    if (stop && cutStart + stop.index < cutEnd && unitEnd < cutStart + stop.index) {
      const upTo = s.slice(0, cutStart + stop.index);
      cutEnd = Math.max(lastEnd(EVIDENCE, upTo, cutStart), unitEnd);
    }
    // "Jaipur me" or "Malad West and the lift": keep a plain place name before the sentence starts.
    if (cutEnd < 0 && stop && SHORT_PLACE.test(body.slice(0, stop.index))) cutEnd = cutStart + body.slice(0, stop.index).trimEnd().length;
  }
  if (cutEnd >= 0 && /[\p{L}\p{M}\d]/u.test(s.slice(cutEnd))) after = true;
  const core = cutEnd < 0 ? '' : s.slice(cutStart, cutEnd);
  return {
    start, end, text: core, unit, lead: leadNumber,
    street: RE.street.test(core), area: RE.area.test(core), near: RE.near.test(core),
    village: RE.village.test(core), rural: RE.rural.test(core),
    town: RE.city.test(core) || RE.state.test(core), pin: pin !== null,
    cutStart, cutEnd, cued, before, after, breakAfter,
  };
}

/** "Anand Villa", "Opp. City Mall": a short piece that can open an address when a number or PIN code follows. */
const canLead = (p: Piece): boolean => (p.area || p.near || p.street) && !p.after && !p.before
  && /^[\p{Lu}\u0900-\u097f]/u.test(p.text) && p.text.length <= 40 && !SENTENCE.test(p.text);
const ONLY_STATE = new RegExp(`^(?:india|भारत|${STATES})\\.?$`, 'iu');
const ONLY_TOWN = new RegExp(`^(?:${CITIES}|${STATES})\\.?$`, 'iu');
const isTown = (s: string): boolean => ONLY_TOWN.test(s);
const CAPITALS = /^\p{Lu}[\p{L}.'’-]*(?:\s+\p{Lu}[\p{L}.'’-]*){0,3}$/u;
const LAST_CAPITALS = /(?:^|\s)(\p{Lu}[\p{L}.'’-]*(?:\s\p{Lu}[\p{L}.'’-]*){0,3})$/u;
const ENDS_IN_PIN = /^(.*?)[\s,-]*[1-9]\d{2}\s?\d{3}$/u;

/** A capitalised place name: no everyday word such as "Total" or "Order", and not a person's first name. */
const placeName = (s: string): boolean => CAPITALS.test(s)
  && (isTown(s) || s.split(/\s+/).every((w) => !isStop(w.toLowerCase()) || isTown(w)))
  && firstNameLevel(wordKey(s.split(/\s+/)[0]!.toLowerCase())) < 2;

/** "Xyz Leikai, Abc West 795001": only capitalised place names, closed by a PIN code. Unsure, so always below 0.75. */
function placesBeforePin(text: string, pieces: Piece[], found: Detection[]): Detection[] {
  const extra: Detection[] = [];
  const taken = new Set(found.map((d) => d.end));
  let f = 0;
  pieces.forEach((p, i) => {
    if (!p.pin) return;
    const end = p.start + p.cutEnd;
    const whole = text.slice(p.start, end);
    const words = whole.length <= 80 ? ENDS_IN_PIN.exec(whole)?.[1]?.trim() : undefined;
    if (words === undefined || taken.has(end) || (words && !placeName(words))) return;
    const names = words ? [words] : [];
    let start = p.start;
    for (let k = i - 1; k >= 0 && k >= i - 4; k--) {
      const before = pieces[k]!;
      if (before.breakAfter || before.pin) break;
      const s = text.slice(before.start, before.end);
      if (placeName(s)) { start = before.start; names.push(s); continue; }
      // "Send it to Xyz Leikai, ...": keep the capitals at the end of the sentence.
      const tail = s.length <= 120 ? LAST_CAPITALS.exec(s)?.[1] : undefined;
      if (tail && tail !== s && placeName(tail)) { start = before.end - tail.length; names.push(tail); }
      break;
    }
    while (f < found.length && found[f]!.end <= start) f++;
    if ((f < found.length && found[f]!.start < end) || names.length < 2 || names.every(isTown)) return;
    extra.push({ type: 'ADDRESS', start, end, value: text.slice(start, end), confidence: 0.65, source: SOURCE });
  });
  return extra;
}

const marked = (p: Piece): boolean => p.unit || p.street || p.area || p.near || p.village || p.rural || p.town || p.pin;

export function findAddresses(text: string): Detection[] {
  const pieces: Piece[] = [];
  // Commas, line breaks and sentence ends split the text. A PIN after a dash stays with its town.
  const SPLIT = /,(?!\d)|(?<!\d),|[;\n।|"]|\.\s(?=\p{Lu}\p{Ll}{2,}\s+\p{Ll})|(?<=\p{L}{5})(?<!distt|Distt|DISTT)\.\s|[?!]/gu;
  let from = 0;
  const push = (to: number, hard: boolean): void => {
    // Very long pieces are prose. Skipping them also keeps the work per piece small.
    if (to - from <= 300 && /[^\s]/.test(text.slice(from, to))) pieces.push(readPiece(text, from, to, hard));
    else if ((hard || to - from > 300) && pieces.length) pieces.at(-1)!.breakAfter = true;
  };
  for (const m of text.matchAll(SPLIT)) {
    const blank = m[0] === '\n' && /^[ \t]*\n/.test(text.slice(m.index + 1, m.index + 20));
    push(m.index, blank || !/[,\n]/.test(m[0]));
    from = m.index + m[0].length;
  }
  push(text.length, true);

  const out: Detection[] = [];
  let i = 0;
  while (i < pieces.length) {
    const first = pieces[i]!;
    const opens = first.cutEnd > first.cutStart && (first.unit || first.village || first.lead || canLead(first)
      || (first.before && (marked(first) || SHORT_PLACE.test(first.text))));
    if (!opens) { i++; continue; }
    let j = i;
    let lastMarked = marked(first) ? i : -1;
    while (!pieces[j]!.after && !pieces[j]!.breakAfter && !pieces[j]!.pin && j + 1 < pieces.length && j - i < 9) {
      const n = pieces[j + 1]!;
      if (n.before || n.cutEnd <= n.cutStart) break;
      if (!marked(n) && !n.lead && !SHORT_PLACE.test(n.text)) break;
      if (!marked(n) && SENTENCE.test(n.text)) break;
      j++;
      if (marked(n)) lastMarked = j;
    }
    if (pieces[j]!.pin && !pieces[j]!.after && !pieces[j]!.breakAfter && ONLY_STATE.test(pieces[j + 1]?.text ?? '')) lastMarked = ++j;
    // Plain words at the end are kept only when they close the line the address is on.
    let stop = j;
    while (stop > lastMarked && stop > i) {
      const p = pieces[stop]!;
      const sameLine = !text.slice(pieces[stop - 1]!.end, p.start).includes('\n');
      if (sameLine && SHORT_PLACE.test(p.text) && /^\s*\p{Lu}|^\s*[\u0900-\u097f]/u.test(p.text)) break;
      stop--;
    }
    const group = pieces.slice(i, stop + 1);
    const count = (pick: (p: Piece) => boolean): number => group.filter(pick).length;
    const where = count((p) => p.street || p.area || p.near) + count((p) => p.town) + count((p) => p.pin) + count((p) => p.rural);
    const numbered = group.some((p) => p.unit || p.lead);
    const isAddress = (group.some((p) => p.unit) && where >= 1 && (group.length > 1 || group.some((p) => p.street || p.area)))
      || (numbered && group.some((p) => p.street || p.area) && where >= 1)
      || (group.some((p) => p.village) && (count((p) => p.rural) >= 1 || group.some((p) => p.pin)) && group.length > 1)
      || (first.before && where >= 2 && group.length > 1 && (numbered || group.some((p) => p.pin || p.town)))
      || (group.some((p) => p.pin) && where >= 4)
      || (first.cued && numbered && where >= 1 && group.length > 1);
    if (isAddress) {
      const start = first.start + first.cutStart;
      const end = group.at(-1)!.start + group.at(-1)!.cutEnd;
      const value = text.slice(start, end).replace(/[\s,.-]+$/, '');
      const sure = numbered && (group.some((p) => p.pin) || where >= 2) || group.some((p) => p.village && group.length > 2);
      // Real addresses have words in them. Rows of figures and code do not.
      const wordy = (value.match(/[\p{L}\p{M}]{3,}/gu) ?? []).length >= 2;
      if (wordy) out.push({ type: 'ADDRESS', start, end: start + value.length, value, confidence: sure ? 0.85 : 0.7, source: SOURCE });
      i = stop + 1;
    } else i++;
  }
  return [...out, ...placesBeforePin(text, pieces, out)].sort((a, b) => a.start - b.start);
}
