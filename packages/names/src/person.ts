import type { Detection } from '@pm/core';
import { findAddresses } from './address.ts';
import { isSharedFame, isHoly, isRarelyPerson, publicFigures } from './lexicon.ts';
import { tokenize, type Token } from './text.ts';

const SOURCE = 'names:person';
const MAX_WORDS = 4;
/** Below 0.75 the website asks the user to check the item. */
const UNSURE = 0.65;

const set = (s: string): Set<string> => new Set(s.trim().split(/\s+/));

const TITLES = set('mr mrs ms miss mx dr doctor prof professor shri shree sri smt shrimati adv advocate late kumari nurse श्री श्रीमती सुश्री डॉ डा डॉक्टर स्व कुमारी प्रो');
/** Titles that are also everyday words, so what follows must look like a name. */
const SOFT_TITLES = set('miss late doctor advocate nurse kumari कुमारी डॉक्टर shri shree sri श्री');
/** After "Name", "Patient" and so on, with a colon or a dash. */
const LABELS = set(`passenger patient tenant landlord owner nominee applicant beneficiary customer consumer client complainant employee candidate
student holder person from to driver guest buyer seller father mother husband wife guardian witness signature sender receiver recipient
consultant pathologist doctor physician director partner prop proprietor by attn teacher member policyholder insured borrower lender
dulha dulhan मरीज रोगी मालिक किरायेदार वर वधू प्रेषक प्रार्थी आवेदक खाताधारक डॉक्टर ग्राहक प्राप्तकर्ता पिता पति माता पत्नी सेवार्थी`);
const NOT_A_PERSON = set(`wifi wi fi company file brand product user domain bank branch school hospital project event shop firm network host
course scheme store building society city medicine test item dukaan dukan dukandar business app function variable table column class method
game team group channel page movie film song book dog cat pet village state district street road hotel restaurant college subject
कंपनी दुकान बैंक स्कूल गांव शहर उत्पाद फिल्म किताब संस्था`);
const RELATIONS = set(`friend sister brother son daughter father mother wife husband uncle aunt aunty nephew niece cousin neighbour neighbor boss
manager landlord landlady tenant teacher colleague student maid driver plumber electrician agent nurse grandfather grandmother client
customer roommate partner lawyer nominee applicant patient owner son-in-law fiance fiancee boyfriend girlfriend baby tutor cook carpenter
dost saheli bhai behen behan bahan chacha chachi mama mami beta beti bete biwi papa pita mummy malik devar nanad bhabhi jija sala padosi
पुत्र पुत्री पिता पति पत्नी मित्र सहेली दोस्त बहन भाई मालिक बेटी बेटे बेटा बहू दामाद माता पड़ोसी चाचा मामा किरायेदार चाची दादा दादी नाना नानी`);
const MINE = set('my our his her their mere meri mera hamare hamari hamara uske uski मेरे मेरी मेरा हमारे हमारी हमारा उसके उसकी अपने अपनी');
const HONORIFICS = set('ji jee bhai bhaiya bhaiyya didi sir madam maam uncle aunty auntie chacha anna akka saab sahab जी भाई भैया दीदी सर साहब मैडम चाचा');
const GREETINGS = set('dear hi hello hey namaste namaskar प्रिय नमस्ते नमस्कार');
const CLOSINGS = set('regards sincerely faithfully truly thanks yours cheers obediently signed प्रार्थी भवदीय भवदीया धन्यवाद आपका आपकी निवेदक निवेदिका');
const AFTER_NAME = set('ne ko ka ki ke se ji ने को का की के से जी and aur और');
/** Gods, and the king and queen of every story. One of these alone is not a private person. */
const GODS = set(`raja rani राजा रानी ram rama shiv shiva hanuman krishna ganesh ganesha durga lakshmi laxmi vishnu sita radha parvati saraswati kali surya brahma
mahadev shankar jesus allah buddha राम शिव हनुमान कृष्ण कृष्णा गणेश दुर्गा लक्ष्मी विष्णु सीता राधा पार्वती सरस्वती काली सूर्य ब्रह्मा महादेव शंकर`);
/** Second names shared by millions. They repeat in a text without meaning the same person. */
const COMMON_SECOND = set('kumar singh devi kaur lal begum bai bhai ben bano kumari ram das कुमार सिंह देवी कौर लाल बेगम बाई बानो कुमारी राम दास');
/** Verbs that only people do, and family words: both show that an unknown capitalised word is a person. */
const PERSON_VERBS = set('wants needs asked asks says said told called wrote thinks likes loves lives works joined resigned agreed promised refuses refused owes borrowed feels hopes wishes replied texted messaged emailed complained apologised apologized cheated scolded shouted cried smiled agreed denied insists complains bola boli bolta kehta kehti बोला बोली बोले');
const FAMILY = set('sister brother son daughter father mother wife husband uncle aunt nephew niece cousin parents family birthday wedding grandfather grandmother');
const TOGETHER = set('are were have both will went want got live work said fight fought quarrelled married broke argued ne ko dono ने को दोनों');
const MESSAGE_VERBS = set('text message msg call whatsapp ping tell ask remind inform email mail write reply phone invite');
const TELL = set('bolo bol bolna batao bata batana kaho keh call msg message bhejo bhej bhejna dena phone mail yaad likho puchho pucho samjhao milna');
/** "Dr" and "Mr" also start the names of firms, products and characters. */
const FIRMS = /^(?:Reddy['’]?s|Lal\s+Path|Batra['’]?s|Agarwal['’]?s\s+Eye|Batra\s+(?:me|mein|clinic|hair)\b|Oetker|Fixit|Martens?|Pepper|Morepen|Ortho|Vaidya['’]?s|Scholl|Strange|Who\b|Bean\b|Beast\b|Perfect|Right\b|India\b|World\b|Universe\b|DIY\b|Brown\b|Bectors?)/i;
/** What a person does or is told. Each one right next to a word makes that word a person. */
const TOLD = set('tell tells told ask asks asked inform informed remind reminded met meet invite invited thank thanked texted messaged phoned congratulate convince convinced married dating');
const DIRECT = set('owes owe told asked called texted messaged borrowed said says replied emailed invited promised cheated scolded block blocked ignore ignored ignoring avoid avoiding');
const ME = set('me my us our mujhe mera meri mere mujhse hume hamara मुझे मेरा मेरी मेरे मुझसे हमें');
/** Words that often stand next to a name. Enough for a clear name, not for an ordinary word. */
const NEAR_BEFORE = set(`with from for by to of and or between about but than like love miss visit help if when because that as is was gave give send sent pay paid
aur ya ki ke ka ko kal aaj bhi toh par lekin agar jab kyuki ye yeh wo woh usko mera meri mere और या कि कल आज भी पर लेकिन अगर`);
const NEAR_AFTER = set(`is was has had will can does did doesnt didnt wont cant got gets came went comes goes left lost gave sent and or
ne ko ka ki ke se hai ho tha thi bhi aur nahi kal aaj ने को का की के से है था थी भी और नहीं कल आज`);
const LIFE = set(`birthday bday janamdin janmdin shaadi shadi vivah sagai engagement wedding bhai behen behan bahan beta beti bete papa mummy mother father pita pati patni biwi wife
husband dost friend number phone mobile resume cv message msg call reply rent salary result admission leave chutti interview rishta gift exam
जन्मदिन शादी विवाह सगाई भाई बहन बेटा बेटी बेटे पापा मां पिता माता पति पत्नी दोस्त नंबर फोन मोबाइल संदेश किराया वेतन दाखिला परीक्षा नौकरी रिश्ता छुट्टी तबीयत`);
const TALK = set(`bolo bol bolna batao bata batana kaho keh call msg message bhejo bhej bhejna dena de do diya diye phone mail yaad likho pucho puchho samjhao milna mila mili baat puchna paise
बोलो बोलना बताओ बताना कहो कहना भेजो भेजना भेज देना दो दिया दिए फोन मेल याद पूछो मिलना मिला मिली बात पूछना पैसे बुलाओ बुलाया समझाओ मनाओ संदेश`);
/** Said only to people. */
const SPOKEN = set(`bolo bol bolna batao bata batana kaho kehna call msg message phone mail puchho pucho mila mili milna baat paise बोलो बोलना बताओ बताना कहो कहना फोन संदेश पूछो मिलना मिली बात पैसे बुलाओ बुलाया`);
/** "khushi se" means "happily", so these need more than "se". */
const MANNER = set('khushi prem shanti bhakti shraddha dhairya himmat खुशी प्रेम शांति भक्ति श्रद्धा');
const KIN = set('maasi mausi masi chacha chachi kaka kaki mama mami bua fufa tau tai didi bhaiya bhabhi aunty aunti auntie uncle dada dadi nana nani मौसी चाचा चाची मामा मामी बुआ ताऊ ताई दीदी भैया भाभी दादा दादी नाना नानी');
const ROLES = set('guide coach trainer intern boss warden teacher tutor manager landlord landlady tenant neighbour neighbor colleague roommate flatmate friend cousin nephew niece uncle aunt brother sister driver cook maid nurse doctor lawyer agent principal supervisor mentor babysitter nanny gardener watchman');
/** The text is about history, religion, poetry, sport or film, so a famous first name means the famous person. */
const TOPIC = set(`cricket century centuries batting batsman bowling bowler bowled innings wicket wickets ipl t20 odi captain kaptaan kaptan worldcup olympics medal match score runs yodha updesh character characters romance plot ending
movie movies film films filmein filmen acting actor actress song songs gaana gaane gana gane singer album lyrics director bollywood trailer dialogue hero heroine
doha dohe doho dohon kahani kahaniyan story stories kavita kavitayein poem poems poetry poet shayari shayar ghazal ghazals bhajan pad essay nibandh bhashan biography jeevani jivani itihas history historical mughal empire emperor battle dynasty reign
ramayan ramayana mahabharat mahabharata gita purana katha mythology epic saint sant temple mandir chalisa novel author writer upanyas election minister politics bjp congress freedom independence movement
क्रिकेट शतक बल्लेबाज गेंदबाज कप्तान मैच फिल्म फिल्में गाना गाने गीत अभिनेता गायक दोहा दोहे कविताएं कवि शायरी ग़ज़ल गजल भजन निबंध भाषण जीवनी इतिहास मुगल साम्राज्य सम्राट युद्ध रामायण महाभारत पुराण कथा पौराणिक संत मंदिर चालीसा उपन्यास
लेखक चुनाव मंत्री राजनीति स्वतंत्रता आंदोलन`);
const PERSONAL = set('i my our us mujhe mera meri mere mujhse hamara hamari hamare hume मुझे मेरा मेरी मेरे मैं मैंने हमारा हमारे हमारी हमें');
/** Names that, in lower case after "I am" or "my friend is", more often say what someone is like. */
const DESCRIBES = set(`simple lucky lovely lovey deep hope faith frank holy sweet golden noble tiny shiny rusty viral vital virgin danish rock stone solo sole gray ever tame
tender sonic mini king queen princess baby angel diamond gem gems jewel star legend justice game music karma rain moon ocean candy mango sundar sunder komal anmol uttam nirmal madhur
china israel kenya paris georgia asia france iman max miles til along chance tip win winter summer spring autumn season merit cherry honey pearl gold storm`);

const NAME_HEADER = /^["'*\s]*(?:full |customer |client |guest |tenant |employee |student |patient |member |staff |contact |candidate )?(?:names?|guests?|tenants?|customers?|employees?|students?|patients?|members?|candidates?|naam|नाम)["'*\s]*$/i;

interface Found { from: number; to: number; confidence: number }

const isLatin = (t: Token): boolean => t.shape !== 'deva';
const isCased = (t: Token): boolean => t.shape === 'cap' || t.shape === 'upper' || t.shape === 'initial';
const level = (t: Token): number => Math.max(t.first, t.last);

export function findPeople(text: string): Detection[] {
  const tokens = tokenize(text);
  const found: Found[] = [];
  const taken = new Uint8Array(tokens.length);
  /** What stands between token i and the next. Long gaps count as a paragraph break, which also keeps every check short. */
  const gap = (i: number): string => {
    if (i < 0 || i >= tokens.length - 1) return '\n';
    const from = tokens[i]!.end;
    const to = tokens[i + 1]!.start;
    return to - from > 40 ? '\n\n' : text.slice(from, to);
  };
  /** Can token i and i + 1 be parts of one name? */
  const joined = (i: number): boolean => {
    const g = gap(i);
    if (g === ' ' || g === '  ' || g === '-') return true;
    const t = tokens[i]!;
    if (g === '/') return t.shape === 'upper' && tokens[i + 1]!.shape === 'upper';
    return (g === '. ' || g === '.') && (t.shape === 'initial' || t.lower === 'md' || t.lower === 'mohd');
  };
  const add = (from: number, to: number, confidence: number): void => {
    for (let i = from; i <= to; i++) if (taken[i]) return;
    taken.fill(1, from, to + 1);
    // "What does the name Aarohi mean?" asks about the word, not about a person.
    if (/^ (?:means?|meaning|(?:naam )?(?:ka|का) (?:matlab|arth|मतलब|अर्थ))(?![\p{L}\p{M}])/iu.test(text.slice(tokens[to]!.end, tokens[to]!.end + 30))) return;
    found.push({ from, to, confidence });
  };
  const followedByPlace = (i: number): boolean => i + 1 < tokens.length && joined(i) && tokens[i + 1]!.place;

  /** Skips titles such as "Mr." that sit between a cue and the name. */
  const skipTitles = (i: number): number => {
    const limit = Math.min(tokens.length - 1, i + 3);
    while (i < limit && TITLES.has(tokens[i]!.lower) && /^\.?\s{0,2}$/.test(gap(i))) i++;
    return i;
  };

  /** Last token of the name that starts at i, or -1. Follows capitals, or Devanagari, or lower case if allowed. */
  const nameFrom = (i: number, allowLower: boolean): number => {
    const head = tokens[i];
    if (!head || head.stop || head.glued) return -1;
    if (head.shape === 'lower' && !allowLower) return -1;
    let end = -1;
    for (let j = i; j < tokens.length && j < i + MAX_WORDS; j++) {
      const t = tokens[j]!;
      if (t.stop || t.glued || (j > i && t.place) || (j > i && !joined(j - 1))) break;
      if (head.shape === 'deva' ? t.shape !== 'deva' : head.shape === 'lower' ? t.shape !== 'lower' : !isCased(t)) break;
      // In running lower case or Hindi text, later words must be known names.
      if (j > i && (head.shape === 'lower' || head.shape === 'deva') && level(t) === 0 && !endsHere(j)) break;
      end = j;
    }
    if (end === i && head.shape === 'initial') return -1;
    return end;
  };
  const endsHere = (i: number): boolean => {
    const next = tokens[i + 1];
    return !next || !/^\s$/.test(gap(i)) || next.stop || next.shape === 'initial';
  };
  const known = (from: number, to: number): number => {
    let best = 0;
    for (let i = from; i <= to; i++) best = Math.max(best, level(tokens[i]!));
    return best;
  };

  /** "Xyz lost his keys": a pronoun soon after, in the same sentence, with nothing else it could refer to. */
  const hasPronoun = (i: number): boolean => {
    const t = tokens[i]!;
    const next = tokens[i + 1]!;
    if (gap(i) !== ' ' || next.shape !== 'lower' || /(?:ing|ed|ly|tion|s)$/.test(t.lower)) return false;
    if (!/^(?:is|was|has|had|will|can|lost|left|got|hurt|broke|forgot|took|gave|sold|bought|wants|needs|changed|missed|finished|failed|passed|shared|sent|wrote)$/.test(next.lower)) return false;
    for (let k = i + 2; k < tokens.length && k < i + 8; k++) {
      if (/[.?!\n।]/.test(gap(k - 1)) || isCased(tokens[k]!)) return false;
      if (/^(?:his|her|himself|herself)$/.test(tokens[k]!.lower)) return true;
    }
    return false;
  };

  const insideAddress = new Set<Token>();
  let next = 0;
  for (const a of findAddresses(text)) {
    while (next < tokens.length && tokens[next]!.end <= a.start) next++;
    while (next < tokens.length && tokens[next]!.start < a.end) insideAddress.add(tokens[next++]!);
  }
  const inAddress = (t: Token): boolean => insideAddress.has(t);

  // Public figures: remembered here, and skipped later unless a cue points at a private person.
  const publicAt = new Map<number, number>();
  tokens.forEach((t, i) => {
    for (const parts of publicFigures.get(t.key) ?? []) {
      if (parts.every((p, k) => i + k < tokens.length && tokens[i + k]!.key === p && (k === 0 || /^[\s.]{0,2}$/.test(gap(i + k - 1))))) {
        publicAt.set(i, Math.max(publicAt.get(i) ?? i, i + parts.length - 1));
      }
    }
  });

  const personal = tokens.some((t) => PERSONAL.has(t.lower));
  // A god or a clearly famous person, with no "I" or "my" anywhere, also makes the text about famous people.
  const products = /(?:^|[|\t,])\s*(?:brand|product|item|model)s?\s*[|\t,]/im.test(text);
  const topic = tokens.some((t, i) => TOPIC.has(t.lower)
    || (!personal && ((publicAt.has(i) && (publicAt.get(i)! > i || !isSharedFame(t.key))) || (GODS.has(t.lower) && !joined(i) && !joined(i - 1)))));
  for (const [i, end] of publicAt) if (end > i && (RELATIONS.has(tokens[i]!.lower) || GREETINGS.has(tokens[i]!.lower))) taken.fill(1, i, end + 1);


  /**
   * How much the words around tokens i..j treat them as a person.
   * 3: spoken to, or doing something to the writer. 2: doing what only people do. 1: only the grammar fits.
   */
  const context = (i: number, j: number): number => {
    const beside = (k: number): boolean => gap(k) === ' ';
    const prev = i > 0 && beside(i - 1) ? tokens[i - 1]!.lower : '';
    const next = tokens[j + 1] !== undefined && beside(j) ? tokens[j + 1]!.lower : '';
    const next2 = next && tokens[j + 2] !== undefined && beside(j + 1) ? tokens[j + 2]!.lower : '';
    const next3 = next2 && tokens[j + 3] !== undefined && beside(j + 2) ? tokens[j + 3]!.lower : '';
    const own = /^['’]s $/.test(gap(j)) ? tokens[j + 1]!.lower : '';
    if (TOLD.has(prev) || (DIRECT.has(next) && ME.has(next2)) || ((next === 'and' || next === '&') && (next2 === 'i' || next2 === 'me'))) return 3;
    if (next === 'ne' || next === 'ने') {
      if (ME.has(next2) || ME.has(next3)) return 3;
      return 2;
    }
    if ((next === 'ko' || next === 'को' || next === 'se' || next === 'से') && (TALK.has(next2) || TALK.has(next3))) {
      // "इस सिद्धांत को समझाओ", "vidhi ko likho": things are explained, written and given too.
      if (tokens[i]!.first === 1 && !SPOKEN.has(next2) && !SPOKEN.has(next3)) return 1;
      return (next === 'se' || next === 'से') && MANNER.has(tokens[i]!.lower) ? 1 : 2;
    }
    // "Priya England gayi", "Anita Canada ja rahi hai"
    if (next && tokens[j + 1]!.stop && isCased(tokens[j + 1]!) && /^(?:gayi|gaya|gaye|gai|ja|jaa|jayegi|jayega|shift|chali|chala|pahunch|rehti|rehta)$/.test(next2)) return 2;
    if (/^(?:ka|ki|ke|का|की|के)$/.test(next) && (LIFE.has(next2) || LIFE.has(next3))) return 2;
    if (prev === 'thanks') return 2;
    // "driver gopal", "Roommate Hrishita", "Lalita maasi"
    if (ROLES.has(prev) || KIN.has(prev) || KIN.has(next) || KIN.has(own)) return 2;
    // "riya and kabir wedding"
    if (/^(?:and|aur|और)$/.test(next) && tokens[j + 2] && tokens[j + 2]!.first > 0 && LIFE.has(next3)) return 2;
    if (/^(?:and|aur|और)$/.test(prev) && LIFE.has(next)) return 2;
    if (PERSON_VERBS.has(next) || DIRECT.has(next) || FAMILY.has(own) || LIFE.has(own)) return 2;
    // "imran snoring karta hai"
    return own || /^(?:karta|karti|karte|करता|करती|करते)$/.test(next2) || NEAR_BEFORE.has(prev) || NEAR_AFTER.has(next) ? 1 : 0;
  };
  /** A word that is also a famous person, when this text is not plainly about a private one. */
  const isFamous = (i: number, near: number): boolean => publicAt.has(i)
    && (topic || (near < 3 && !(near >= 1 && personal && isSharedFame(tokens[i]!.key))));
  /** The same question beside a clear cue such as "my son": only the topic can make a shared first name famous. */
  const figure = (i: number): boolean => publicAt.has(i) && (topic || publicAt.get(i)! > i || !isSharedFame(tokens[i]!.key));

  // 1. Cues. Each one says "a name comes next".
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    const prev = tokens[i - 1];
    const prev2 = tokens[i - 2];
    const after = gap(i);
    const next = tokens[i + 1];
    if (t.glued && !/^["']?\s*[:=]/.test(after)) continue;

    if (TITLES.has(t.lower) && next && /^\.?[ \t]{0,2}$/.test(after)) {
      const from = skipTitles(i);
      const to = nameFrom(from, true);
      const famous = (publicAt.get(i) ?? -1) > i || (to === from && publicAt.get(from) === from && topic);
      const whole = to > from && (publicAt.get(from) ?? -1) >= to;
      const firm = FIRMS.test(text.slice(tokens[from]!.start, tokens[from]!.start + 20));
      if (firm || famous || whole) taken.fill(1, i, Math.max(from, publicAt.get(i) ?? 0, whole ? to : 0) + 1);
      else if (to >= 0) {
        const lv = known(from, to);
        const soft = SOFT_TITLES.has(t.lower) || tokens[from]!.shape === 'lower';
        const god = to === from && GODS.has(tokens[from]!.lower);
        const marked = AFTER_NAME.has(tokens[to + 1]?.lower ?? '') && tokens[from]!.shape === 'deva';
        if (!god && !followedByPlace(to) && (!soft || marked || lv === 2 || (lv === 1 && to > from) || (isCased(tokens[from]!) && to > from))) add(from, to, 0.9);
      }
    }

    // "Name:", "Name of applicant:", "Father's name -", "naam X hai"
    const isNameWord = t.lower === 'name' || t.lower === 'names' || t.lower === 'naam' || t.lower === 'नाम';
    const isLabel = isNameWord || LABELS.has(t.lower);
    if (isLabel && !(prev && NOT_A_PERSON.has(prev.lower) && /^[\s_-]*(?:\s(?:ka|ke|ki|का)\s)?$/.test(gap(i - 1)))
      && !(prev && /^(?:ka|ke|ki|का|की|के)$/.test(prev.lower) && prev2 && NOT_A_PERSON.has(prev2.lower))) {
      let j = i;
      const SEPARATOR = /^\s?\d{0,2}["']?\s*(?:\([^()\n]{0,20}\))?\s*(?:[:=]|[-–—](?=\s)|(?<=\s)[-–—])\s*["']?\s*$/;
      if (isNameWord) while (j < i + 4 && j < tokens.length - 1 && !SEPARATOR.test(gap(j)) && /^\s$/.test(gap(j)) && !gap(j).includes('\n')) j++;
      if (!SEPARATOR.test(gap(j))) j = -1;
      if (j >= 0 && !gap(j).includes('\n\n')) {
        const from = skipTitles(j + 1);
        const to = nameFrom(from, isNameWord);
        if (to >= 0 && !followedByPlace(to)) {
          const lv = known(from, to);
          const head = tokens[from]!;
          // `name: 'Submit'` in code: a quoted or lower-case value must look like a person.
          const quoted = /["'`]\s*$/.test(gap(j));
          const plain = head.shape !== 'lower' && (!quoted || to > from);
          if (isNameWord ? (plain || lv === 2 || (lv === 1 && !isRarelyPerson(head.key))) : (lv === 2 || (to > from && !followedByPlace(to)) || (lv === 1))) add(from, to, 0.9);
        }
      } else if (isNameWord && /^\s$/.test(after)) {
        const from = skipTitles(next && (next.lower === 'is' || next.lower === 'hai') ? i + 2 : i + 1);
        const to = nameFrom(from, true);
        if (to >= 0) {
          const mine = prev !== undefined && (MINE.has(prev.lower) || /^(?:ka|ke|का|के)$/.test(prev.lower));
          const closes = /^(?:hai|h|hoon|hu|tha|thi|है|हैं|था|थी)$/.test(tokens[to + 1]?.lower ?? '');
          const listed = prev !== undefined && (LABELS.has(prev.lower) || RELATIONS.has(prev.lower)) && isCased(tokens[from]!) && endsHere(to);
          if (known(from, to) > 0 || listed || (mine && (isCased(tokens[from]!) || closes || (next?.lower === 'is' && endsHere(to))))) add(from, to, 0.9);
        }
      }
    }

    // "I am X", "this is X", "main X bol raha hu", "मैं X"
    const intro = (t.lower === 'am' && prev?.lower === 'i') || t.lower === 'im' || t.lower === "i'm" || t.lower === 'i’m'
      || t.lower === 'myself' || (t.lower === 'is' && prev?.lower === 'this') || t.lower === 'main' || t.lower === 'mai' || t.lower === 'मैं'
      || (t.lower === 'i' && /^,\s$/.test(after));
    if (intro && next && /^,?\s$/.test(after)) {
      const from = skipTitles(i + 1);
      const to = nameFrom(from, true);
      if (to >= 0) {
        const lv = known(from, to);
        const head = tokens[from]!;
        // One unknown word needs more: "this is X from", "Hi, this is X", "I am X."
        const opener = tokens[i - 2] !== undefined && GREETINGS.has(tokens[i - 2]!.lower);
        const says = /^(?:from|here|speaking|calling)$/.test(tokens[to + 1]?.lower ?? '') && gap(to) === ' ';
        const single = head.shape === 'cap' && !head.place && (says || ((opener || t.lower !== 'is') && endsHere(to)));
        if (lv === 2 || (lv === 1 && (to > from || isCased(head))) || (isCased(head) && to > from)) add(from, to, 0.85);
        else if (single) add(from, to, UNSURE);
        // "i am dev", "main raj hu": a known name in lower case that is also an everyday word.
        else if (lv === 1 && to === from && head.first > 0 && !DESCRIBES.has(head.lower)) {
          const follows = tokens[to + 1]?.lower ?? '';
          const hindi = t.lower === 'main' || t.lower === 'mai' || t.lower === 'मैं';
          if (hindi ? /^(?:hu|hoon|hun|bol|हूं|हूँ|हु|बोल)$/.test(follows) && gap(to) === ' '
            : endsHere(to) && (t.lower !== 'is' || opener || says || !isRarelyPerson(head.key))) add(from, to, UNSURE);
        }
      }
    }

    // "call me dev"
    if (t.lower === 'me' && /^(?:call|calls|called)$/.test(prev?.lower ?? '') && next && after === ' ') {
      const to = nameFrom(i + 1, true);
      const lv = to >= 0 ? known(i + 1, to) : 0;
      if (to >= 0 && (lv > 0 || !next.place) && (lv === 2 || (endsHere(to) && (isCased(next) || (lv === 1 && !DESCRIBES.has(next.lower)))))) add(i + 1, to, UNSURE);
    }

    // "my friend is dev"
    if (t.lower === 'is' && prev && RELATIONS.has(prev.lower) && next && after === ' ' && [i - 2, i - 3].some((k) => MINE.has(tokens[k]?.lower ?? ''))) {
      const to = nameFrom(i + 1, true);
      const lv = to >= 0 ? known(i + 1, to) : 0;
      if (lv > 0 && endsHere(to) && !figure(i + 1) && !DESCRIBES.has(next.lower)) add(i + 1, to, UNSURE);
    }

    // "dev is my friend", "dev mera dost hai"
    const isMy = /^(?:is|was)$/.test(t.lower) && /^(?:my|our)$/.test(next?.lower ?? '') && [i + 2, i + 3].some((k) => RELATIONS.has(tokens[k]?.lower ?? '') || ROLES.has(tokens[k]?.lower ?? ''));
    const meraHai = MINE.has(t.lower) && RELATIONS.has(next?.lower ?? '') && /^(?:hai|h|tha|thi|है|था|थी)$/.test(tokens[i + 2]?.lower ?? '');
    if ((isMy || meraHai) && prev && gap(i - 1) === ' ' && level(prev) > 0 && !prev.stop && !prev.glued && !prev.brand && !DESCRIBES.has(prev.lower) && !GODS.has(prev.lower)) {
      let start = i - 1;
      while (start > 0 && i - start < MAX_WORDS && joined(start - 1) && level(tokens[start - 1]!) > 0 && !tokens[start - 1]!.stop && !tokens[start - 1]!.glued) start--;
      if (!figure(start)) add(start, i - 1, UNSURE);
    }

    // S/o, D/o, W/o, C/o, son of
    const slashOf = t.lower === 'o' && prev && /^[sdwc]$/.test(prev.lower) && /^\.?\/$/.test(gap(i - 1));
    const wordOf = t.lower === 'of' && prev && /^(?:son|daughter|wife|husband|widow|mother|father)$/.test(prev.lower);
    if ((slashOf || wordOf) && next && /^[.:,]?\s*$/.test(after)) {
      const from = skipTitles(i + 1);
      const to = nameFrom(from, true);
      if (to >= 0 && (isCased(tokens[from]!) || known(from, to) > 0)) add(from, to, 0.9);
    }

    // "my friend X", "mere bete X", "पुत्र X"
    if (RELATIONS.has(t.lower) && next && /^,?\s$/.test(after)) {
      const polite = next.lower === 'ji' || next.lower === 'जी';
      const from = skipTitles(polite ? i + 2 : i + 1);
      const to = nameFrom(from, true);
      if (to >= 0 && !figure(from)) {
        const lv = known(from, to);
        const head = tokens[from]!;
        const marked = AFTER_NAME.has(tokens[to + 1]?.lower ?? '');
        const mine = prev !== undefined && (MINE.has(prev.lower) || (/^(?:late|elder|younger|best|old|new|bade|chote|badi|choti)$/.test(prev.lower) && MINE.has(prev2?.lower ?? '')));
        const follows = tokens[to + 1]?.lower ?? '';
        // "मेरी बेटी X का": a word in this spot is nearly always a name, even one we do not know.
        const unknownHindi = mine && head.shape === 'deva' && /^(?:ने|को|का)$/.test(follows) && !NOT_A_PERSON.has(head.lower);
        if (lv === 2 || ((polite && marked || unknownHindi) && !head.place) || (lv === 1 && (isCased(head) || to > from || (mine && follows !== 'se' && follows !== 'से'))) || (mine && head.shape === 'cap' && !followedByPlace(to))) add(from, to, lv === 2 ? 0.8 : UNSURE);
      }
    }

    // "Dear X", "Hi X", and a closing followed by a name on its own line
    if (GREETINGS.has(t.lower) && next && /^\s$/.test(after)) {
      const from = skipTitles(i + 1);
      const to = nameFrom(from, true);
      const hindi = to >= 0 && tokens[from]!.shape === 'deva' && known(from, to) > 0 && /^[,!।\n]/.test(text.slice(tokens[to]!.end, tokens[to]!.end + 1) || '\n');
      if (to >= 0 && (known(from, to) === 2 || hindi || (isCased(tokens[from]!) && endsHere(to)))) add(from, to, known(from, to) > 0 ? 0.85 : UNSURE);
    }
    if (CLOSINGS.has(t.lower) && /^[,.!:\s-]*[,\n:][,.!:\s-]*$/.test(after)) {
      const from = skipTitles(i + 1);
      const to = nameFrom(from, true);
      if (to >= 0) {
        const end = tokens[to]!.end;
        const closes = /^\s*(?:$|[\n,(|])/.test(text.slice(end, end + 8));
        if (known(from, to) === 2 || (closes && tokens[from]!.shape !== 'lower')) add(from, to, 0.85);
      }
    }

    // "text to rohit", "message priya"
    if (MESSAGE_VERBS.has(t.lower) && next && after === ' ') {
      const from = skipTitles(next.lower === 'to' ? i + 2 : i + 1);
      const head = tokens[from];
      if (head && head.first > 0 && !isRarelyPerson(head.key) && !GODS.has(head.lower) && /^\.? $/.test(gap(from - 1))) {
        const to = nameFrom(from, true);
        if (to >= 0 && !figure(from) && !followedByPlace(to)) add(from, to, head.first === 2 ? 0.75 : UNSURE);
      }
    }

    // "priya ko bolo"
    if (t.lower === 'ko' && prev && prev.first > 0 && !prev.stop && !prev.glued && !isRarelyPerson(prev.key) && !GODS.has(prev.lower)
      && gap(i - 1) === ' ' && next && TELL.has(next.lower)) add(i - 1, i - 1, UNSURE);

    // "Kiran and Suraj are": two first names joined, then acting like people
    if (/^(?:and|aur|और|&)$/.test(t.lower) && prev && next && after === ' ' && gap(i - 1) === ' ' && TOGETHER.has(tokens[i + 2]?.lower ?? '') && gap(i + 1) === ' ') {
      const both = [prev, next];
      const lowerLatin = both.some((w) => w.shape === 'lower');
      const acts = tokens[i + 2]!.lower;
      if (both.every((w) => w.first > 0 && !w.stop && !w.glued && !isRarelyPerson(w.key) && !GODS.has(w.lower)) && (!lowerLatin || acts === 'ne' || acts === 'dono')) {
        add(i - 1, i - 1, UNSURE);
        add(i + 1, i + 1, UNSURE);
      }
    }

    // An unknown capitalised word that the text treats as a person
    if (t.shape === 'cap' && level(t) < 2 && !t.stop && !t.place && !GODS.has(t.lower) && !publicAt.has(i) && !isHoly(prev?.lower ?? '') && next) {
      const family = /^['’]s $/.test(after) && FAMILY.has(next.lower);
      const fromCity = after === ' ' && next.lower === 'from' && tokens[i + 2] !== undefined && isCased(tokens[i + 2]!)
        && [3, 4].some((k) => PERSON_VERBS.has(tokens[i + k]?.lower ?? ''));
      if (family || fromCity || hasPronoun(i)) add(i, i, UNSURE);
    }

    // "Lalit here"
    if (t.lower === 'here' && prev && isCased(prev) && prev.first > 0 && !prev.stop && gap(i - 1) === ' ' && /[\n,.!]/.test(gap(i - 2))) add(i - 1, i - 1, 0.8);

    // "X ji", "X bhai", "X sir"
    if (HONORIFICS.has(t.lower) && prev && gap(i - 1) === ' ' && !prev.stop && !prev.glued && !prev.brand && !(GODS.has(prev.lower) && (/^(?:ji|jee|जी)$/.test(t.lower) || (prev2 !== undefined && TITLES.has(prev2.lower)))) && !prev.place && !RELATIONS.has(prev.lower) && !HONORIFICS.has(prev.lower)) {
      if (level(prev) > 0 || (prev.shape === 'cap' && /^(?:sir|madam|maam|didi|ji)$/.test(t.lower))) {
        let from = i - 1;
        if (from > 0 && joined(from - 1) && tokens[from - 1]!.first > 0 && !tokens[from - 1]!.stop && !tokens[from - 1]!.glued) from--;
        if (!figure(from) && !isHoly(tokens[from - 1]?.lower ?? '')) add(from, i - 1, level(prev) === 2 ? 0.8 : UNSURE);
      }
    }
  }

  // 2. A "Name" column in a small table.
  let from = 0;
  for (const cell of nameColumnCells(text)) {
    while (from < tokens.length && tokens[from]!.start < cell.start) from++;
    if (from >= tokens.length) break;
    let to = from;
    while (to + 1 < tokens.length && tokens[to + 1]!.end <= cell.end) to++;
    const first = skipTitles(from);
    if (tokens[to]!.end <= cell.end && to - first < MAX_WORDS + 1 && !tokens.slice(first, to + 1).some((t) => t.glued || t.place || t.stop)) add(first, to, 0.8);
  }

  // 3. Known names with no cue.
  for (let i = 0; i < tokens.length; i++) {
    if (taken[i]) continue;
    const t = tokens[i]!;
    if (t.stop || t.glued || t.place && level(t) === 0) continue;
    if (TITLES.has(t.lower) && level(t) < 2) continue;
    // "Lord Murugan", "Saint Teresa"
    if (isHoly(t.lower) && level(t) === 0 && joined(i)) { do i++; while (i + 1 < tokens.length && joined(i) && isCased(tokens[i + 1]!) && !tokens[i + 1]!.stop); continue; }
    const before = tokens[i - 1];
    const afterHoly = before !== undefined && /^\.?\s$/.test(gap(i - 1)) && isHoly(before.lower) && level(before) < 2;

    let end = i;
    while (end + 1 < tokens.length && !taken[end + 1] && joined(end)) {
      const n = tokens[end + 1]!;
      if (n.stop || n.glued || n.place) break;
      if (t.shape === 'deva' || t.shape === 'lower' ? n.shape !== t.shape || level(n) === 0 : !isCased(n)) break;
      end++;
    }
    const run = tokens.slice(i, end + 1);
    const skip = (): void => { i = end; };

    // "Johnson and Johnson", "Product name: Anand Ghee"
    if (tokens[end + 2]?.key === t.key && /^(?:and|&)$/.test(tokens[end + 1]!.lower)) { i = end + 2; continue; }
    if (/^\s?[:=-]\s?$/.test(gap(i - 1)) && LABELS.has(before?.lower ?? '') && i > 1 && NOT_A_PERSON.has(tokens[i - 2]!.lower)) { skip(); continue; }
    const publicEnd = publicAt.get(i);
    if (publicEnd !== undefined && publicEnd >= end && (publicEnd > i ? context(i, publicEnd) < 3 || topic : isFamous(i, context(i, i)))) { i = publicEnd; continue; }
    if (publicEnd === undefined && run.some((_, k) => (publicAt.get(i + k) ?? -1) > i + k && run.slice(0, k).every((w) => level(w) < 2))) { skip(); continue; }
    if (afterHoly || followedByPlace(end) || inAddress(t) || /^(?:hotel|cafe|the|st|mount|film|movie|near|wrote|novel|book|watch|read|reading)$/.test(before?.lower ?? '') && /^\.? $/.test(gap(i - 1)) && run.length === 1) { skip(); continue; }

    let from = i;
    // "Ask Ravi": an unknown word that only has a capital because it starts the sentence.
    const startsSentence = i === 0 || /[\n.!?:।]/.test(gap(i - 1));
    if (run.length > 1 && isCased(t) && level(t) === 0 && t.shape !== 'initial' && startsSentence && run[1]!.first === 2 && run.length > 2) from++;
    const words = tokens.slice(from, end + 1);
    // "Bajaj Pulsar", "Mahindra Thar", "Maruti Jimny"
    if (words[0]!.brand && words.length > 1 && words.slice(1).every((w) => level(w) === 0) && context(from, end) < 2) { skip(); continue; }
    if (words[0]!.brand && words[0]!.first < 2 && context(from, end) < 3) { skip(); continue; }
    const best = Math.max(...words.map(level));
    const firstBest = Math.max(...words.map((w) => w.first));
    const lastBest = Math.max(...words.slice(1).map((w) => w.last), 0);

    if (words.length > MAX_WORDS + 1) {
      // A heading or a list of capitals. Keep only the clear pairs inside it.
      for (let k = from; k < end; k++) {
        if (tokens[k]!.first > 0 && tokens[k + 1]!.last > 0 && level(tokens[k]!) + level(tokens[k + 1]!) >= 3) { add(k, k + 1, 0.7); k++; }
      }
    } else if (words.length > 1) {
      const lowerOk = words[0]!.first > 0 && lastBest > 0 && firstBest + lastBest >= (words[0]!.wordy ? 4 : 3);
      // The second case is an unknown or misspelt first name in front of a clear family name.
      const nextWord = gap(end) === ' ' ? tokens[end + 1]?.lower ?? '' : '';
      const devaOk = (words[0]!.first > 0 && lastBest > 0 && (best === 2 || !words.some((w) => w.guess) || context(from, end) >= 2))
        // "अब्दुल करीम": two given names, the first one clear.
        || (words.length === 2 && words[0]!.first === 2 && !words[0]!.wordy && words[1]!.first > 0 && (words[1]!.first === 2 || nextWord !== ''))
        || (words.length === 2 && level(words[0]!) === 0 && words[1]!.last === 2 && words[1]!.first === 0 && (!COMMON_SECOND.has(words[1]!.lower) || context(from, end) >= 2));
      // "Asha Xyz": the unknown word can be a family name, unless the first one is mostly used in other phrases.
      const weakPair = words.length === 2 && words[0]!.first === 1 && !isRarelyPerson(words[0]!.key) && words[1]!.shape !== 'initial';
      const initials = words.filter((w) => w.shape === 'initial').length;
      const dotted = initials >= 2 && initials < words.length && text[words[0]!.end] === '.';
      const casedOk = best === 2 || weakPair || dotted
        || (words[0]!.first > 0 && lastBest > 0 && !isRarelyPerson(words[0]!.key) && !words.every((w) => GODS.has(w.lower)));
      if (t.shape === 'lower' ? lowerOk : t.shape === 'deva' ? devaOk : casedOk) add(from, end, firstBest + lastBest >= 3 && words[0]!.first > 0 ? 0.8 : UNSURE);
      else if (t.shape === 'deva') continue; // The next word may still be a name on its own.
    } else {
      const near = context(end, end);
      const god = GODS.has(t.lower);
      const rare = isRarelyPerson(t.key);
      const cased = t.shape === 'cap' || t.shape === 'upper';
      // An unknown word after a clear Hindi or lower-case name, with "ne": "लोबसांग xyz ने"
      const pairEnd = !cased && t.first === 2 && !t.wordy && gap(end) === ' ' && gap(end + 1) === ' '
        && /^(?:ne|ने)$/.test(tokens[end + 2]?.lower ?? '') && !tokens[end + 1]!.stop && !tokens[end + 1]!.place && tokens[end + 1]!.shape === t.shape;
      // In a text about famous people, a lone first name is one of them.
      const aboutOthers = topic && !personal && near < 2 && isCased(t);
      if (aboutOthers || (t.brand && (near < 3 || t.first < 2)) || (products && near < 2) || (t.place && t.first === 0)) { skip(); continue; }
      if (pairEnd) add(end, end + 1, UNSURE);
      else if (cased) {
        const clear = t.first === 2 && !(god && near < 2) && !(t.wordy && startsSentence && near === 0);
        if (clear) add(end, end, near >= 2 ? UNSURE : 0.55);
        else if (god || rare) { if ((near === 3 || (near === 2 && /^(?:mila|mili|milna|milne|baat)$/.test(tokens[end + 2]?.lower ?? ''))) && !topic && !(startsSentence && TOLD.has(before?.lower ?? ''))) add(end, end, 0.55); }
        else if (t.first > 0 ? near >= 2 : t.last === 2 && near >= (startsSentence ? 2 : 1)) add(end, end, 0.55);
        // "Roommate Hrishita never washes dishes"
        else if (level(t) === 0 && t.shape === 'cap' && !topic && ROLES.has(before?.lower ?? '') && gap(i - 1) === ' ' && /^ (?:never|always|is|was|has|did|does|didn['’]t|doesn['’]t|keeps|wants|ne|ko|ki|ka|ke)\b/.test(text.slice(t.end, t.end + 12))) add(end, end, 0.55);
        // "Thangboi said he will pay"
        else if (level(t) === 0 && t.shape === 'cap' && !topic && /^ (?:said|says|told me) (?:that )?(?:he|she)\b/.test(text.slice(t.end, t.end + 24))) add(end, end, 0.55);
        // "Arshdeep and I", "Tell Zorvan": an unknown word in a place only a person fits.
        else if (level(t) === 0 && near === 3 && t.shape === 'cap' && !(startsSentence && gap(end) !== ' ') && !(before && isCased(before) && !/^(?:tell|told)$/.test(before.lower))) add(end, end, 0.55);
      } else if (!god) {
        if (t.first === 2 && !t.wordy) { if (near >= 1 || t.shape === 'deva') add(end, end, near >= 2 ? UNSURE : 0.55); }
        else if (t.first > 0 && !t.guess && near >= 2 && (!rare || /^(?:told|remind|informed|texted)$/.test(before?.lower ?? ''))) add(end, end, 0.55);
      }
    }
    skip();
  }

  // A name joined to a name: "Ravi Kumar and Xyz Abc", "Xyz Abc and Ravi Kumar", "मनोज और कविता"
  const isLink = (i: number): boolean => /^(?:and|aur|और|&)$/.test(tokens[i]?.lower ?? '') && gap(i - 1) === ' ' && gap(i) === ' ';
  for (const f of [...found]) {
    for (const after of [true, false]) {
      const link = after ? f.to + 1 : f.from - 1;
      if (link < 1 || !isLink(link)) continue;
      const near = after ? skipTitles(link + 1) : link - 1;
      const t = tokens[near];
      if (!t || taken[near] || t.stop || t.glued || t.place || t.brand || figure(near)) continue;
      // Two capitalised words next to a full name.
      if (isCased(t) && f.to > f.from) {
        const from = after ? near : near - 1;
        const to = after ? near + 1 : near;
        const pair = [tokens[from], tokens[to]];
        if (joined(from) && pair.every((w, k) => w !== undefined && isCased(w) && !w.stop && !w.place && !w.glued && !taken[from + k]) && !followedByPlace(to)) {
          add(from, to, UNSURE);
          continue;
        }
      }
      if (t.first > 0 && !isRarelyPerson(t.key) && !GODS.has(t.lower) && !followedByPlace(near)) add(near, near, 0.55);
    }
  }

  // "Chukhu Apa from Ziro is our new guide", "Driver Xyz Abc came late": unknown capitals with a job or a family word.
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (taken[i] || t.shape !== 'cap' || t.stop || t.place || t.brand || t.glued || publicAt.has(i) || /^(?:from|in|at|near|to)$/.test(tokens[i - 1]?.lower ?? '')) continue;
    let to = i;
    while (to + 1 < tokens.length && to - i < 2 && joined(to) && !taken[to + 1] && tokens[to + 1]!.shape === 'cap' && !tokens[to + 1]!.stop && !tokens[to + 1]!.place) to++;
    let k = to + 1;
    if (tokens[k]?.lower === 'from' && gap(to) === ' ' && tokens[k + 1] && isCased(tokens[k + 1]!)) k += 2;
    const says = /^(?:is|was|will)$/.test(tokens[k]?.lower ?? '') && gap(k - 1) === ' ';
    const ours = says && [1, 2].some((n) => /^(?:my|our)$/.test(tokens[k + n]?.lower ?? '') && [1, 2, 3].some((m) => ROLES.has(tokens[k + n + m]?.lower ?? '')));
    const role = i > 0 && to === i + 1 && ROLES.has(tokens[i - 1]!.lower) && gap(i - 1) === ' ' && context(i, to) >= 1 && NEAR_AFTER.has(tokens[to + 1]?.lower ?? '');
    if (ours || role) add(i, to, UNSURE);
    i = to;
  }

  // 4. Later mentions of the same people.
  const mentioned = new Map<string, Token & { confidence: number }>();
  for (const f of found) for (let i = f.from; i <= f.to; i++) {
    const t = tokens[i]!;
    if (t.shape !== 'initial' && !t.stop && [...t.lower].length >= 3) {
      const earlier = mentioned.get(t.key);
      if (!earlier || earlier.confidence < f.confidence) mentioned.set(t.key, { ...t, confidence: f.confidence });
    }
  }
  tokens.forEach((t, i) => {
    if (taken[i] || t.glued || t.stop || !mentioned.has(t.key) || followedByPlace(i) || inAddress(t)) return;
    const marked = AFTER_NAME.has(tokens[i + 1]?.lower ?? '') && gap(i) === ' ';
    const ordinary = t.first === 1 || t.last === 1 || COMMON_SECOND.has(t.lower);
    // A lower-case word we do not know only counts if the name itself was typed in lower case.
    if (t.shape === 'lower' && level(t) === 0 && mentioned.get(t.key)!.shape !== 'lower') return;
    if ((isCased(t) && isLatin(t)) || !ordinary || marked) add(i, i, ordinary ? UNSURE : Math.min(0.8, mentioned.get(t.key)!.confidence));
  });

  // Put neighbouring parts together, so "Ravi" + "Kumar" is one name.
  found.sort((a, b) => a.from - b.from);
  const merged: Found[] = [];
  for (const f of found) {
    const last = merged.at(-1);
    if (last && last.to + 1 === f.from && joined(last.to) && f.to - last.from < MAX_WORDS + 1) {
      last.to = f.to;
      last.confidence = Math.max(last.confidence, f.confidence);
    } else merged.push({ ...f });
  }
  return merged.map(({ from, to, confidence }) => {
    const start = tokens[from]!.start;
    const end = tokens[to]!.end;
    return { type: 'NAME', start, end, value: text.slice(start, end), confidence, source: SOURCE };
  });
}

/** Cells under a heading such as "Name" or "Tenant", in rows split by |, tabs or commas. */
function nameColumnCells(text: string): { start: number; end: number }[] {
  const cells: { start: number; end: number }[] = [];
  let header: { delimiter: string; column: number; count: number } | undefined;
  let offset = 0;
  for (const line of text.split('\n')) {
    const delimiter = ['|', '\t', ','].find((d) => line.includes(d));
    const parts = delimiter ? line.split(delimiter) : [];
    if (header && (delimiter !== header.delimiter || parts.length !== header.count)) header = undefined;
    if (header) {
      const start = offset + parts.slice(0, header.column).reduce((n, p) => n + p.length + 1, 0);
      const cell = parts[header.column]!;
      if (/\p{L}/u.test(cell) && !/[\d`_]/.test(cell)) {
        cells.push({ start: start + (cell.length - cell.trimStart().length), end: start + cell.trimEnd().length });
      }
    } else if (delimiter) {
      const things = parts.some((p) => /^\W*(?:type|brand|category|product|species|capital|genre|meaning)s?\W*$/i.test(p));
      const column = things ? -1 : parts.findIndex((p) => NAME_HEADER.test(p.trim()));
      if (column >= 0) header = { delimiter, column, count: parts.length };
    }
    offset += line.length + 1;
  }
  return cells;
}
