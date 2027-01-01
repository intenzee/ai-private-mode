import { describe, expect, it } from 'vitest';
import { nameDetectors } from './index.ts';
import { findAddresses } from './address.ts';
import { findPeople } from './person.ts';
import { HARMLESS } from '../test/harmless.ts';

const people = (text: string): string[] => findPeople(text).map((d) => d.value);
const places = (text: string): string[] => findAddresses(text).map((d) => d.value);

/** Ordinary messages with words that are also names, plus cities, brands, festivals, food, films and famous people. */
const ORDINARY = [
  'will it snow in shimla this weekend',
  'may i use this photo for free',
  'mark the correct option and explain',
  'grace period kitne din ka hota hai',
  'rose water for oily skin, yes or no',
  'asha karta hu sab theek hoga',
  'bahut asha thi is job se',
  'kiran is the hindi word for ray, right',
  'suraj ki kiran subah kamre me aati hai',
  'prem aur vishwas pe ek kavita likho',
  'khushi se jhoom utha, iska english kya hai',
  'aaj bahut khushi ho rahi hai',
  'jyoti jalane ka sahi samay kya hai',
  'ghar me roshni kam hai, kaunsa bulb lu',
  'sagar kinare ghumne ki jagah batao',
  'deep learning and machine learning difference',
  'deep cleaning ka kharcha kitna hota hai',
  'sunny weather quotes for instagram',
  'sunny side up egg kaise banaye',
  'lucky number 7 kyu mana jata hai',
  'pooja ki thali kaise sajaye',
  'puja room vastu tips',
  'aarti ka time kya hai tirupati me',
  'shanti se baat karne ke tarike',
  'shraddha aur bhakti me antar',
  'vikas ka matlab development hota hai',
  'desh ka vikas kaise hoga essay',
  'vijay diwas kab manaya jata hai',
  'dharam aur karma me kya fark hai',
  'gagan chumbi imarat ka arth',
  'pawan chakki kaise kaam karti hai',
  'anand ka anubhav kaise kare',
  'mohan jo daro kab khoja gaya tha',
  'akash me kitne tare hai',
  'badal kyu garajte hai',
  'barish me kya khana chahiye',
  'sapna dekha ki main ud raha hu',
  'naina thag lenge lyrics meaning',
  'neelam stone pehenne ke fayde',
  'moti ki mala asli hai ya nakli kaise pata kare',
  'kajal lagane ka tarika',
  'mehndi design for karva chauth',
  'chandni raat par shayari',
  'tulsi ki chai banane ki vidhi',
  'kesar doodh ke fayde',
  'malai kofta recipe for 6 people',
  'jalebi aur rabri kaise banaye',
  'paneer butter masala without onion',
  'biryani rice kitna water dalna hai',
  'Diwali, Holi and Eid wishes in one message',
  'Raksha Bandhan kab hai is saal',
  'Ganesh Chaturthi decoration ideas at home',
  'Navratri fasting rules for beginners',
  'Onam sadya items list',
  'Pongal and Makar Sankranti same day hote hai kya',
  'Christmas cake without egg',
  'Mahindra Thar or Maruti Jimny for hills',
  'Tata Nexon EV real range',
  'Bajaj Pulsar mileage kam ho gaya',
  'Hero Splendor ka service schedule',
  'Godrej fridge not cooling, what to check',
  'Titan watch battery change cost',
  'Raymond suit fabric price per metre',
  "Dr Reddy's Laboratories share price trend",
  'Dr Lal PathLabs report kitne din me aati hai',
  'Apollo Hospitals vs Fortis insurance tie up',
  'Haldiram namkeen packet calories',
  'Amul butter vs Britannia butter',
  'Jio recharge plan for 84 days',
  'Zomato refund policy',
  'Write a cold email to a recruiter at Infosys',
  'Kabir ke dohe class 10 explanation',
  'Rahim ke dohe ka arth',
  'Meera Bai ke pad ka saransh',
  'Tulsidas ne Ramcharitmanas kab likhi',
  'Premchand ki kahani Kafan ka summary',
  'Mirza Ghalib best shayari on life',
  'Who wrote Gitanjali and when',
  'Summary of Devdas by Sarat Chandra Chattopadhyay',
  'Explain the character of Karna in Mahabharata',
  'Why did Ravana kidnap Sita',
  'Arjun ka dhanush ka naam kya tha',
  'Draupadi cheer haran ka prasang',
  'Shivaji Maharaj ka rajyabhishek kab hua',
  'Rani Lakshmibai par nibandh',
  'Bhagat Singh essay in 200 words',
  'Sachin Tendulkar total centuries',
  'Virat Kohli vs Babar Azam stats',
  'Neeraj Chopra javelin record',
  'Shah Rukh Khan best movies list',
  'Lata Mangeshkar songs for antakshari',
  'Jodhaa Akbar movie ka review',
  'Gandhi Jayanti speech for school',
  'Nehru Place laptop repair shop rates',
  'Indira Gandhi International Airport terminal 3 parking',
  'Lucknow to Varanasi train timing',
  'Jaipur, Udaipur and Jodhpur in 5 days',
  'Shimla or Manali in January',
  'Victoria Memorial entry fee',
  'Charminar history in short',
  'Write a story about a brave girl and a dragon',
  'Explain photosynthesis to a 10 year old',
  'My landlord wants to raise the rent by 20 percent',
  'Dear Sir or Madam, I want to apply for leave',
  'Regards, HR Team',
  'आशा है आप ठीक होंगे',
  'सूरज की किरण पर कविता लिखो',
  'प्रेम और विश्वास में क्या अंतर है',
  'खुशी से आँसू क्यों आते हैं',
  'ज्योति जलाने का महत्व बताओ',
  'घर में रोशनी कैसे बढ़ाएँ',
  'सागर और महासागर में अंतर',
  'देश के विकास पर निबंध',
  'विजय दिवस कब मनाया जाता है',
  'पूजा की विधि बताइए',
  'दीपक जलाने की दिशा कौन सी है',
  'शांति से बात कैसे करें',
  'मेहंदी का रंग गहरा कैसे करें',
  'रामायण में लक्ष्मण की भूमिका',
  'महाभारत में कर्ण का चरित्र',
  'कबीर के दोहे अर्थ सहित',
  'मीरा के पद कक्षा 10',
  'भगत सिंह पर भाषण',
  'महात्मा गांधी के विचार',
  'दिल्ली से आगरा की दूरी',
  'जयपुर में घूमने की जगह',
  'आलू पराठा बनाने की विधि',
  'होली पर शुभकामना संदेश',
  'गाड़ी का बीमा कैसे कराएँ',
  'मौसम कल कैसा रहेगा',
];

describe('names', () => {
  it.each([
    ['My name is Omkar Bhide and I need help', ['Omkar Bhide']],
    ['mera naam tejas kelkar hai', ['tejas kelkar']],
    ['मेरा नाम गिरीश पंत है।', ['गिरीश पंत']],
    ['Name: SWATI KARNIK\nAge: 40', ['SWATI KARNIK']],
    ['Patient Name : Mr. Xyloph Quenby', ['Xyloph Quenby']],
    ['Dr. Leena Karve asked me to rest', ['Leena Karve']],
    ['श्रीमती रमा भट्ट को पत्र', ['रमा भट्ट']],
    ['Omkar S/o Vasant Bhide, D/o Sheela', ['Omkar', 'Vasant Bhide', 'Sheela']],
    ['Warm regards,\nZorawar Quill\nEngineer', ['Zorawar Quill']],
    ['Dear Mihika,\nThe file is ready.', ['Mihika']],
    ['Signed by T. K. Bhide and NEETA S KARVE', ['T. K. Bhide', 'NEETA S KARVE']],
    ['{"name": "Omkar Bhide", "city": "Pune"}', ['Omkar Bhide']],
    ['my friend Mihika is late', ['Mihika']],
    ['passenger VERMA/ANIL', ['VERMA/ANIL']],
  ])('finds %j', (text, expected) => expect(people(text)).toEqual(expected));

  it.each([
    ['Hello, this is Quillon from the gas agency', ['Quillon']],
    ['Hi, this is Zorvan. Is the flat free?', ['Zorvan']],
    ['This is Thurmila speaking', ['Thurmila']],
    ['My name is Yuvlin and I paint', ['Yuvlin']],
    ['Orvane from Nagpur wants two days off', ['Orvane']],
    ["Plan Velmira's wedding on a small budget", ['Velmira']],
    ['Draft a mail: Jorvik has not paid his fees', ['Jorvik']],
    ['Jyoti and Khushi are not talking to each other', ['Jyoti', 'Khushi']],
    ['asha aur suraj dono late aaye', ['asha', 'suraj']],
    ['ज्योति और किरण ने खाना बनाया', ['ज्योति', 'किरण']],
    ['write a text to mohit about rent', ['mohit']],
    ['message kavita that I am late', ['kavita']],
    ['jyoti ko bolo ghar aaye', ['jyoti']],
  ])('uses what surrounds an unknown or ordinary word: %j', (text, expected) => expect(people(text)).toEqual(expected));

  it.each([
    ['i am dev', ['dev']],
    ['hi i am raj and i live in pune', ['raj']],
    ['i am jyoti from delhi', ['jyoti']],
    ['myself kiran', ['kiran']],
    ['hi, this is dev', ['dev']],
    ['call me dev', ['dev']],
    ['call me Zorvan', ['Zorvan']],
    ['my friend is dev', ['dev']],
    ['dev is my friend', ['dev']],
    ['dev sharma is my best friend', ['dev sharma']],
    ['dev mera dost hai', ['dev']],
    ['main raj bol raha hu', ['raj']],
    ['मैं देव हूं', ['देव']],
  ])('believes a plain introduction, even in lower case: %j', (text, expected) => expect(people(text)).toEqual(expected));

  it.each([
    'i am a dev', 'i am lucky', 'i am deep in debt', 'i am simple', 'i am star', 'my son is lucky', 'my wife is sweet', 'my boss is frank',
    'main sundar hu', 'main khushi se aaya', 'call me later', 'call me back', 'call me Monday', 'hope is my friend', 'music is my friend',
    'google is my friend', 'this is karma', 'this is puja time', 'this is game', 'i am dev ops lead', 'my friend is coming',
  ])('does not take a description for a name: %j', (text) => expect(people(text)).toEqual([]));

  it.each([
    'prem aur nafrat me kya fark hai', 'सूरज कब निकलता है और किरण क्या होती है', 'write to support', 'convert text to speech',
    'This is Excel. How do I sort?', 'This is Urgent', 'Hope and Joy are feelings', 'raja aur rani ne raj kiya', 'राजा ने रानी को बुलाया', 'call centre job',
    'Parcel from Delhi has not arrived', 'Radha and Krishna are worshipped together', 'Describe her role', 'Einstein changed his theory',
    "Today's birthday list", 'message format kya hai', 'ask questions', 'Amazon from India is cheaper',
  ])('does not read a person into %j', (text) => expect(people(text)).toEqual([]));

  it('reads the name column of a table, known name or not', () => {
    expect(people('Name | City\nQuorra Zed | Pune\nOmkar Bhide | Surat')).toEqual(['Quorra Zed', 'Omkar Bhide']);
  });

  it('finds later mentions, but not the ordinary word', () => {
    expect(people('Write to my brother Suraj. Suraj owes me money.')).toEqual(['Suraj', 'Suraj']);
    expect(people('मेरा नाम आशा है। मुझे आशा है कि सब ठीक होगा।')).toEqual(['आशा']);
  });

  it('needs a cue or a second name for names that are also words', () => {
    expect(people('I have asha and prem in my heart, khushi too')).toEqual([]);
    expect(people('सूरज की किरण और ज्योति')).toEqual([]);
    expect(people('Jyoti Karve is here')).toEqual(['Jyoti Karve']);
  });

  it.each([
    'Tell me about Mahatma Gandhi and Sachin Tendulkar',
    'Is Tata Motors bigger than Bajaj Auto?',
    'Shops on MG Road, Gandhi Nagar and Nehru Place',
    'The story of Lord Krishna and Sudama',
    'भगवान राम की कहानी और महात्मा गांधी पर निबंध',
    "page.getByRole('button', { name: 'Submit' })",
    'File name: report final.pdf, WiFi name: HillView',
    'Write to priya.rao@example.com or omkar@okaxis',
    'Dear Sir, Hi Team, Hello World',
  ])('leaves %j alone', (text) => expect(people(text)).toEqual([]));

  it('still hides a private person who shares a famous name, when the text says so', () => {
    expect(people('Name: Rohit Sharma')).toEqual(['Rohit Sharma']);
  });
});

describe('names with few clues around them', () => {
  it.each([
    ["pls write a msg to ishaan, he owes me 400", ['ishaan']],
    ["tanvi's homework is pending, make a timetable", ['tanvi']],
    ['told vikas to come at 6, he didnt show up', ['vikas']],
    ['farhan ne mujhe block kar diya', ['farhan']],
    ['make a poster for riya and kabir wedding', ['riya', 'kabir']],
    ['Tell Wanphrang the meeting moved', ['Wanphrang']],
    ['Gurnoor and I are planning a trip to Manali', ['Gurnoor']],
    ['Thangboi said he will pay on Friday', ['Thangboi']],
    ['Kiran owes me money', ['Kiran']],
    ['kal Deepak ka birthday hai', ['Deepak']],
    ['Nerswn Basumatary resigned yesterday', ['Nerswn Basumatary']],
    ['Rinchen Angmo is allergic to nuts', ['Rinchen Angmo']],
    ['Pheroze Daruwalla needs a visa letter', ['Pheroze Daruwalla']],
    ['Write to Harkiranpreet about the rent', ['Harkiranpreet']],
    ['अनीता और दीपक की शादी का कार्ड लिखो', ['अनीता', 'दीपक']],
    ['प्रिय सुमन,\nतुम्हारा पत्र मिला', ['सुमन']],
    ['कल रोहन का जन्मदिन है', ['रोहन']],
    ['मैंने इमरान को पैसे दिए थे', ['इमरान']],
  ])('finds the names in %j', (text, expected) => expect(people(text)).toEqual(expected));

  it.each([
    ['Priya England gayi hai', ['Priya']], ['Anita Canada ja rahi hai', ['Anita']], ['प्रिया दुबई गई', ['प्रिया']],
    ['Rohit Verma asked for leave', ['Rohit Verma']], ['Neha Gandhi wants a refund', ['Neha Gandhi']], ['Kabir Mehta failed the test', ['Kabir Mehta']],
    ['Diya Mehta is in class 5', ['Diya Mehta']], ['Tapan Kar lives alone', ['Tapan Kar']], ['Mathura Prasad ki zameen', ['Mathura Prasad']],
    ['अर्जुन यादव ने पैसे लिए', ['अर्जुन यादव']], ['भूमिका शर्मा की फीस', ['भूमिका शर्मा']], ['सुनील सेठ ने मना किया', ['सुनील सेठ']],
    ['हेमन्त कुमार की दुकान', ['हेमन्त कुमार']], ['हेमंत कुमार की दुकान', ['हेमंत कुमार']],
  ])('a famous name, a place or a common word does not hide the person in %j', (text, expected) => expect(people(text)).toEqual(expected));

  it.each(['दिशा को ठीक करो', 'विधि को लिखो', 'मानव को समझो', 'कदम उठाओ', 'काले बादल', 'इस सिद्धांत को समझाओ', 'ऋतु को पहचानो'])(
    'an ordinary Hindi word with only को is not a name: %j', (text) => expect(people(text)).toEqual([]));

  it('marks lone names as unsure', () => {
    for (const text of ['Kiran owes me money', 'told vikas to come at 6', 'कल रोहन का जन्मदिन है']) {
      for (const d of findPeople(text)) expect(d.confidence).toBeLessThan(0.75);
    }
  });

  it.each(HARMLESS)('shared harmless list: leaves %j alone', (text) => expect(people(text)).toEqual([]));
  it.each(ORDINARY)('leaves %j alone', (text) => expect(people(text)).toEqual([]));
});

describe('addresses', () => {
  it.each([
    ['I live at Flat 9, Rose Villa, Hill Road, Nashik 422001 now', 'Flat 9, Rose Villa, Hill Road, Nashik 422001'],
    ['Ship to:\n14/3 Old Mill Road,\nNear City Park,\nKochi - 682001\nPhone 1', '14/3 Old Mill Road,\nNear City Park,\nKochi - 682001'],
    ['मेरा पता मकान नंबर 9, गली नंबर 2, शांति नगर, भोपाल 462001 है', 'मकान नंबर 9, गली नंबर 2, शांति नगर, भोपाल 462001'],
    ['ग्राम रामपुर, पोस्ट बेलवा, जिला गया 823001', 'ग्राम रामपुर, पोस्ट बेलवा, जिला गया 823001'],
    ['Village Belwa, Post Rampur, Dist. Gaya, Bihar 823001', 'Village Belwa, Post Rampur, Dist. Gaya, Bihar 823001'],
    ['his clinic is at 14 tilak road, dadar east, mumbai 400014', '14 tilak road, dadar east, mumbai 400014'],
    ['Send it to Torvalu Meskai, Dimapur 797112 please', 'Torvalu Meskai, Dimapur 797112'],
    ['Keshvan Pettah, Orlim, Goa 403724', 'Keshvan Pettah, Orlim, Goa 403724'],
  ])('finds %j', (text, expected) => expect(places(text)).toEqual([expected]));

  it.each([
    'I want to move to Pune', 'Is 560034 in Bengaluru?', 'MG Road or Commercial Street?', 'Gandhi Nagar in Jammu',
    'emi 14250 hai 36 months ki, total 513000', 'Section 138 of the Act, 1881', 'Flat 50% off, near you',
    'Class 10, Chapter 5, Exercise 5.2', '4,645 ops/sec (98 runs), 4,241 ops/sec', 'flat 2 rooms', 'Day 1 Jaipur, Day 2 Udaipur',
    'Jaipur, Rajasthan 302001', 'Invoice Value, Total 513000', 'Delhi 110001, Mumbai 400001', 'Sales were good, Revenue 361200',
  ])('leaves %j alone', (text) => expect(places(text)).toEqual([]));
});

describe('the detectors', () => {
  const samples = ['', ' ', '\n\n', 'Dr', 'name:', 'मेरा नाम', 'S/o', '🙂 Omkar Bhide 🙂', 'Name\u00a0: Omkar', 'x'.repeat(5000)];
  it('always return exact slices of the text', async () => {
    for (const d of nameDetectors()) for (const text of samples) {
      for (const hit of await d.detect(text)) {
        expect(text.slice(hit.start, hit.end)).toBe(hit.value);
        expect(hit.source).toBe(d.id);
      }
    }
  });

  it('take time in step with length, even on hostile text', () => {
    const run = (text: string): number => {
      let best = Infinity;
      for (let i = 0; i < 3; i++) {
        const start = performance.now();
        findPeople(text);
        findAddresses(text);
        best = Math.min(best, performance.now() - start);
      }
      return best;
    };
    for (const unit of ['Ravi ', 'a 1 ', '12, ', 'Flat 1, Sai Road, ', 'name : ', ' ', ',', '1', 'म ', 'S/o ', 'near ', '1 Road ', '"', '-', 'H.No.', 'Name | x\n', 'Dr. ', 'Ravi Kumar and ', 'ghar me ', 'Sai Road, ', 'ravi and ', 'neha ne ', 'Zorvan ', 'अनीता और ', 'करता ', 'from Ziro ', 'Kabir ', 'guide Xyz Abc is ', 'Lord ', 'and ']) {
      // 10 times the text may take about 10 times as long. 100 times would mean quadratic cost.
      // A busy computer can spoil one measurement, so a slow result is measured again. Quadratic cost fails every time.
      const inStep = (): boolean => run(unit.repeat(Math.ceil(200_000 / unit.length))) < run(unit.repeat(Math.ceil(20_000 / unit.length))) * 25 + 30;
      expect(inStep() || inStep() || inStep(), JSON.stringify(unit)).toBe(true);
    }
  }, 60_000);
});
