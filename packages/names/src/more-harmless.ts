/**
 * Words and phrases that are not a private person, added to the lists in lexicon.ts. Written by hand from general knowledge.
 * A word that is also a common real name is left out on purpose: hiding too little is worse than one extra question.
 */

/** Ordinary words, software and exams. Countries and cities are left out: "Priya England gayi" must stay a name. Single words, matched exactly as written here, in lower case. */
export const MORE_STOP_WORDS = `
recruiter recruiters colleague colleagues anybody nobody somebody folks guys ladies gentlemen editor editors reader readers subscriber subscribers valued neighbours neighbors residents students teachers staffs committee
admin admins organiser organisers organizer organizers supervisor warden librarian accountant receptionist coordinator investor investors shareholder shareholders interviewer examiner professors principals officials
citizens voters farmers workers labourers software engineering developer developers designer analyst architect scientist technician mechanic welder barber cobbler plumber plumbers electrician carpenter nurse nurses intern
interns internship trainee apprentice fresher freshers freelancer entrepreneur executive chartered sales marketing operations human resources procurement logistics warehouse vegetarian vegan diabetic pregnant allergic
single married divorced retired unemployed jobless tired bored confused stuck worried nervous anxious angry upset afraid scared lonely sick ill busy ready finished interested excited glad pleased grateful able unable
trying planning thinking looking searching learning studying preparing writing using making moving travelling traveling facing having getting feeling starting running struggling considering wondering hoping waiting
creating teaching urgent serious funny strange weird awesome amazing terrible horrible wonderful beautiful ugly cheap expensive heavy light easy difficult hard harder easier faster slower bigger smaller larger older
younger worse worst least fewer how's what's that's it's there's here's let's don't doesn't didn't can't couldn't won't wouldn't shouldn't isn't aren't wasn't weren't haven't hasn't i've i'd i'll we've we're we'll you're
you've you'll they're they've they'll who's where's explanation definition meaning meanings examples summary essay essays paragraph paragraphs sentence sentences grammar synonym synonyms antonym antonyms phrase phrases
idiom idioms proverb proverbs poem poems poetry story stories novel chapter chapters lesson lessons textbook notes homework assignment worksheet syllabus exam exams quiz quizzes questions answers puzzle riddle riddles
joke jokes caption captions slogan slogans speech debate quote quotes dialogue script template templates outline bullet bullets tables column columns row rows cells formula formulas chart charts graph slide slides
presentation spreadsheet heading headings header footer comparison difference differences advantages disadvantages pros cons tips tricks ideas steps guidelines instructions checklist schedule timetable routine agenda
budget itinerary recipe recipes ingredients rice wheat flour sugar salt oil ghee butter bread milk tea coffee juice soup salad sauce chutney pickle curry tofu egg eggs chicken mutton fish prawn vegetables vegetable fruit
fruits potato potatoes tomato tomatoes onion onions garlic turmeric cumin cinnamon cardamom biryani pulao khichdi dosa idli vada sambar upma poha paratha roti naan rajma chole samosa pakora halwa kheer laddu barfi jalebi
rasgulla thali tiffin lunch dinner breakfast snack snacks dessert calories protein vitamins fire wind sunlight rainbow thunder lightning flood drought earthquake volcano glacier forests mountains rivers oceans planet
planets moons stars galaxy universe mercury venus mars jupiter saturn uranus neptune pluto atom atoms molecule molecules photosynthesis gravity electricity magnetism acid acids algebra geometry trigonometry calculus
physics chemistry biology maths mathematics economics accountancy geography civics sociology psychology philosophy diabetes thyroid cholesterol fever cough cold headache migraine dengue malaria typhoid tuberculosis
jaundice asthma arthritis anaemia anemia paracetamol ibuprofen metformin aspirin antibiotic antibiotics vaccine vaccination insulin tablet tablets capsule dosage yoga meditation workout gym diet weight muscle chest
shoulders biceps triceps abs squats pushups cardio chrome firefox edge android ios macos windows linux ubuntu debian fedora python java javascript typescript kotlin golang php html css react angular django laravel nodejs
docker kubernetes jenkins gradle terraform ansible mongodb mysql postgres postgresql redis kafka excel powerpoint photoshop illustrator premiere blender autocad solidworks tally wordpress shopify woocommerce magento
joomla chatgpt copilot perplexity midjourney grok deepseek llama mistral whisper bard bluetooth hotspot router modem wifi ethernet keyboard laptop desktop monitor printer scanner webcam charger battery headphones earbuds
speaker smartwatch websites browser browsers passwords username server servers database databases query queries function functions variable variables array arrays strings loop loops object objects syntax errors exception
bug bugs debug compile deploy logout signup backup restore install uninstall reinstall restart refresh screenshot screenshots folder folders files bitcoin ethereum crypto cryptocurrency blockchain nifty sensex mutual
funds equity dividend upsc ssc cgl chsl neet jee clat nda cds ctet tet ielts toefl gre gmat cbse icse nios aiims iit iits nit nits iim iims ncert nss ncc mbbs bsc msc bcom mcom phd diploma iti polytechnic graduation
semester january's muharram janmashtami mahashivratri shivratri bhaidooj dhanteras lohri bihu ugadi baisakhi vaisakhi makar sankranti chhath karwa chauth gurupurab thanksgiving halloween easter american americans british
european australian canadian german french italian spanish russian chinese japanese korean bangladeshi pakistani lanka lankan thai arabia african solapur kolhapur nanded jalgaon amravati jamnagar gandhinagar bikaner
haldwani prayagraj jhansi saharanpur rohtak panipat karnal sonipat patiala muzaffarpur bokaro durgapur asansol cuttack rourkela bhilai thrissur kollam kottayam tirunelveli vellore erode mangaluru belgaum guntur nellore
warangal shillong imphal tika samjhana samjhna samjho samjhao samjhaiye batana bataiye bataye batayein dikhao dikhana dikhta dikhti padhna padhai padho padhta padhti sikhna sikhao seekhna seekho khana khane khaya khati
peena peete pina sone uthna uthta uthti baithna baitha chalna chalta chalti chale chalaye chalana daudna rukna ruko aata aati jaate jaati jate jati milti milna lagana lagao lagaye laga lagi lage lagega banti banta bante
banaye banane banai banegi banega badalna badla hataye hatana hatao nikale nikala nikalna nikalte nikalti kholna khola kholte kharidna kharida khareedna bechna becha bhejne bhejta pahunchna pahuche sochna sochta socha
dekhna dekho dekha dekhi dekhte sunna sunao suna likhte likhu likhi likhe likhni bataoge karenge karega karegi karungi karunga karoge kijiye dijiye lijiye rahega rahegi rahenge honge hogi sakti chahta chahti chahte padega
padta padti padegi pada rehna gira gir tuta toota tut phat jal jala jalana jalane jalta isliye taki warna parantu kintu varna shayad zaroor bilkul wajah tareeka tareeke jagah jagha samaan saman cheez cheezein cheeze
baatcheet sawal sawaal jawab jawaab sach jhooth jhuth fark farak upaye fayda faida nuksaan kharcha kharche kiraya kimat keemat daam sasta saste sasti mehnga mehenga mehngi acche ache achhe bura bure buri lambi chhote
chhoti chote choti bade sabse thodi thode itna itne itni utna jitna aasan aasaan mushkil dheere garam thanda thandi thand garmi sardi barish baarish dhoop hawa paani pani aag raato dopahar mahina mahine hafta hafte ghanta
ghante minat tarikh tareekh somwar mangalwar budhwar guruwar shukrawar shaniwar raviwar itwar sarkari yojna pension kisano naukri nokri dukandar padosi makaan zameen kheti fasal gaadi gadi khidki darwaza kapde joote
chappal kurta kurte saree sadi chai doodh cheeni namak atta chawal sabzi sabji pyaz pyaaz aloo tamatar mirch adrak lehsun haldi dhaniya nimbu kela aam seb angur bukhar khansi jukam zukam dard dawai ilaj ilaaj gaana gaane
gana gane kahani kahaniya kavitayein nibandh shayari lekhak neta abhineta khiladi vrat mandir masjid paudha paudhe phul ped patte patta jungle pahad nadiya samudra aasman asman namaste namaskar dhanyavad dhanyawad
shukriya maaf maafi kripya krupaya bataiyega ashwagandha
`;

/** A name followed by one of these is a place, a firm, a festival or a thing named after someone. Verbs and everyday nouns are left out. */
export const MORE_PLACES_AND_FIRMS = `
cantt cantonment sarovar udyan dham dhaam ashram expressway highway taluka taluk samadhi sthal valley waterfall glacier peth wadi palli pally guda pettah pettai pakkam kuppam khand sadan sadanam mandapam enclaves
extension gram gramin vidyapeeth vidyapith gurukul pathshala polyclinic gaushala emporium foods spices silks sarees stationers jewellery jewelers tractors tyres cements cables biscuits agro infotech infra infrastructure
technologies technology solutions chemicals fertilizers fertilisers roadlines carriers hatcheries publications publishers prakashan opticians photostat sanitary plywood marbles tiles furnishers garments hosiery knitwear
apparels footwear electricals pharmaceuticals lifesciences healthcare biotech laboratory diagnostic pathology multispeciality superspeciality finserv fincorp finvest securities capital holdings ventures llp conglomerate
consortium federation sangh samiti sabha parishad morcha memorial smarak stupa minar maqbara tomb gurdwara basilica cathedral monastery biopic filmfare saga trilogy novels syndrome paradox equation coefficient hypothesis
algorithm cipher postulate constant conjecture navami ashtami ekadashi dashami panchami tritiya dwitiya chaturdashi trayodashi amavasya pournami chauth sankranti jatra rathyatra ashtakam kavach upanishad sahasranama
sahasranamam suprabhatam bhagavatam
`;

/** Widely known people, characters, saints, and firms and places made of personal names. Phrases separated by |. */
export const MORE_FIGURES = `
ralph lauren|john deere|elizabeth arden|laura mercier|paul mitchell|toni and guy|jawed habib|shahnaz husain|ritu kumar|sabyasachi mukherjee|manish malhotra|tarun tahiliani|anita dongre|preethi zodiac|usha fan|usha janome
usha martin|kiran gems|balaji wafers|balaji telefilms|gopal namkeen|dabur lal dant|santa cruz|santa maria|san jose|san antonio|fort william|prince edward|lokmanya tilak|miranda house|ramjas|mohandas karamchand gandhi
feroze gandhi|varun gandhi|vijaya lakshmi pandit|motilal nehru|annie besant|robert clive|william bentinck|michael odwyer|siraj ud daulah|mir jafar|mir qasim|hyder ali|nana phadnavis|sayajirao gaekwad|gopabandhu das
surendranath banerjee|badruddin tyabji|pherozeshah mehta|madan mohan malaviya|madan lal dhingra|bagha jatin|kalpana datta|bhikaji cama|madam cama|shyamji krishna varma|lala hardayal|vasudev balwant phadke|c f andrews
dayanand saraswati|swami dayanand|swami dayanand saraswati|pandita ramabai|tarabai shinde|e v ramasamy|henry derozio|david hare|william carey|debendranath tagore|keshab chandra sen|satyajit tagore|abanindranath tagore
nandalal bose|raja ravi varma|amrita sher gil|m f husain|mf husain|s h raza|tyeb mehta|f n souza|b v doshi|charles correa|fakhruddin ali ahmed|neelam sanjiva reddy|r venkataraman|shankar dayal sharma|k r narayanan
hamid ansari|krishna menon|gulzarilal nanda|chaudhary charan singh|ik gujral|inder kumar gujral|chandra shekhar|madhavrao scindia|rajesh pilot|pranab mukherjee|ajit doval|bipin rawat|sam manekshaw|vikram batra
somnath sharma|arun khetarpal|manoj kumar pandey|yogendra singh yadav|sandeep unnikrishnan|hemant karkare|tukaram omble|vijay salaskar|ashok kamte|anna hazare|medha patkar|baba amte|sundarlal bahuguna|chandi prasad bhatt
jadav payeng|rajendra singh waterman|aruna roy|irom sharmila|phoolan devi|dawood ibrahim|chhota rajan|ajmal kasab|afzal guru|nathuram godse|harshad mehta scam|abdul karim telgi|ms subbalakshmi|kumar gandharva
kishori amonkar|gangubai hangal|pandit jasraj|mallikarjun mansur|begum akhtar|alla rakha|nikhil banerjee|ali akbar khan|l subramaniam|kadri gopalnath|u srinivas|semmangudi srinivasa iyer|muthuswami dikshitar
rukmini devi arundale|kelucharan mohapatra|sonal mansingh|mallika sarabhai|yamini krishnamurthy|uday shankar|anoushka shankar|noor jehan|shamshad begum|mahendra kapoor|suman kalyanpur|usha uthup|abida parveen
nusrat fateh ali khan|rahat fateh ali khan|mehdi hassan|farida khanum|atif aslam|pankaj udhas|anup jalota|talat aziz|benny dayal|darshan raval|amrinder gill|satinder sartaaj|prateek kuhad|sachin jigar|salim sulaiman
jatin lalit|laxmikant pyarelal|shankar jaikishan|nadeem shravan|anand milind|o p nayyar|madan mohan|salil chowdhury|hridaynath mangeshkar|usha mangeshkar|anand bakshi|prasoon joshi|amitabh bhattacharya|irshad kamil
manoj muntashir|bimal roy|hrishikesh mukherjee|basu chatterjee|shyam benegal|govind nihalani|mahesh bhatt|mukesh bhatt|yash chopra|aditya chopra|b r chopra|ramanand sagar|ramesh sippy|manmohan desai|prakash mehra
subhash ghai|ashutosh gowariker|imtiaz ali|vishal bhardwaj|tigmanshu dhulia|dibakar banerjee|ali abbas zafar|ayan mukerji|luv ranjan|anees bazmee|david dhawan|sajid nadiadwala|ekta kapoor|ronnie screwvala|lokesh kanagaraj
pa ranjith|trivikram srinivas|adoor gopalakrishnan|lijo jose pellissery|jeethu joseph|payal kapadia|dadasaheb phalke|motilal actor|jeevan actor|bindu actress|asrani|gulshan grover|ajit villain|utpal dutt|farooq shaikh
deepti naval|moushumi chatterjee|asha parekh|saira banu|mumtaz actress|jaya prada|padmini kolhapure|poonam dhillon|tina munim|neetu kapoor|dimple kapadia|twinkle khanna|bobby deol|esha deol|abhay deol|suniel shetty
sunil shetty|akshaye khanna|emraan hashmi|john abraham|randeep hooda|kunal kemmu|vivek oberoi|r madhavan|jimmy shergill|kay kay menon|saurabh shukla|jaideep ahlawat|pratik gandhi|sushant singh rajput|rhea chakraborty
siddhant chaturvedi|ishaan khatter|aditya roy kapur|ananya panday|tara sutaria|radhika apte|swara bhasker|huma qureshi|yami gautam|tripti dimri|mrunal thakur|jacqueline fernandez|pooja hegde|kajal aggarwal|anushka shetty
keerthy suresh|shruti haasan|simran actress|khushbu sundar|vikram actor|nandamuri balakrishna|naga chaitanya|rana daggubati|dr rajkumar|kiccha sudeep|darshan thoogudeepa|tovino thomas|suresh gopi|parvathy thiruvothu
manju warrier|rupali ganguly|dilip joshi|disha vakani|sakshi tanwar|smriti malhotra irani|amit sadh|rashami desai|sidharth shukla|shehnaaz gill|munawar faruqui|elvish yadav|samay raina|tanmay bhat|biswa kalyan rath
kenny sebastian|abhishek upmanyu|anubhav singh bassi|vir das|johnny walker actor|raju shrivastav|vinoo mankad|lala amarnath|vijay hazare|polly umrigar|ajit wadekar|mohinder amarnath|dilip vengsarkar|gundappa viswanath
sanjay manjrekar|navjot sidhu|ajay jadeja|venkatesh prasad|nayan mongia|ajit agarkar|murali kartik|praveen kumar cricketer|dinesh karthik|murali vijay|cheteshwar pujara|ajinkya rahane|ishant sharma|ruturaj gaikwad
prithvi shaw|dhruv jurel|nitish kumar reddy|harshit rana|varun chakravarthy|ravi bishnoi|vaibhav suryavanshi|anjum chopra|richa ghosh|harleen deol|pratika rawal|rahul tewatia|clive lloyd|adam gilchrist|matthew hayden
ian botham|andrew flintoff|james anderson|richard hadlee|javed miandad|mohammad rizwan|sanath jayasuriya|mushfiqur rahim|rashid khan cricketer|mohammad nabi|harsha bhogle|ravi shastri commentary|ajit pal singh
harmanpreet singh|manpreet singh hockey|savita punia|kd jadhav|k d jadhav|anju bobby george|gurbachan singh randhawa|jyothi yarraji|parul chaudhary|avinash sable|kishore jena|murali sreeshankar|tejaswin shankar|atanu das
jyoti surekha vennam|sheetal devi|devendra jhajharia|pramod bhagat|harvinder singh archer|anjali bhagwat|jaspal rana|heena sidhu|jitu rai|ronjan sodhi|vijay kumar shooter|amit panghal|sarita devi boxer|satwik chirag
ashwini ponnappa|aparna popat|arjun erigaisi|vidit gujrathi|pentala harikrishna|harika dronavalli|vaishali rameshbabu|sharath kamal|manika batra|sreeja akula|ramesh krishnan|p k banerjee|chuni goswami
gurpreet singh sandhu|narain karthikeyan|karun chandhok|aditi ashok|pankaj advani|pardeep narwal|pawan sehrawat|anup kumar kabaddi|stephen king|john grisham|sidney sheldon|oscar wilde|george r r martin|c s lewis|cs lewis
toni morrison|sylvia plath|john milton|john donne|william blake|percy shelley|robert browning|omar khayyam|khalil gibran|stephen covey|james clear|simon sinek|adam grant|ankur warikoo|ravi subramanian|ashwin sanghi
anuja chauhan|shobhaa de|jerry pinto|perumal murugan|banu mushtaq|vinod kumar shukla|uday prakash|kashinath singh|shrilal shukla|harishankar parsai|sharad joshi|mohan rakesh|mannu bhandari|dharamvir bharati
saadat hasan manto|krishan chander|rajinder singh bedi|qurratulain hyder|habib jalib|gopi chand narang|wasim barelvi|kedarnath singh|sarveshwar dayal saxena|raghuvir sahay|gajanan madhav muktibodh|shamsher bahadur singh
balkrishna sharma naveen|ayodhya singh upadhyay|mahavir prasad dwivedi|ramchandra shukla|hazari prasad dwivedi|acharya ramchandra shukla|devaki nandan khatri|devkinandan khatri|namdev dhasal|daya pawar|vinda karandikar
v s khandekar|ranjit desai|shivaji sawant|vishwas patil|bhalchandra nemade|narsinh mehta bhajan|umashankar joshi|gurzada apparao|viswanatha satyanarayana|c narayana reddy|sujatha writer|ilango adigal|kumaran asan
vallathol narayana menon|o v vijayan|da ra bendre|d r bendre|shivaram karanth|masti venkatesha iyengar|michael madhusudan dutt|bibhutibhushan bandyopadhyay|tarasankar bandyopadhyay|manik bandopadhyay|sunil gangopadhyay
sharadindu bandyopadhyay|fakir mohan senapati|gopinath mohanty|pratibha ray|indira goswami|mamoni raisom goswami|balwant gargi|ajeet cour|ferdinand magellan|james cook|mark antony|alexander the great|john locke
thomas hobbes|immanuel kant|adam smith|joseph stalin|john kennedy|richard nixon|ronald reagan|jimmy carter|george bush|george w bush|bill clinton|hillary clinton|george washington|thomas jefferson|benjamin franklin
alexander hamilton|martin luther|martin luther king jr|desmond tutu|antonio guterres|benjamin netanyahu|hosni mubarak|bashar al assad|idi amin|robert mugabe|theresa may|david cameron|queen elizabeth ii|prince william
zulfikar ali bhutto|shehbaz sharif|asim munir|hamid karzai|ashraf ghani|khaleda zia|ziaur rahman|k p sharma oli|kp sharma oli|mohamed muizzu|pope francis|john paul ii|richard feynman|paul dirac|robert oppenheimer
michael faraday|james clerk maxwell|john dalton|alexander fleming|edward jenner|robert koch|james watson|francis crick|neil degrasse tyson|edwin hubble|katherine johnson|dennis ritchie|james gosling|andrew ng|paul allen
richard branson|henry ford|john rockefeller|andrew carnegie|james watt|george boole|john mccarthy|michael collins astronaut|rakesh jhunjhunwala|radhakishan damani|vijay kedia|ramesh damani|parag parikh|benjamin graham
peter lynch|george soros|ghanshyamdas birla|aditya birla|jamnalal bajaj|rahul bajaj|karsanbhai patel|brijmohan lall munjal|venu srinivasan|r c bhargava|kiran mazumdar|roshni nadar|savitri jindal|kumar birla
gopichand hinduja|lakshmi niwas mittal|sunil bharti mittal|subhash chandra zee|kalanithi maran|naresh goyal|captain gopinath|rakesh gangwal|ajay banga|indra nooyi|shantanu narayen|arvind krishna|leena nair|nikesh arora
parag agrawal|mira murati|vinod khosla|sabeer bhatia|sam pitroda|gita gopinath|arvind subramanian|arvind panagariya|jagdish bhagwati|venkatraman ramakrishnan|venki ramakrishnan|manjul bhargava|harish chandra mathematician
prasanta chandra mahalanobis|homi jehangir bhabha|g madhavan nair|k radhakrishnan isro|ritu karidhal|tessy thomas|v narayanan isro|birbal sahni|shanti swarup bhatnagar|dr kaprekar|bonnie and clyde|salvador dali
edvard munch|johann sebastian bach|richard wagner|elvis presley|john lennon|paul mccartney|george harrison|david bowie|katy perry|olivia rodrigo|shawn mendes|chris martin|alfred hitchcock|steven spielberg|martin scorsese
james cameron|stanley kubrick|akira kurosawa|bong joon ho|david fincher|robert downey jr|robert downey|robert de niro|jack nicholson|johnny depp|george clooney|arnold schwarzenegger|paul walker|dwayne johnson|daniel craig
daniel radcliffe|jennifer lawrence|jennifer lopez|jennifer aniston|sandra bullock|nicole kidman|andrew tate|sanjeev kapoor|ranveer brar|vikas khanna|kunal kapur|tarla dalal|nisha madhulika|jimmy fallon|trevor noah
john oliver|simon cowell|pete sampras|steffi graf|maria sharapova|carlos alcaraz|michael schumacher|sebastian vettel|michael jordan|lebron james|stephen curry|michael phelps|nadia comaneci|carl lewis|mo farah
arshad nadeem|mohammed ali boxer|bobby fischer|david beckham|thierry henry|kevin de bruyne|mohamed salah|karim benzema|robert lewandowski|paul pogba|george best|jose mourinho|alex ferguson|wanda maximoff|peter quill
john wick|john snow|arya stark|michael scott|sheldon cooper|thomas shelby|john rambo|michael corleone|norman bates|peter pan|george pig|thomas the tank engine|johny johny|elsa and anna|queen elsa|david copperfield
ebenezer scrooge|elizabeth bennet|mr darcy|mr rochester|dr jekyll|mr hyde|dr watson|john watson|professor moriarty|nancy drew|hamlet|antonio and bassanio|percy jackson|neville longbottom|bella swan|edward cullen
jacob black|robert langdon|adam and eve|king david|david and goliath|mother mary|francis xavier|teresa of avila|sister alphonsa|hazrat fatima|imam hussain|imam hasan|imam ali|hazrat umar|bibi fatima|hazrat bilal
baba farid|baba bulleh shah|baba budan|lakshmi narasimha|vithoba|vitthal rukmini|santoshi mata|gayatri mata|meenakshi amman|kamakhya|kamakhya devi|naina devi|sharda mata|maihar sharda|balaji mehandipur|mehandipur balaji
salasar balaji|ramdev pir|baba ramdevji|swami samarth|samarth ramdas|swami ramdas|narsi mehta|chaitanya mahaprabhu|lahiri mahasaya|paramahansa yogananda|acharya rajneesh|j krishnamurti|jiddu krishnamurti
maharishi mahesh yogi|acharya prashant|baba deep singh|bhai gurdas|sahibzada ajit singh|narad muni|amrapali|siddhartha gautama|prince siddhartha|nala and nila|nand baba|balram krishna|amba ambika|savitri yamraj|dhruv tara
bhakt dhruv|shakuntala dushyanta|urvashi pururavas|gangu teli|raja bhoj gangu teli|raja vikram|raja dashrath|prahlad holika|gabbar singh|gabbar|thakur baldev singh|baburao ganpatrao apte|phunsukh wangdu|chatur ramalingam
naina talwar|mohan bhargav|vijay dinanath chauhan|anarkali|salim anarkali|prince salim|bhuvan lagaan|kabir khan chak de|rang de basanti|raju ban gaya gentleman|shahida munni|neerja bhanot|vidya bagchi|ranvijay|pathaan
phool kumari|chhaava|dhurandhar|amarendra baahubali|mahendra baahubali|devasena|vijay salgaonkar|bajirao singham|sooryavanshi|chulbul pandey|kabir singh preeti|tulsi virani|mihir virani|gopi bahu|kokila modi|daya jethalal
bhide master|champak chacha|aatmaram bhide|babita jethalal|vibhuti narayan|anandi balika|akshara and naitik|guddu pandit|munna tripathi|ganesh gaitonde|hathiram chaudhary|vaibhav pandey kota|hamid idgah|ghisu and madhav
nirmala premchand|swaminathan malgudi|ratan postmaster|apu and durga|gora tagore|chutki bheem|tinkle suppandi|shikari shambhu|pinki billoo|billoo|mona lisa|sharad purnima
`;

/** The same lists in Devanagari. */
export const MORE_DEVA_STOP_WORDS = `
किसका किसकी किसके किसने किसे किनका किन्हें कैसे कैसा कैसी कितना कितने कितनी कौनसा कौनसी कहीं यहीं वहीं वहां जहां इसीलिए इसलिए क्योंकि ताकि लेकिन परंतु किंतु बल्कि वरना शायद जरूर बिल्कुल हमेशा कभी अक्सर तुरंत जल्दी धीरे
आगे पीछे अंदर बाहर बीच सामने आसपास बिना सहित समेत बारे अनुसार खिलाफ करता करती करते करूं करूंगा करूंगी करेंगे करेगा करेगी करके करवाना करवाएं कीजिए दीजिए लीजिए बताना समझाओ समझाइए समझाएं समझाना समझना सुनाओ सुनाइए सुनाना
सिखाओ सिखाते बनाओ बनाएं बनाना बनाने बनाऊं बनता बनती बनते होते होती होंगे होगी होने रहता रहती रहते रहना जाना जाने जाएं जाए आता आती आते आना आने आएगा आएं मिलता मिलती मिलते मिलेगा मिलेगी मिलना मिले लगता लगती लगते लगेगा लगाना
लगाएं लगाने लगा लगी चढ़ाते चढ़ाना निकलता निकलती निकालते निकाला निकालना खरीदा खरीदना खरीदने बेचना पढ़ना पढ़ाई पढ़ो पढ़ें पढ़ते लिखने लिखी लिखे लिखित बोलना बोलते बोला बोली पूछा पूछना पूछें मांगा मांगना भेजना भेजा भेजें भेजो
खाना खाने खाएं खाऊं खाया पीना पीने सोने उठना चलना चलता चलती चलाना देखना देखा देखें देखो सुनना सुना सोचना सोचा रखते खोलना खोलूं जोड़ना हटाना बदले बढ़ाना घटाना टूट टूटा अर्थ मतलब परिभाषा उदाहरण अंतर फर्क फायदा फायदे नुकसान
लाभ हानि कारण उपाय तरीका तरीके नियम नियमों सूची प्रश्न उत्तर सवाल जवाब वाक्य वाक्यों शब्द शब्दों पंक्ति पंक्तियां अनुच्छेद निबंध कहानी कहानियां किस्सा कविताएं दोहा दोहे दोहों शेर शायरी ग़ज़ल भाषण सारांश भावार्थ अनुवाद
व्याकरण पाठ अध्याय पुस्तक किताब लेखक कवि नाटक संवाद चुटकुला पहेली प्रतीकात्मक सूचना विचार विचारों विषयों तैयारी परीक्षा भर्ती नौकरी वेतन छुट्टी इंटरव्यू कोचिंग फीस छात्र छात्रा विद्यार्थी शिक्षक गणित विज्ञान इतिहास भूगोल
सरकारी मंत्री प्रधानमंत्री मुख्यमंत्री राष्ट्रपति सरपंच पंचायत चुनाव कानून कानूनी अदालत वकील मुकदमा एफआईआर सब्सिडी बीमा लोन कर्ज ब्याज किस्त बचत किसान खेती फसल बीज खाद ट्रैक्टर जमीन बारिश गर्मी सर्दी धूप हवा पानी आग
मिट्टी पेड़ पेड़ों पौधा पौधे फूल पत्ता पत्ते पत्तों जंगल पहाड़ समुद्र महासागर ग्रह तारे चंद्रमा धरती आसमान बल गति रसायन भौतिकी जीवविज्ञान दर्द बुखार खांसी जुकाम सिरदर्द मधुमेह इलाज दवा दवाई गोली मलेरिया डेंगू टीका वजन
व्यायाम योगासन प्रोटीन विटामिन चावल गेहूं आटा दाल रोटी सब्जी आलू प्याज टमाटर मिर्च अदरक लहसुन हल्दी नमक चीनी गुड़ घी तेल दूध दही पनीर चाय कॉफी लड्डू खीर हलवा मोदक बिरयानी राजमा सुबह शाम दोपहर रात दिनभर महीना महीने साल
वर्ष सप्ताह हफ्ता घंटा घंटे मिनट सोमवार मंगलवार बुधवार गुरुवार शुक्रवार शनिवार रविवार जनवरी फरवरी मार्च अप्रैल जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर चैत्र वैशाख ज्येष्ठ आषाढ़ भाद्रपद आश्विन मार्गशीर्ष पौष माघ
फाल्गुन तीन चार पांच छह सात आठ नौ दस बीस तीस पचास सौ हजार लाख करोड़ पहला पहली दूसरे तीसरा आधा दोगुना छोटा छोटी छोटे बड़ा बड़ी बड़े लंबा लंबी ऊंचा अच्छी अच्छे बुरा बुरी आसान मुश्किल कठिन सस्ता सस्ती महंगा महंगी ठंडा ठंडी
गर्म गरम साफ गंदा मजेदार होली दिवाली दीपावली दशहरा नवरात्रि रक्षाबंधन जन्माष्टमी शिवरात्रि छठ लोहड़ी पोंगल बैसाखी ईद क्रिसमस मुहर्रम त्योहार व्रत मुहूर्त ग्रहण गूगल व्हाट्सएप फेसबुक यूट्यूब इंस्टाग्राम टेलीग्राम एक्सेल
वर्ड कंप्यूटर लैपटॉप इंटरनेट वेबसाइट ऐप पासवर्ड लिंक वीडियो फोटो फाइल स्क्रीन चैटजीपीटी यूपीएससी एसएससी नीट जेईई सीटेट रेलवे सीबीएसई एनसीईआरटी आईटीआई बीएड दिल्ली मुंबई कोलकाता चेन्नई बेंगलुरु हैदराबाद अहमदाबाद पुणे जयपुर
लखनऊ कानपुर वाराणसी बनारस प्रयागराज अयोध्या आगरा गोरखपुर मेरठ पटना रांची भोपाल इंदौर ग्वालियर जबलपुर उज्जैन रायपुर नागपुर सूरत राजकोट जोधपुर उदयपुर कोटा अजमेर बीकानेर देहरादून हरिद्वार शिमला चंडीगढ़ अमृतसर लुधियाना जम्मू
श्रीनगर गुवाहाटी नोएडा गुड़गांव गाजियाबाद फरीदाबाद प्रदेश मध्य बिहार झारखंड राजस्थान गुजरात महाराष्ट्र पंजाब हरियाणा हिमाचल उत्तराखंड छत्तीसगढ़ ओडिशा बंगाल असम केरल कर्नाटक तमिलनाडु तेलंगाना कश्मीर गोवा चीन श्रीलंका
हिंदुस्तान भारतीय हिंदी संस्कृत उर्दू मराठी गुजराती पंजाबी बंगाली मैनेजर इंजीनियर प्लंबर इलेक्ट्रीशियन ड्राइवर सुरक्षाकर्मी चौकीदार दुकानदार कर्मचारी अधिकारी अध्यक्ष सचिव सदस्य नागरिक महिला महिलाएं पुरुष लड़का लड़की बच्चा
बच्चों बच्ची कुत्ता बिल्ली गाय भैंस घोड़ा हाथी चूहा सांप बंदर चिड़िया मछली वाहन गाड़ी बाइक बस ट्रेन टिकट हवाई सड़क यात्रा जूते कपड़े साड़ी कुर्ता बर्तन फ्रिज पंखा कूलर घरवालों पड़ोसी रिश्तेदार मेहमान शादी विवाह जन्मदिन
जन्मदिवस सालगिरह बधाई शुभकामनाएं शोक आत्मकथा
`;

export const MORE_DEVA_PLACES_AND_FIRMS = `
जंक्शन टर्मिनल टर्मिनस छावनी हवाईअड्डा एयरपोर्ट राजमार्ग एक्सप्रेसवे बांध सरोवर कुंड उद्यान धाम तीर्थ आश्रम मठ मस्जिद दरगाह गुरुद्वारा गिरजाघर मकबरा मीनार स्तूप स्मारक समाधि स्थल पुर पुरा खेड़ा टोला बस्ती चौराहा तिराहा
सेक्टर एन्क्लेव सोसाइटी टावर टावर्स प्लाजा स्टेडियम सभागार पुस्तकालय संग्रहालय संस्थान अकादमी विद्यापीठ पाठशाला गुरुकुल फाउंडेशन ट्रस्ट समिति संघ परिषद सभा मोर्चा आयोग मिशन अभियान एंटरप्राइजेज ट्रेडर्स इंडस्ट्रीज
टेक्सटाइल्स ज्वेलर्स स्वीट्स मिष्ठान क्लिनिक फार्मेसी स्टोर स्टोर्स फाइनेंस इंश्योरेंस ग्रुप प्रकाशन चतुर्थी अष्टमी नवमी दशमी एकादशी पंचमी तृतीया द्वितीया त्रयोदशी चतुर्दशी अमावस्या चौथ संक्रांति रथयात्रा स्तोत्र कवच
पुराण संहिता उपनिषद सहस्रनाम प्रमेय समीकरण प्रभाव फिल्म्स एक्सप्रेस ट्रॉफी छात्रवृत्ति
`;

export const MORE_DEVA_FIGURES = `
भीमराव रामजी अंबेडकर|डॉ बी आर अंबेडकर|डॉ कलाम|डॉ राधाकृष्णन|मोहनदास करमचंद गांधी|संजय गांधी|फिरोज गांधी|मोतीलाल नेहरू|विजयलक्ष्मी पंडित|मदन मोहन मालवीय|बिपिन चंद्र पाल|सूर्य सेन|मदनलाल ढींगरा|ऊधम सिंह|उधम सिंह
करतार सिंह सराभा|बटुकेश्वर दत्त|ठाकुर रोशन सिंह|राजेंद्र लाहिड़ी|अरुणा आसफ अली|सुचेता कृपलानी|लक्ष्मी सहगल|झलकारी बाई|अवंतीबाई लोधी|रानी दुर्गावती|रानी पद्मावती|रानी पद्मिनी|वीर सावरकर|विनायक दामोदर सावरकर
केशव बलिराम हेडगेवार|दीनदयाल उपाध्याय|श्यामा प्रसाद मुखर्जी|नाथूराम गोडसे|रॉबर्ट क्लाइव|कुंवर सिंह|बहादुर शाह जफर|मीर जाफर|हैदर अली|बाजीराव|अलाउद्दीन खिलजी|मुहम्मद गोरी|मोहम्मद गोरी|महमूद गजनवी|मुहम्मद बिन तुगलक
इब्राहिम लोदी|कुतुबुद्दीन ऐबक|राजेंद्र चोल|नादिर शाह|अहमद शाह अब्दाली|रणजीत सिंह|लाल कृष्ण आडवाणी|मुरली मनोहर जोशी|सुषमा स्वराज|अरुण जेटली|चरण सिंह|मोरारजी देसाई|वी पी सिंह|वीपी सिंह|नरसिम्हा राव|गुलजारीलाल नंदा
रामनाथ कोविंद|प्रतिभा पाटिल|प्रणब मुखर्जी|जगदीप धनखड़|मल्लिकार्जुन खड़गे|शरद पवार|बालासाहेब ठाकरे|उद्धव ठाकरे|राज ठाकरे|एकनाथ शिंदे|देवेंद्र फडणवीस|अजित पवार|हेमंत सोरेन|शिबू सोरेन|लालू यादव|राबड़ी देवी|रामविलास पासवान
चिराग पासवान|जीतन राम मांझी|प्रशांत किशोर|फूलन देवी|मुख्तार अंसारी|अतीक अहमद|राजा भैया|दिग्विजय सिंह|मोहन यादव|ज्योतिरादित्य सिंधिया|अशोक गहलोत|भजनलाल शर्मा|भूपेश बघेल|विष्णु देव साय|पुष्कर सिंह धामी|मनोहर लाल खट्टर
भूपेंद्र सिंह हुड्डा|मनीष सिसोदिया|पीयूष गोयल|अश्विनी वैष्णव|धर्मेंद्र प्रधान|स्मृति ईरानी|अजीत डोभाल|शशि थरूर|असदुद्दीन ओवैसी|हिमंता बिस्वा सरमा|सोनम वांगचुक|मेधा पाटकर|सुंदरलाल बहुगुणा|गौरा देवी|दशरथ मांझी|किरण बेदी
विक्रम बत्रा|वीर अब्दुल हमीद|मेजर सोमनाथ शर्मा|योगेंद्र सिंह यादव|मनोज कुमार पांडेय|बिपिन रावत|अभिनंदन वर्धमान|नरेंद्र दाभोलकर|सत्या नडेला|अजीम प्रेमजी|शिव नाडर|अनिल अंबानी|नीता अंबानी|घनश्याम दास बिड़ला|राहुल बजाज
जमनालाल बजाज|विजय माल्या|नीरव मोदी|हर्षद मेहता|सुब्रत रॉय|राकेश झुनझुनवाला|इमरान खान|नवाज शरीफ|शहबाज शरीफ|बेनजीर भुट्टो|मोहम्मद अली जिन्ना|मुहम्मद अली जिन्ना|शेख हसीना|नेल्सन मंडेला|मार्टिन लूथर किंग|अब्राहम लिंकन
जॉर्ज वाशिंगटन|जॉन एफ कैनेडी|मार्गरेट थैचर|महारानी एलिजाबेथ|जोसेफ स्टालिन|क्रिस्टोफर कोलंबस|अल्बर्ट आइंस्टीन|मैरी क्यूरी|थॉमस एडिसन|माइकल फैराडे|जॉन डाल्टन|स्टीफन हॉकिंग|एडवर्ड जेनर|जेम्स वाट|सत्येंद्र नाथ बोस|मेघनाद साहा
प्रफुल्ल चंद्र राय|बीरबल साहनी|सुब्रह्मण्यम चंद्रशेखर|हरगोविंद खुराना|सी वी रामन|चंद्रशेखर वेंकट रमन|सतीश धवन|शुभांशु शुक्ला|शकुंतला देवी|अमर्त्य सेन|अभिजीत बनर्जी|कैलाश सत्यार्थी|रघुराम राजन|विलियम शेक्सपियर|जॉर्ज ऑरवेल
खलील जिब्रान|शरतचंद्र चट्टोपाध्याय|शरत चंद्र चट्टोपाध्याय|बंकिम चंद्र चट्टोपाध्याय|बंकिमचंद्र चटर्जी|रवींद्रनाथ ठाकुर|जैनेंद्र कुमार|भीष्म साहनी|कृष्णा सोबती|मोहन राकेश|धर्मवीर भारती|मन्नू भंडारी|उषा प्रियंवदा
हरिशंकर परसाई|शरद जोशी|श्रीलाल शुक्ल|राही मासूम रजा|विनोद कुमार शुक्ल|निर्मल वर्मा|शिवानी गौरा पंत|देवकीनंदन खत्री|चंद्रधर शर्मा गुलेरी|हजारी प्रसाद द्विवेदी|रामचंद्र शुक्ल|महावीर प्रसाद द्विवेदी|माखनलाल चतुर्वेदी
बालकृष्ण शर्मा नवीन|सोहनलाल द्विवेदी|श्यामनारायण पांडेय|केदारनाथ अग्रवाल|केदारनाथ सिंह|शमशेर बहादुर सिंह|गजानन माधव मुक्तिबोध|रघुवीर सहाय|सर्वेश्वर दयाल सक्सेना|भवानी प्रसाद मिश्र|गोपालदास नीरज|अशोक चक्रधर
सुरेंद्र शर्मा हास्य कवि|मलिक मुहम्मद जायसी|मीर तकी मीर|फैज अहमद फैज|कैफी आजमी|बशीर बद्र|अहमद फराज|परवीन शाकिर|मुनव्वर राना|वसीम बरेलवी|अल्लामा इकबाल|सआदत हसन मंटो|इस्मत चुगताई|पंडित विष्णु शर्मा|चेतन भगत|आर के नारायण
सुधा चंद्रन|जय और वीरू|गब्बर सिंह|घीसू और माधव|घीसू|लहना सिंह|हरिहर काका|मुन्ना भाई|बबीता जी|तारक मेहता|चाचा चौधरी|टॉम एंड जेरी|टॉम और जेरी|ऐश्वर्या राय|अभिषेक बच्चन|जया बच्चन|शाहिद कपूर|रणबीर कपूर|रणवीर सिंह|ऋतिक रोशन
सैफ अली खान|करीना कपूर|करिश्मा कपूर|कैटरीना कैफ|प्रियंका चोपड़ा|अनुष्का शर्मा|कंगना रनौत|माधुरी दीक्षित|जूही चावला|रानी मुखर्जी|प्रीति जिंटा|सुष्मिता सेन|शिल्पा शेट्टी|रवीना टंडन|सनी देओल|सनी लियोनी|संजय दत्त|सुनील दत्त
अनिल कपूर|ऋषि कपूर|शम्मी कपूर|शशि कपूर|पृथ्वीराज कपूर|मीना कुमारी|वहीदा रहमान|शर्मिला टैगोर|जीनत अमान|विनोद खन्ना|शत्रुघ्न सिन्हा|सोनाक्षी सिन्हा|अमरीश पुरी|ओम पुरी|नसीरुद्दीन शाह|अनुपम खेर|परेश रावल|जॉनी लीवर|राजपाल यादव
गोविंदा|मिथुन चक्रवर्ती|पंकज त्रिपाठी|मनोज बाजपेयी|मनोज वाजपेयी|नवाजुद्दीन सिद्दीकी|इरफान खान|राजकुमार राव|आयुष्मान खुराना|कार्तिक आर्यन|विक्की कौशल|सुशांत सिंह राजपूत|सोनू सूद|रजनीकांत|कमल हासन|महेश बाबू|सत्यजीत रे
सत्यजित राय|बिमल रॉय|यश चोपड़ा|संजय लीला भंसाली|राजकुमार हिरानी|अनुराग कश्यप|रोहित शेट्टी|एकता कपूर|रामानंद सागर|दादासाहेब फाल्के|खेसारी लाल यादव|दिनेश लाल यादव|रवि किशन|आम्रपाली दुबे|भिखारी ठाकुर|शारदा सिन्हा
मैथिली ठाकुर|मुकेश गायक|तलत महमूद|महेंद्र कपूर|गीता दत्त|शमशाद बेगम|अलका याग्निक|उदित नारायण|सोनू निगम|श्रेया घोषाल|सुनिधि चौहान|अरिजीत सिंह|नेहा कक्कड़|हनी सिंह|दिलजीत दोसांझ|सिद्धू मूसेवाला|सिद्धू मूसे वाला|गुरदास मान
दलेर मेहंदी|कैलाश खेर|ए आर रहमान|एआर रहमान|आर डी बर्मन|एस डी बर्मन|लक्ष्मीकांत प्यारेलाल|शैलेंद्र गीतकार|जगजीत सिंह|पंकज उधास|अनूप जलोटा|अनुराधा पौडवाल|नुसरत फतेह अली खान|राहत फतेह अली खान|मेहदी हसन|पंडित रविशंकर
भीमसेन जोशी|पंडित जसराज|जाकिर हुसैन|हरिप्रसाद चौरसिया|बिरजू महाराज|भूपेन हजारिका|जुबिन गर्ग|राजा रवि वर्मा|अमृता शेरगिल|एम एफ हुसैन|माइकल जैक्सन|टॉम क्रूज|माइकल एंजेलो|सौरव गांगुली|राहुल द्रविड़|वीरेंद्र सहवाग|युवराज सिंह
हरभजन सिंह|अनिल कुंबले|जहीर खान|गौतम गंभीर|सुरेश रैना|रवि शास्त्री|मोहम्मद अजहरुद्दीन|हार्दिक पांड्या|रवींद्र जडेजा|रविचंद्रन अश्विन|मोहम्मद शमी|मोहम्मद सिराज|सूर्यकुमार यादव|ऋषभ पंत|केएल राहुल|शुभमन गिल|यशस्वी जायसवाल
श्रेयस अय्यर|कुलदीप यादव|अर्शदीप सिंह|रिंकू सिंह|वैभव सूर्यवंशी|अभिषेक शर्मा क्रिकेटर|मिताली राज|झूलन गोस्वामी|स्मृति मंधाना|हरमनप्रीत कौर|शेफाली वर्मा|दीप्ति शर्मा|शाहिद अफरीदी|शोएब अख्तर|वसीम अकरम|बाबर आजम|अभिनव बिंद्रा
योगेश्वर दत्त|बजरंग पुनिया|विनेश फोगाट|गीता फोगाट|बबीता फोगाट|साक्षी मलिक|विजेंदर सिंह|निकहत जरीन|अवनि लेखरा|शीतल देवी|पुलेला गोपीचंद|सुनील छेत्री|महेश भूपति|रानी रामपाल|धनराज पिल्लै|दारा सिंह|मोहम्मद अली मुक्केबाज
अरशद नदीम|जगन्नाथ पुरी|विश्वकर्मा पूजा|वैष्णो देवी|संतोषी माता|सूर्य देव|मुरुगन|विट्ठल रुक्मिणी|दत्तात्रेय|खाटू श्याम|बांके बिहारी|तिरुपति बालाजी|मेहंदीपुर बालाजी|सालासर बालाजी|धीरेंद्र शास्त्री|जया किशोरी
श्री श्री रविशंकर|आचार्य प्रशांत|खान सर|अलख पांडे|विवेक बिंद्रा|संदीप माहेश्वरी|अवध ओझा|ध्रुव राठी|रवीश कुमार|अर्नब गोस्वामी|सुधीर चौधरी|एल्विश यादव|मनीष कश्यप|खलीफा उमर|हजरत अली|हजरत मुहम्मद|पैगंबर मुहम्मद
हजरत निजामुद्दीन|निजामुद्दीन औलिया|मोइनुद्दीन चिश्ती|ख्वाजा गरीब नवाज|बाबा फरीद|इमाम हुसैन|दयानंद सरस्वती|शारदा देवी|रमण महर्षि|श्री अरविंद|अरविंद घोष|राजा राममोहन राय|राजा राम मोहन राय|ईश्वरचंद्र विद्यासागर|समर्थ रामदास
दादू दयाल|बंदा सिंह बहादुर|बंदा बहादुर|गोरखनाथ|सिद्धार्थ गौतम|राजकुमार सिद्धार्थ|नल और नील|नल नील|नल दमयंती|शिशुपाल|यशोदा मैया|रुक्मिणी हरण|बलराम कृष्ण|भक्त ध्रुव|दुष्यंत और शकुंतला|दुष्यंत शकुंतला|उर्वशी पुरूरवा
वेद व्यास|महर्षि वाल्मीकि|गंगू तेली|मुल्ला नसरुद्दीन|इंदिरा पॉइंट|डॉ रेड्डीज|डॉ बत्रा|डॉ लाल पैथलैब्स
`;
