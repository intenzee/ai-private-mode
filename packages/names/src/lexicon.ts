/**
 * Word lists, written by hand from general knowledge. No dataset was copied.
 * `key()` folds common spelling differences, so most names need one spelling only.
 */

import {
  BRANDS, ENGLISH_WORD_NAMES, ENGLISH_WORD_SURNAMES, LOWER_CASE_WORDS, MORE_DEVA_PUBLIC_FIGURES, MORE_PUBLIC_FIGURES,
  REGIONAL_DEVA_FIRST_NAMES, REGIONAL_DEVA_SURNAMES, REGIONAL_FIRST_NAMES, REGIONAL_SURNAMES,
} from './regions.ts';
import { MORE_DEVA_FIRST_NAMES, MORE_DEVA_SURNAMES, MORE_DEVA_WEAK_FIRST_NAMES } from './more-deva.ts';
import { MORE_FIRST_NAMES, MORE_SURNAMES, MORE_WEAK_FIRST_NAMES } from './more-latin.ts';
import {
  MORE_DEVA_FIGURES, MORE_DEVA_PLACES_AND_FIRMS, MORE_DEVA_STOP_WORDS, MORE_FIGURES, MORE_PLACES_AND_FIRMS, MORE_STOP_WORDS,
} from './more-harmless.ts';

const words = (s: string): string[] => s.trim().split(/\s+/);

/** Folds spelling variants: Saanvi/Sanvi, Sunitha/Sunita, Choudhary/Chowdhary, Vaibhav/Waibhav. */
export function key(word: string): string {
  return word
    .toLowerCase()
    .replace(/[’'.]/g, '')
    .replace(/w/g, 'v')
    .replace(/ph/g, 'f')
    .replace(/ou/g, 'au')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/th/g, 't')
    .replace(/([a-z])\1+/g, '$1');
}

const DEVANAGARI = /[\u0900-\u097f]/;
/** Devanagari spelling variants: with or without the dot below, and the nasal signs (हेमन्त and हेमंत, अम्बिका and अंबिका). */
const devaKey = (word: string): string =>
  word.normalize('NFD').replace(/[\u093c\u200c\u200d]/g, '').replace(/\u0901/g, '\u0902')
    .replace(/ङ्(?=[क-घ])|ञ्(?=[च-झ])|ण्(?=[ट-ढ])|न्(?=[त-ध])|म्(?=[प-भ])/g, '\u0902');
const lookup = (word: string): string => (DEVANAGARI.test(word) ? devaKey(word) : key(word));

const keys = (...lists: string[]): Set<string> => new Set(lists.flatMap(words).map(key));
const deva = (...lists: string[]): Set<string> => new Set(lists.flatMap(words).map(devaKey));
const mixed = (...lists: string[]): Set<string> => new Set(lists.flatMap(words).map((w) => (DEVANAGARI.test(w) ? devaKey(w) : w)));

/** Given names that are rarely anything else. */
const FIRST_NAMES = `
aabha aadhya aaditya aahana aakanksha aakash aanchal aarav aarti aarushi aayush abbas abdul abhay abhijit abhijeet
abhilash abhinav abhishek adarsh aditi aditya afreen aftab afzal agnes ahmed ahmad aishwarya ajay ajinkya ajit akanksha
akash akbar akhil akhilesh akram akshata akshay akshita alisha alka alok alpana aman amandeep amanpreet amar amarjeet
ambika ameena amina amit amitabh amitava amol amrit amrita amruta anagha anamika anand anandi ananya anas angad aniket
anil anindita anirban anirudh anisha anita anjali anjana anju ankit ankita ankur anmol annapurna anoop anshika
anshul anshuman antara anubhav anuj anuja anup anupam anupama anuradha anurag anusha anushka anwar aparajita aparna
apoorva archana archit arif arijit arindam arjun armaan arnab arpit arpita arshad arti arun aruna arundhati arvind
aryan asad asha ashfaq ashish ashok ashutosh ashwin ashwini asif asim aslam asma atul avani avinash avni ayaan ayush
ayushi azhar aziz babita babulal badal bahadur balaji balbir baldev baljeet baljit balram balwant balwinder banani bansari
barun basanti basavaraj bashir bela bhagat bhagwan bhagyashree bhairav bharat bharati bhargav bhaskar bhavana bhavesh
bhavik bhavin bhavna bheem bhupendra bhupinder bhushan bibhuti bijoy bikash bikram bilal bimal bimla bindu bipasha
bipin birendra birsa biswajit brijesh brinda buddhadev chaitali chaitanya chaman champa chanchal chandan chandni
chandrakala chandrakant chandramohan chandrashekhar chandrika charan charu chetan chetana chhaya chinmay chirag chitra
daksh daljit damini damodar darshan darshana dattatraya dayanand debashish debjani debolina deepa deepak deepali
deepika deepti dev devansh devanshi devashish devendra devi devika dhananjay dhanraj dhanush dharam dharmendra dharmesh
dhiraj dhruv dhruvi dilip dilpreet dimple dinesh dipali dipankar dipti divya divyansh divyanshi dolly durgesh
ekta elizabeth esha eshwar fahad faiz faizal faizan falguni farah farhan farida farooq fatima fazal feroz firdaus firoz
gagan gagandeep gajanan gajendra ganga gargi gaurang gaurav gauri gautam gayatri geeta geetanjali geetha ghanshyam
giridhar girija girish gitanjali gobind gokul gopal gopi gopika gourav govind gowri gulab gulshan gulzar gunjan gurdeep
gurdev gurmeet gurpreet gursharan guruprasad gurvinder hamid hanif hansa hansraj harbhajan hardeep hardik haresh hari
haribabu harihar harikrishna harilal harinder haripriya harish harjeet harjit harjot harleen harmeet harpreet harsh
harsha harshad harshada harshal harshit harshita harshvardhan haseena hashim hasan hasmukh hassan heena hema hemant
hemalatha hemlata hetal hina hiral hiren hitesh hrithik hussain ibrahim iftikhar ikram ilyas imran imtiaz inderjit indira
indrajit indrani iqbal irfan isha ishaan ishan ishani ishika ishita ishwar ismail jagannath jagdish jagjit jahangir
jahnavi jai jaideep jaya jayant jayanta jayanthi jayanti jaydeep jayesh jayshree jagruti jamal jameel jamila janaki
janardhan janhavi jaspal jaspreet jasvinder jaswant jaswinder jatin javed jayalakshmi jeevan jignesh jitendra jitesh
joginder johny joseph joydeep junaid juhi jyotsna kabir kailash kajal kalpana kalyani kamala kamalesh kamini
kamlesh kanchana kangana kanika kanta kanti kapil karan karim karishma karthik kartik kartikeya karuna karunakar
kashinath kashish katrina kaushal kaushalya kaushik kavita kavitha kavya kedar keerthana keerthi kenneth keshav ketan
ketaki keval khadija khalid khushboo khushbu kirit kirti kishan kishor kishore komal koyal krishnamurthy krishnan
krishnendu kriti krunal kshitij kuldeep kulwant kulwinder kumari kumud kunal kundan kusum lakhan lakshay lakshman
lakshmi laksmi lakshmikant lalit lalita lalitha lata latha lavanya laxman laxmi laxmikant leela leena lokesh madan
madhav madhavi madhu madhubala madhukar madhulika madhumita madhur madhuri madhusudan mahadev mahavir mahendra mahesh
maheshwari mahima mahinder mahmood maitreyi majid makarand mala malathi malini mallika mamata mamta manan manasi manav
mandar mandeep mangala mangesh manik manisha manish manjeet manjiri manjit manju manjula manjunath manmohan
manohar manoj manpreet mansi mansoor manu maqbool margaret mariam mariyam marwa mathew maulik mayank mayur mayuri md
meena meenakshi meenal meera megha meghana mehak mehboob mehul milan milind mina minal mithun mitali mithilesh moin
mohan mohammad mohammed mohd mohini mohit moinuddin monika moni mona monalisa mostafa mridul mrinal mrinalini mrunal
muhammad mukesh mukta mukul mumtaz munish munna murali muralidhar murugan mushtaq mustafa muskan muthu nabanita
nadeem nafisa nagaraj nagarjun nagendra nagma naina naman namita namrata nanda nandan nandini nandita nandkishor narayan
narayanan narendra naresh nargis narinder nasir nasreen nataraj naveen navin navjot navneet navya nawaz nayan nayana
nazia nazeer nazma neela neelam neelesh neelima neena neeraj neeru neeta neetu neha nidhi nihal niharika nikhat nikhil
nikhila nikita nilanjan nilanjana nilesh nilima nimisha niraj niranjan nirav nirmal nirmala nirupama nisar nisha nishant
nishi nishikant nishita nitesh nithya nitin nitish nitya nivedita niyati noorjahan nupur omkar omprakash padma
padmaja padmavathi padmini pallab pallavi pankaj pankaja paramjit paresh parag parimal parminder parth partha parul
parvathi parvati parveen parvez pavan pavithra pawan payal pinki piyali piyush pooja poonam poornima prabha prabhakar
prabhat prabhu prachi pradeep pradip pradnya pradyumna prafulla pragati pragya prahlad prajakta prakash prakriti
pramila pramod pranab pranali pranav praneeth pranjal pranay prasad prasanna prasenjit prashant prashanth pratap prateek
prathamesh pratibha pratik pratiksha pratima pratyush praveen pravin preeti preethi prerana pritam priti prithviraj
pritha priyadarshini priyam priyanka priyansh priyanshu priya purnima purushottam purva pushkar pushpa pushpendra rachana
rachita radha radhakrishnan radheshyam radhika rafiq raghav raghavan raghavendra raghu raghubir raghunath raghuram
ragini raghvendra rahim rahman rahul raj raja rajan rajani rajaram rajat rajeev rajendra rajesh rajeshwari rajini
rajinder rajiv rajkumar rajnish raju rajveer rajvir rakesh rakhi ramakant ramakrishna raman ramanathan ramavtar
ramchandra ramdas ramesh rameshwar ramkishore ramkumar ramlal ramnath ramprasad ramya ranbir ranjan ranjana ranjeet
ranjit ranjita ranveer rashid rashida rashmi rasika ratan rati ratna raunak ravi ravindra raza razia rehana rehman
rekha renu renuka reshma reva revathi rhea ria richa riddhi rishabh rishi rishikesh ritesh ritika ritu rituparna ritvik
riya riyaz rizwan robin rohan rohini rohit roma ronak roopa rosy roshni ruchi ruchika rudra rukhsana rukmini rupa rupal
rupali rupesh rupinder ruhi rutuja saba sabina sabita sabiha sachin sadaf sadhana sadiq saeed sagarika sahana sahil
sai saif saira sajid sajjan sakina sakshi salim salma salman saloni samar sameena sameer samir samiksha samita samrat
samridhi sana sanat sandeep sandhya sangita sangeeta sanika saniya sanjana sanjay sanjeev sanjiv sanjoy sanket santosh
sapna sarala saraswati sarfaraz sarika sarita sarla saroj sarojini sarthak sarvesh sasha sashikala satender satish
satinder satnam satpal satya satyajit satyam satyanarayan satyendra saumya saurabh saurav savita savitri sayali sayan
seema sehwag selvi sethu shabana shabnam shabbir shadab shafiq shaheen shahid shahida shahnaz shahrukh shaikh shailaja
shailendra shailesh shaila shaista shakeel shakil shakuntala shalini shalu shama shambhu shamim shamsher shankar
shantanu shanthi sharad sharada sharmila sharmishtha shashank shashi shashikala shashikant shaurya shefali sheela
sheetal shehnaz shekhar shikha shilpa shirin shiv shivam shivangi shivani shivaji shivendra shivkumar shobha shoaib
shraddha shreya shreyas shreyasi shridhar shrikant shriram shriya shruti shubha shubham shubhangi shubhra shweta
shyam shyamal shyamala siddhant siddharth siddhesh siddhi simran sindhu sitaram smita smriti sneha snehal snehlata sohail
soham sohan somnath sonakshi sonal sonali sonam soni sonia soumen soumya soumyadeep souvik sreedevi sreedhar
sreekanth sreelatha sridevi sridhar srijan srikanth srinath srinivas srinivasan sriram stella subhadra subhash
subodh subramaniam subramanian subramanyam subrata suchitra sudarshan sudeep sudesh sudha sudhakar sudhanshu sudheer
sudhir sudhira sudip sugandha suhail suhani suhas suhasini sujan sujata sujatha sujay sujit sukanya sukhbir sukhdev
sukhwinder sukriti sulabha sulekha sultana suman sumathi sumedha sumit sumita sumitra sunanda sundar
sundaram sunil sunita sunitha sunny supriya surabhi surbhi surekha surendra suresh surinder surjit surya suryakant
sushant susheela sushil sushila sushma sushmita suvarna swapan swapna swapnil swara swati swathi syed sylvia tabassum
tanisha tanmay tanu tanuja tanushree tanvi tanya tapan tapas tarannum tariq tarun taruna tarunima tejal tejas tejaswi
tejinder tenzin thomas tina trisha triveni trupti tulsi tushar uday ujjwal ujwala uma umang umesh upasana upendra urmi
urmila urvashi usha usman utkarsh uttam uzma vaibhav vaibhavi vaidehi vaishali vaishnavi vandana vani vanita varsha
varun vasant vasanti vasanthi vasudev vasudha vasudevan veena veerendra venkat venkatesh venkatesan venkateswara
venkatraman vibha vidhi vidya vidyasagar vignesh vijay vijaya vijayalakshmi vijendra vikas vikash vikram vikrant vimal
vimala vinay vinayak vineet vineeta vinita vinod vipin vipul viraj virat virendra vishal vishakha vishnu vishwanath
vishwas vivek viviana vrinda vyom wahid wasim yadnesh yamini yamuna yash yashaswini yashika yashoda yashraj
yashwant yasin yasmin yatin yogendra yogesh yogita yousuf yusuf yuvraj zafar zaheer zahid zaid zaira zakir zubeida tejaswini rukmani balkrishna zara zeba
zeenat zeeshan zoya zubair zubeda
anthony antony benjamin bridget caroline cyril daniel david derek diana dominic edwin francis gavin george gladys glen
gregory jacob james jennifer jerome jessica john jonathan joshua judith julian kevin lawrence leslie lillian lionel lucy
maria mark martin mary melvin michael naveed nelson nicole noel olivia oscar patrick paul peter philip philomena rebecca
reuben richard robert roger ronald rosemary roy ruben samuel sandra sarah sebastian sharon sheldon sheryl simon sophia
stanley stephen steven susan sunil susanna teresa theresa tony valerie victor vincent vinita wilfred william wilson
xavier yohan zachariah joel aaron adam alex albert alfred arnold cynthia denis derrick edward eric felix frank harold henry ian ivan
joyce juliet kenny laura linda martha nancy neville norman ralph raymond rita rodney sheila trevor ursula wendy ira advaith aradhya advait atharv vivaan
chingkheinganba thoibi tomba ibemhal ibomcha lalthanga lalremruata zothanpuii lalhmingliani zoramthanga vanlalruata
banteilang wanphrang daphisha kitbok temjen imna vizokho neiphiu tashi pema dorjee karma phurba lhamo choden yangchen
nima passang dawa mingma jigme sonam rinchen stanzin
`;

/** Given names that are also ordinary English, Hindi or religious words. They need a cue or a second name. */
const WEAK_FIRST_NAMES = `
akshar amar anand angel arya asha badal basant bela bhagwan bhakti bharat bhim chanda chandra charan daisy dawn deep dev
devi dhara dharma dilshad disha diya durga faith fiza ganga ganesh garima gift gita gopal grace guddu guddi gudiya hansa
heera hari hira hope ivy jai jaya jeet jeevan joy jyoti kajal kali kamal kanchan karma karuna khushi kiran kishan kranti
krishna lakshmi lalit lily lucky lovely madhu madhur mahadev mahima mamta mamata mani mansi mark maya megh milan mini
moni moti mukta munna muskan nanda nazar neeti neel nirmal nitya noor om paras pari pinky poonam pooja prabhat prakash
pragati pratiksha prasad pratima preet prem priya puja pushpa raj raja raju ram ramzan rani rashid ratan ritu riya rohini
roop rose roshan rosy ruby rupa sadhna sagar sahil sai samar sanjh saraswati sati satya savera seema shakti shanti
shiv shiva shama shyam sher shubh siya sita sona sonu soni sudha sugandh suman sundar sunny suraj surya swati swara tara
tulsi uday uma usha vani varsha veer vidhi vijay vijaya vikas vikash vimal vishnu vishwas yash yamuna radha parvati
saroj sapna chhaya kirti kavita shraddha pratibha sadhana upasana archana aarti arti jeevan kshitij uttam anmol khushboo
karan sunder sultan simple sandhya sweety titli komal kusum mohan murti kala jaggu chotu golu pappu bablu bunty tinku
pinku rinku monu montu guruji manu tina rocky nikki vicky sindhu rakhi john paul mark roy hassan rhea ria md
`;

/** Family names, and second names such as Kumar, Devi and Kaur, that are rarely anything else. */
const SURNAMES = `
acharya achary adhikari advani agarwal aggarwal agnihotri agrawal ahluwalia ahuja aiyer akhtar alam ambekar amin anand
ansari apte arora arya asthana atre awasthi ayyar azmi babu bachchan badami bagchi bagga bahl bahuguna baig bajaj bajpai
bajwa bakshi balakrishnan balasubramaniam balasubramanian bandekar bandopadhyay banerjee banerji bansal barman barot barua
baruah basu basak batra bedi begum behera bendre bhadauria bhagat bhalla bhambri bhandari bharadwaj bhardwaj bhargava
bhaskaran bhat bhatia bhatnagar bhatt bhattacharjee bhattacharya bhattacharyya bhavsar bhosale bhosle bhowmick bhushan
bibi bisht biswal biswas bohra boro borah bordoloi bora boruah brahma brar buch chacko chadha chahal chakma chakrabarti
chakraborty chakravarthy chakravarty chandel chandran chatterjee chattopadhyay chaturvedi chaubey chaudhari chaudhary
chaudhuri chauhan chavan chavda chawla chettiar chettri chhabra chhetri chopra choksi choudhary choudhury chowdhury
chowdary chugh contractor cherian coelho correia dalal dalvi damani damle dange dasgupta datta dave dayal deb debnath
deka desai deshmukh deshpande devi dey dhaliwal dhanda dhar dhawan dhillon dhingra dhir dholakia dhoni dikshit dixit
dogra doshi dsouza dsilva dcosta dcruz dmello dsa dubey dugar duggal dutt dutta dwivedi easwaran elango fernandes
fernandez fonseca gadgil gadkari gaekwad gaikwad gala gandhi ganesan ganguly garg gavaskar gawde gehlot george ghatge
ghorpade ghosal ghosh ghoshal gill goel gogoi gokhale gomes gonsalves gopalakrishnan gopalan gopinathan goswami gour
gowda goyal grewal grover guha gujral gupta gupte gurjar gurung haldar halder handa haque harikumar hasan hazarika hegde
hembram hooda hussain ibrahim idris inamdar irani iyengar iyer jadhav jadeja jagtap jaiswal jakhar jamwal jha jhala
jhaveri jindal jog johal joshi juneja kakkar kakoti kale kalita kamat kamath kamble kamboj kannan kapadia kapoor kapur
karmakar karnik karve kashyap kaur kaushik kelkar khadse khan khandelwal khanna khare khatik khatri khatun khosla
khurana khushwaha kini kochhar kohli kolhe konwar koshy kotak kothari kshirsagar kulkarni kulshrestha kumar kumawat kundu
kurian kuriakose kurup kushwaha kushwah lahiri lakhani lakra lamba langeh lobo lodha lohia luthra lyngdoh madan
madhavan mahajan mahale mahanta mahapatra maharana maheshwari mahtani mahto maity majhi majumdar makhija makwana malhotra
malik mallick mallik mandal mane mangeshkar manickam mankad marak marandi marwah mascarenhas mathai mathew mathur
maurya mavani meena meghwal mehra mehrotra mehta menon merchant minz mirza mishra misra mistry mitra modak modi
mohanty mohapatra mondal more mudaliar mukherjee mukhopadhyay mulla munda munde munshi murmu murthy murty nadar naidu naik
nagpal nair nambiar namboodiri nambudiri nanda nandy narang narayanan narula natarajan nath nayak nayar negi nehra nigam
nimbalkar ojha oommen oraon padhi pai pal palande palit pandey pandit pandya panicker panigrahi panikkar pant parab
parekh parikh parida parihar parmar paranjape paswan patel pathak pathan patil patnaik patra patwardhan paul pawar
phadke phukan pillai pinto pisharody poddar poojary potdar powar prabhu pradhan prajapati prakash prasad pujari puri
purohit qureshi qadri rabha radhakrishnan raghavan raghuvanshi rahman rai raina rajagopal rajagopalan rajan rajput
raju ramachandran ramakrishnan ramamurthy raman ramanathan ramaswamy rana ranade randhawa rane ranganathan rao rastogi
rathi rathod rathore rathva raut raval rawal rawat ray razdan reddy rebello rizvi rodrigues rohatgi rohilla roy roychowdhury
sabharwal sabnis sachdev sachdeva saha sahani sahoo sahni sahu saikia saini sait saluja salunkhe salve samant samanta
samuel sandhu sangma sanyal saraf sarangi sardesai sarin sarkar sarma sathe sawant sawhney saxena selvam sen sengupta
seshadri sethi setia shah shaikh sharma shastri shekhawat shenoy sherpa shetty shinde shirke shrestha shrivastava shukla
sibal siddiqui sidhu sikarwar sikdar singh singhal singhania sinha sirohi sisodia sivakumar sodhi solanki somani soni
sood soren soreng sreenivasan srinivasan srivastav srivastava subbarao subramaniam subramanian sundaram sundaresan
suri swaminathan swamy syiem tagore talukdar talwar tamang tandon taneja tanwar tawde tendulkar thackeray thakkar thakker
thakur thapa thapar tharakan tharoor thomas tirkey tiwari tiwary tomar toppo topno tripathi tripathy trivedi tudu tyagi
ulhas upadhyay upadhyaya vaidya vaghela vaishnav varghese varma vasava vasudevan venkataraman venkatesan verghese verma
viswanathan vora vyas wadhwa wagh waghmare walia wankhede warrier yadav yadava zacharia zaidi zaveri
ngangom thokchom laishram moirangthem irengbam konjengbam hmar ralte sailo chhangte khiangte kharkongor nongrum marbaniang
ao jamir angami sema lotha longkumer bhutia lepcha subba limbu rai pegu doley narzary basumatary daimary mahalingam
palaniswami perumal muthuswamy thangavel selvaraj arumugam govindarajan shanmugam sivaraman krishnamurthy krishnaswamy
venugopal kutty gounder thevar chinnaswamy bangera alva rajkhowa sahay srinath tejpal yogi kaul dhar wani lone mir bhat dar
`;

/** Family names that are also common words, companies or places. They need a given name in front, or a title. */
const WEAK_SURNAMES = `
alam anand arya babu bajaj bakshi bala bano bhai ben bose birla bora brahma chand chandra das dar deep dhar dutt engineer
gandhi gill godrej jain jha kala kale kapoor khan king kotak lal lama lone mahal mahindra mir modi more mane nath nehru
pal pandit patel paul prabhu prakash prasad puri rai raja ram rana rani rao raj ray roy sen sethi shah sharan sher sinh
singh solanki soni sur swami tata thakur topi tomar wadia watch lala seth mistry munshi sait contractor merchant gala saraf
salve vaidya dey deb kaul ao sema lotha yogi gour wani nanda devi
`;

/** Of the weak given names, the ones too common in other phrases to trust beside an unknown word. */
const RARELY_A_PERSON = `amar angel bharat bhakti dawn deep dev devi dharma durga faith ganga ganesh garima gift gita grace
hari hope ivy jai joy kali karma krishna kranti lakshmi lily lovely lucky mahadev maya megh mini moti murti om paras parvati
pooja puja prasad radha raja rani ram ramzan rose ruby sagar sai samar saraswati satya savera shakti shanti shiv shiva simple sindhu
sita sona sultan sundar sunny surya sweety tara tulsi uma vijay vikas vishnu yamuna mark mango kala komal sher hira heera`;

/** Ordinary words and place names that must never count as part of a name, in English and Hindi-English. */
const STOP_WORDS = `paneer anumati kshamta apekshit varnit afsar darshak sheesha england canada australia america usa uk germany france italy spain japan nepal bhutan bangladesh pakistan srilanka singapore malaysia thailand indonesia vietnam dubai qatar kuwait oman bahrain saudi europe africa russia ukraine ireland scotland switzerland sweden norway denmark poland portugal brazil mexico london toronto melbourne raat raaton baat baatein saath haath saal maal haal chaal taal jaal kaal bandhan saransh arth matlab mahatva upay tarika tarike fayde nuksan prasang vyakhya antar charitra rachna bhavarth shabdarth paryayvachi vilom culprit hiring recruitment siri currently reading listening watching display permission friends friend everyone everybody someone anyone people emperor officer officers boat boats ships force forces power powers dollars islands samvat 
a about above account accounts ac acct act action actually add address adhaar aadhaar aadhar adhar advance advocate after
again against age agency agent agree agreement ago all alert allow already also always am amount an and annual answer any
anyone app application apply approved apr april are area as ask asked at atm aug august authority available avenue b balance
bank banks based be because been before below beneficiary best better between big bill birthday block blood board book both
box branch bring brother building bus business but buy by c call called can cancel card care case cash cc cell center central
centre certificate change charge charges check cheque child children city claim class clear click close co code collected
college colony come comes company complaint confirm consultant contact contract convert copy correct cost could country court
cover create credit current customer cut cvv d daily data date daughter day days dear debit dec december delhi deliver
delivery department deposit design detail details diagnosis did director discharge dispute dist district do doctor document
documents does doing done dont draft driver due during e each early east email emergency emp employee end english enter error
even every everyone example exp experience expires expiry explain f father faithfully family farmer fast father fathers feb
february fee female few fir first five fix flat floor following for form format formal found four free friday friend from full
fund g gate general get give gmail go going good google got great group gst gstin guest guide h had half happy has have he
head health hello help her here hi high hindi him his holder home hospital hotel hour hours house how hr husband i id if
ifsc im important in inc include india indian information insurance interest invoice is issue it item its jan january job
join july july june just keep kindly know l lab last late later law leave legal letter life like limit limited line link
list loan location login logo long look lost love ltd m madam made mail main make male man manager many mar march marks marriage
matter maximum may me meeting member message midnight min minimum minister mobile mom monday month monthly mother mothers mr
mrs ms much mummy my n name named names national near need neighbour net never new next night no nominee normal north not note
notice nov november now number o occupation oct october of off offer office officer ok old on once one online only open or
order other our out over owner p page paid pan papa parcel parent part parents party passbook password patient pay payment pc
people per person personal ph phone photo pin place plan plaza please plot plus po point police policy post president previous
price principal problem product professor profile project proof property public purchase purpose put q quantity question quick
r rate re read real reason receipt received ref reference referred refund regarding regards registered relation remarks rent
report request required resident respected response result resume return right road room rs rupees s safe said salary sale
same sample sat saturday save savings say school score second secretary section sector see send sender senior sep sept
september service seven sex share she shift ship shipping shop short should show sign signature signed since sincerely sir
sister site six sms so some someone son soon sorry south speak st staff start state statement station status stay step still
stop store street student subject such suggest sunday support sure system t table take tax team tehsil tel tell ten tenant
than thank thanks that the their them then there these they thing this those three thursday ticket till time title to today
told tomorrow too total town transaction transfer travel tuesday two type u uid under unit until up upi update updated url us
use used user valid value vendor verify version very via view village visit w want ward was water way we website wednesday
week welcome well were west what when where which while who whom why wife will wise wish with within witness without word work
working world would write wrong x y year years yes yesterday yet you young your yours yourself z zip zone
aap aaj aakhir aana aaya aayi aaye ab abhi accha achha aise aisa apna apne apni aur baar baat baad badi bada badhiya bahar
bahut bana banao banwa banda bata batao bataya band bas baje beta beti bhaiya bhaiyya bhi bhej bhejo bhejna bina bol bola
bolna bolo bolta chahiye chalu chalo chori chutti dal dala daal de dedo dena di didi diya diye do dost dono doosra dukaan
dukan ek gaya gayi gaye gaon gali ghar ghari galat hai hain hamara hamare hamari ho hoga hona hota hoti hu hua hui hoon hum
inka inko is isko iska iski ise isme jab jaldi jana jata jao ji jila jo ka kab kabhi kaha kahan kaise kaisa kal kam kar kara
karna karne karke karo karta karte karu karun kaun kaunsa kaunsi khata ki kisi kitna kitne kitni ko koi kon kaam krna krdo kuch
kya kyu kyun kyunki lag le lena liya liye likh likho likha likhna lo log maa mai main makan malik man mangta mat matlab me
mein mera mere meri mil mila milega mujhe mujhko naam nahi nahin nai naya nayi ne niwasi pata paisa paise par pas pass pati
patni pe pehle phir fir pita pitaji post raha rahe rahi rehta rehte rha rhe rhi sab sabhi sahi sakta sakte samajh se shaadi
shadi shri shree shrimati sirf smt tak tha thane the theek thi thik to toh tum tumhara tu uska uske uski usko usne unka unko
unhone wala wale wali wapas woh wo ya yaar yaha yahan ye yeh zaruri chacha chachi mama mami nana nani dada dadi dadaji bhabhi bhai
behen behan bahan jiju sasur saas bacha bache bachhe
alag purana purani pura poora chota chhota kharab spelling suggest rakhna rakhe rakho bolte kehte milte karwana karwani karwao lagta lagti
paas saath sath sath wahan idhar udhar zyada bahot thoda jaisa jaise waise agar lekin magar kyuki aadha dusra teesra
explain compare translate summarise summarize organise organize list rewrite draft improve tell ask remind invite meet reply
respond thank wish prepare create turn convert fix correct sort plan book order cancel track find suggest describe review
collect receive sell visit read listen look remember forget mention note ensure confirm attach attached enclosed kindly
respected honourable honorable sub re fwd cc bcc attn encl yours truly cheers love best warm kind many
passenger witness designation fitter clerk
army navy constitution supreme senate
test submit download upload demo world default untitled unknown none null true false string number boolean authors contributors
mrp sku gps atm neft rtgs imps emi fd rd tds itr cibil sip ipo gdp mba bca mca btech ceo cto hr it ups usb sms pdf csv json sql api
indian hindu muslim christian sikh punjabi bengali marathi gujarati hindi tamil telugu urdu sanskrit nepali
diwali holi eid christmas navratri pongal onam durga-puja ramadan dussehra

ahmedabad agra ajmer aligarh allahabad amritsar andhra andheri assam aurangabad bangalore bareilly baroda bengaluru bengal
bhopal bhubaneswar bihar bombay calcutta chandigarh chennai chhattisgarh cochin coimbatore dehradun dhanbad faridabad ghaziabad goa
gorakhpur gujarat gurgaon gurugram guwahati gwalior haryana himachal howrah hubli hyderabad indore jabalpur jaipur jalandhar
jammu jamshedpur jharkhand jodhpur kanpur karnataka kashmir kerala kochi kolkata kota kozhikode lucknow ludhiana madhya
madras madurai maharashtra manali mangalore manipur mathura meerut meghalaya mizoram moradabad mumbai mysore mysuru nagaland nagpur
nashik noida odisha orissa patna pradesh pondicherry puducherry pune punjab raipur rajasthan rajkot ranchi salem shimla
siliguri srinagar sikkim surat tamil nadu telangana thane tripura trivandrum udaipur ujjain uttar uttarakhand vadodara varanasi
vijayawada visakhapatnam vizag
airtel amazon apple axis canara dropbox facebook flipkart github hdfc icici idbi instagram jio kyc linkedin microsoft
paytm phonepe rbi sbi sebi swiggy telegram twitter uber ola uidai vodafone whatsapp youtube zomato zoho
`;

/** A name followed by one of these is a place, a firm or an institution. */
const PLACE_OR_FIRM = `
terminus comics shirts suits suit talc sale ghee mixer masala
nagar road marg chowk colony vihar street lane bagh park place salai avenue circle layout enclave puram pur ganj gate
garden gardens market mandir temple masjid church gurudwara dargah ghat bazar bazaar mandi mahal palace fort stadium
maidan ground airport station metro junction bridge flyover setu dam river lake hills hill beach island hospital clinic
diagnostics labs laboratories pharma pathlabs university college vidyalaya school institute academy foundation trust
library museum planetarium bhavan bhawan hall auditorium bank finance insurance motors steel cement industries
enterprises traders textiles jewellers sweets stores store mart electronics mobiles power ports group ltd limited pvt inc
company corporation associates brothers sons builders developers constructions agency agencies communications consultancy
restaurant hotel dhaba bakery tower towers apartment apartments residency heights complex society chawl village nagari wada
yojana scheme mission award trophy cup stotra chalisa katha puran purana jayanti purnima effect theorem chaturthi puja pooja
aarti bhagwan maharaj dev ji-temple bhandar mishthan bhojnalaya dairy caterers opticals pharmacy chemist chemists series film movie album song pro max plus note galaxy edition express ayog aayog nivas
`;

/** A name right after one of these is a god, a saint or a fixed phrase. */
const HOLY = `lord goddess god gods bhagwan bhagavan swami sant saint sri mata devta deity jai jay hey emperor king queen maharaja
maharana prophet guru chhatrapati rishi raja rani`;

/** People in the news, in history and on film. Left alone unless the text itself points at a private person. */
const PUBLIC_FIGURES = `
mahatma gandhi|mohandas gandhi|indira gandhi|rajiv gandhi|sonia gandhi|rahul gandhi|priyanka gandhi|sanjay gandhi
jawaharlal nehru|lal bahadur shastri|subhas chandra bose|subhash chandra bose|bhagat singh|chandrashekhar azad|sardar patel
vallabhbhai patel|br ambedkar|b r ambedkar|bhimrao ambedkar|babasaheb ambedkar|rabindranath tagore|swami vivekananda|sarojini naidu
bal gangadhar tilak|lala lajpat rai|gopal krishna gokhale|dadabhai naoroji|rani lakshmibai|mangal pandey|sukhdev|rajguru
maulana azad|abul kalam azad|apj abdul kalam|a p j abdul kalam|abdul kalam|rajendra prasad|sarvepalli radhakrishnan
pratibha patil|ram nath kovind|droupadi murmu|narendra modi|atal bihari vajpayee|manmohan singh|amit shah|yogi adityanath
arvind kejriwal|mamata banerjee|nitish kumar|lalu prasad yadav|lalu yadav|akhilesh yadav|mulayam singh yadav|nirmala sitharaman
rajnath singh|nitin gadkari|sushma swaraj|arun jaitley|shashi tharoor|uddhav thackeray|bal thackeray|sharad pawar|jayalalithaa
m karunanidhi|mk stalin|m k stalin|chandrababu naidu|jagan mohan reddy|morarji desai|charan singh|v p singh|vp singh|deve gowda
narasimha rao|p v narasimha rao|savarkar|jyotirao phule|jyotiba phule|savitribai phule|raja ram mohan roy|ishwar chandra vidyasagar
shivaji maharaj|chhatrapati shivaji|maharana pratap|tipu sultan|akbar|chandragupta maurya|chanakya|samudragupta|harshavardhana|shah jahan|aurangzeb|ashoka|babur|humayun|jahangir
cv raman|c v raman|srinivasa ramanujan|homi bhabha|vikram sarabhai|jagadish chandra bose|satyendra nath bose|kalpana chawla
sunita williams|har gobind khorana|amartya sen|abhijit banerjee|kailash satyarthi|verghese kurien|ms swaminathan|m s swaminathan
premchand|munshi premchand|mirza ghalib|kabir das|tulsidas|surdas|mirabai|kalidas|harivansh rai bachchan|ramdhari singh dinkar
mahadevi verma|suryakant tripathi nirala|jaishankar prasad|subhadra kumari chauhan|rk narayan|r k narayan|arundhati roy
chetan bhagat|ruskin bond|salman rushdie|vikram seth|jhumpa lahiri|satyajit ray|raj kapoor|dev anand|dilip kumar|guru dutt
amitabh bachchan|abhishek bachchan|aishwarya rai|shah rukh khan|shahrukh khan|salman khan|aamir khan|saif ali khan|hrithik roshan
akshay kumar|ajay devgn|ranveer singh|ranbir kapoor|deepika padukone|alia bhatt|kareena kapoor|katrina kaif|priyanka chopra
kangana ranaut|anushka sharma|vidya balan|madhuri dixit|sridevi|rekha|hema malini|rajesh khanna|dharmendra|sunny deol|irrfan khan
nawazuddin siddiqui|rajinikanth|kamal haasan|chiranjeevi|allu arjun|ram charan|mohanlal|mammootty|sanjay dutt|sunil dutt|govinda
lata mangeshkar|asha bhosle|kishore kumar|mohammed rafi|mukesh ambani|anil ambani|nita ambani|isha ambani|ar rahman|a r rahman
arijit singh|sonu nigam|shreya ghoshal|kumar sanu|udit narayan|jagjit singh|ravi shankar|zakir hussain|bhimsen joshi|gulzar
javed akhtar|karan johar|sanjay leela bhansali|rajkumar hirani|anurag kashyap|kapil sharma|sachin tendulkar|virat kohli|ms dhoni
m s dhoni|mahendra singh dhoni|rohit sharma|sourav ganguly|rahul dravid|anil kumble|virender sehwag|yuvraj singh|kapil dev
sunil gavaskar|ravi shastri|jasprit bumrah|hardik pandya|ravindra jadeja|shubman gill|kl rahul|k l rahul|rishabh pant
harbhajan singh|zaheer khan|shikhar dhawan|ravichandran ashwin|gautam gambhir|smriti mandhana|mithali raj|jhulan goswami
harmanpreet kaur|ricky ponting|brian lara|shane warne|milkha singh|pt usha|p t usha|mary kom|pv sindhu|p v sindhu|saina nehwal
sania mirza|neeraj chopra|abhinav bindra|viswanathan anand|leander paes|dhyan chand|major dhyan chand|sunil chhetri|bajrang punia
ratan tata|jrd tata|jamsetji tata|dhirubhai ambani|gautam adani|azim premji|narayana murthy|sudha murty|kumar mangalam birla
ghanshyam das birla|adi godrej|anand mahindra|lakshmi mittal|sundar pichai|satya nadella|raghuram rajan|urjit patel|byju raveendran
baba ramdev|sri sri ravi shankar|sadhguru|mother teresa|sai baba|guru nanak|guru gobind singh|gautam buddha|gautama buddha
mahavir|elon musk|bill gates|steve jobs|mark zuckerberg|jeff bezos|donald trump|joe biden|barack obama|vladimir putin
einstein|newton|shakespeare|darwin|napoleon|hitler|lincoln|mandela|picasso|mozart|beethoven|edison|tesla|galileo|cleopatra|cinderella|albert einstein|isaac newton|charles darwin|marie curie|william shakespeare|nelson mandela|martin luther king|abraham lincoln
adolf hitler|napoleon bonaparte|lionel messi|cristiano ronaldo|harry potter|sherlock holmes|kabir singh|munna bhai|chacha chaudhary
ram sita|radha krishna|shiv parvati|ram lakshman|krishna arjun|lakshmi narayan temple
`;

/** The same idea in Devanagari. Given names first, then the ones that are ordinary words too. */
const DEVA_FIRST_NAMES = `
अंकित अंकिता अंजलि अंजू अंशु अंशुल अकबर अखिल अखिलेश अजय अजीत अतुल अदिति अनन्या अनिता अनिल अनीता अनुज अनुपम अनुपमा अनुराग अनुराधा अनूप
अब्दुल अभय अभिजीत अभिनव अभिषेक अमन अमरजीत अमित अमीना अमृता अयान अरविंद अरविन्द अरुण अरुणा अर्चना अर्जुन अर्पित अलका अली अविनाश अशोक
अश्विनी असलम अहमद आकांक्षा आकाश आदित्य आनंदी आयशा आयुष आयुषी आरव आरिफ आरुषि आलोक आशीष आशुतोष आसिफ इंदिरा इंदु इकबाल इमरान इरफान इशिता ईशा
उमेश उर्मिला उषा एकता ओमप्रकाश कंचन कपिल कबीर कमला कमलेश करीना करीम कल्पना कविता कांता कांति कार्तिक काव्या किशोर कुणाल कुलदीप कुसुम कृष्णा
केशव कैलाश कौशल कौशल्या खालिद खुशबू गंगाराम गजेंद्र गणेश गायत्री गिरीश गीता गीतांजलि गुरप्रीत गुरमीत गोपाल गोविंद गौतम गौरव घनश्याम चंदन चंद्रकांत
चंद्रप्रकाश चंद्रशेखर चिराग चेतन जगदीश जगन्नाथ जसप्रीत जावेद जितेंद्र जितेन्द्र जुनैद जैनब तनु तनुजा तनिष्का तन्वी तरुण तुषार दयाराम मोहनलाल आराध्या अद्विक अथर्व विहान सान्वी अनाया दिनेश दिलीप दिव्या दीपा
दीपाली दीपिका दीप्ति दुर्गेश देवकी देवेंद्र देवेन्द्र धर्मेंद्र धर्मेन्द्र धीरज ध्रुव नंदिनी नंदलाल नंदकिशोर नगमा नरेंद्र नरेन्द्र नरेश नवीन नसरीन नसीम नाजिया निकिता निखिल
नितिन नितेश निधि निर्मला निशा निशांत नीतू नीता नीरज नीरजा नीलम नीलेश नेहा पंकज परमजीत पल्लवी पवन पायल पारुल पीयूष पुष्पेंद्र पूजा पूनम प्रकाशचंद्र प्रतीक प्रदीप
प्रमिला प्रमोद प्रवीण प्रशांत प्रियंका प्रिया प्रीति फरहान फरीदा फातिमा फिरोज फिरोज़ बबीता बलराम बलवंत बाबूराम बाबूलाल बिंदु बिमला बृजेश भगवती भरत भारती भावना भूपेंद्र
भूपेन्द्र मंजू मंजुला मदन मधु मनीष मनीषा मनोज मनोहर ममता महेंद्र महेन्द्र महेश माधव माधुरी मालती मीना मीनाक्षी मीनू मीरा मुकेश मुन्नी मुरली मुरारी मुस्कान मोनिका मोहन
मोहम्मद मुहम्मद मोहित यश यशवंत यशोदा यूसुफ योगेंद्र योगेश रंजना रंजीत रघुवीर रजनी रजनीश रणजीत रमा रमेश रवि रविंद्र रवीना रवींद्र रवीन्द्र रश्मि राकेश राखी राघव राजकुमार
राजकुमारी राजीव राजू राजेंद्र राजेन्द्र राजेश राधिका रामकिशोर रामचंद्र रामनाथ रामलाल रामस्वरूप राहुल रिंकू रितिका रितु रितेश रीता रीना रुखसाना रुबीना रेखा रेणु रेनू रेशमा
रोशनी रोहित लक्ष्मण लक्ष्मीनारायण ललित ललिता लीला लोकेश वंदना वरुण वसीम विकास विक्रम विजयलक्ष्मी विद्या विनय विनीत विनीता विनोद विपिन विमला विमलेश विवेक विशाल विष्णु
वीणा वीरेंद्र वीरेन्द्र वैभव वैशाली शंकर शकील शकुंतला शबनम शबाना शहनाज शालिनी शाहिद शाहीन शिखा शिल्पा शिवम शिवानी शीतल शीला शुभम शैलेंद्र शैलेश शोभा श्यामलाल श्यामसुंदर
श्रवण श्रुति श्रेया श्वेता संगीता संजना संजय संजीव संतोष संदीप सचिन सतीश सत्येंद्र सपना सबीना समीर सरला सरिता सरोज सरोजिनी सलमा सलमान सलीम सविता सावित्री साक्षी साजिद सिद्धार्थ
सिमरन सीता सीताराम सुधा सुधीर सुनंदा सुनील सुनीता सुभाष सुमन सुमित सुमित्रा सुरेंद्र सुरेन्द्र सुरेश सुलोचना सुशील सुशीला सुषमा सूर्यकांत सोनम सोनिया सोनी सोनू सोहन सौरभ स्नेहा
स्मिता स्वाति हनीफ हरभजन हरप्रीत हरिओम हरिराम हरिश्चंद्र हरीश हसन हिमांशु हिमानी हीरालाल हुसैन हेमंत हेमलता हेमा ज्ञानेंद्र ज्योत्सना त्रिलोक
जॉन जोसेफ थॉमस मैरी डेविड पीटर पारस गोविन्द अरविंदर मनप्रीत हरजीत सुखविंदर बलविंदर जसविंदर दलजीत रुक्मिणी शांताबाई प्रह्लाद छोटेलाल मुन्नालाल श्यामू रामू
`;
const DEVA_WEAK_FIRST_NAMES = `
आनंद आनन्द आशा अमर अमृत अर्चना आरती उदय उमा ओम कमल करण करुणा कामना कालू किरण कीर्ति कृष्ण कृष्णा कंचन कल्पना कविता कुसुम खुशी गंगा गणेश गीता गुड्डू गुड़िया
गोपाल गौरी चंदा चंद्र चांद छाया छोटू जय जया जीवन ज्योति तारा तुलसी दीप दीपक दुर्गा देव धर्म नंदा नीति निर्मल नूर पप्पू परी पिंकी पूजा पूर्णिमा प्रकाश प्रगति प्रभा
प्रभात प्रीत प्रेम पुष्पा बबलू भक्ति भारत भारती भावना मंगल मणि ममता महिमा मान माया मुक्ता मुन्ना मुस्कान मोती मोहन यमुना यश रतन राजा राज राधा राम रानी रूप रोशन रोहिणी लक्ष्मी
लता लाल वर्षा वाणी विकास विजय विद्या वीर शक्ति शरद शांति शिव शीतल शोभा श्याम श्रद्धा संध्या सती सत्य सपना समर सरस्वती सरोज सागर साधना सावित्री सीता सीमा सुंदर सुधा सुमन सूरज सूर्य
सोना सोनी स्वाति हरि हीरा राखी नवीन विनय विवेक विशाल संतोष आकाश कार्तिक अनुराग निधि ललित अमन एकता गौरव साक्षी अनुपम अखिल अतुल रश्मि मदन कौशल भरत अर्जुन चंदन अली पार्वती पारस संगीता स्नेहा मधु रेखा शंकर विष्णु निशा
`;
const DEVA_SURNAMES = `
अंसारी अग्रवाल अग्निहोत्री अरोड़ा अवस्थी अहमद अली आचार्य आर्य ओझा कपूर कश्यप कुमार कुमारी कुलकर्णी कुशवाहा कुरैशी कौर खंडेलवाल खत्री खन्ना खान खातून गर्ग गहलोत गुप्ता गुर्जर गोयल
गोस्वामी गौड़ गौतम घोष चंद चंद्रा चतुर्वेदी चटर्जी चव्हाण चावला चोपड़ा चौधरी चौबे चौरसिया चौहान जाट जाटव जाधव जायसवाल जैन जोशी झा ठाकुर डोगरा तिवारी तोमर त्यागी त्रिपाठी
त्रिवेदी दत्त दत्ता दास दीक्षित दुबे देव देवी देशपांडे देशमुख देसाई द्विवेदी धवन नागर नाथ नायक नायर निगम नेगी पंडित पंत पटेल पठान पवार परमार परिहार पांडे पाण्डेय पांडेय पाटिल पाठक
पाल पासवान पुरोहित प्रजापति प्रजापत प्रसाद बंसल बघेल बनर्जी बानो बिष्ट बेगम बैरागी भंडारी भट्ट भटनागर भदौरिया भाटिया भारद्वाज भार्गव मंडल महतो महाजन मलिक मल्होत्रा माथुर मालवीय
मिश्र मिश्रा मीणा मुखर्जी मेहता मेहरा मेघवाल मौर्य यादव रस्तोगी राजपूत राजपुरोहित राठौड़ राठौर राणा राव रावत राय रेड्डी लाल वर्मा वाल्मीकि विश्वकर्मा व्यास शर्मा शास्त्री शाह शुक्ल शुक्ला शेख
शेखावत श्रीवास्तव सक्सेना सहाय साहू सिंह सिन्हा सिद्दीकी सेठी सेन सैनी सैयद सोनी सोलंकी सोनकर स्वामी हुसैन योगी कुम्हार निषाद केवट बाबू बाई डिसूजा थॉमस मैथ्यू गांधी टाटा
`;
const DEVA_WEAK_SURNAMES = `देव दास नाथ नायक पाल राय लाल स्वामी चंद सोनी योगी बाबू बाई पंडित सेन मान शाह खान राणा गांधी टाटा कुम्हार केवट नागर प्रसाद`;
const DEVA_STOP_WORDS = `इंग्लैंड कनाडा ऑस्ट्रेलिया अमेरिका जर्मनी फ्रांस इटली जापान नेपाल भूटान बांग्लादेश पाकिस्तान सिंगापुर मलेशिया थाईलैंड दुबई कतर कुवैत ओमान सऊदी यूरोप अफ्रीका रूस यूक्रेन लंदन बदल बदला बदलता बदलती बदलें बदलना सकते सकता सकती जाता जाती जाते जाएगा रखा रखें रखना रखी हटा हटाएं दर्शाता दर्शाया अमान्य मान्य आवश्यक ज़रूरी जरूरी होना मान लिखो लिखें लिखना लिखकर सोचो सुझाओ सुझाव चुनें चुनो ढूँढें ढूंढो नीचे ऊपर खाली अज्ञात उपलब्ध 
अंग्रेजी अगर अच्छा अध्यापक अध्यापिका अपना अपनी अपने अब अभी आज आधार आप आपका आपकी आपके आयु आवेदन आवेदक इस इसका इसकी इसके इसमें इसे ईमेल उनका उनकी उनके उन्हें उम्र उस उसका
उसकी उसके उसने उसे एक एवं ऐसे ओटीपी और कक्षा कब कर करना करने करें करो कल कहा कहां का कार्ड कार्यालय कि किया किराया किरायेदार किस किसी की कुछ कृपया के को कोई कौन क्या क्यों खाता गई गए गया गली
गांव ग्राम घर चाहता चाहती चाहिए जन्म जब जगह जानकारी जिला जी जो डाकघर डॉ डॉक्टर तक तथा तहसील तो था थाना थी थे दर्ज दिन दिनांक दिया दी दुकान दें दो दोस्त द्वारा धन्यवाद नंबर नया नहीं नाम
निवास निवासी निवेदन ने पता पति पत्नी पत्र पर पास पिता पिताजी पिन पुत्र पुत्री पुलिस पैन पोस्ट प्रधानाचार्य प्रबंधक प्रभारी प्रार्थी प्रिय फिर फोन बंद बच्चे बताइए बताएं बताओ बदलना बहन बहू बेटा
बेटी बेटे बैंक बोल भवदीय भाई भी भेज मकान महोदय महोदया मां माता मालिक मित्र में मुझे मेरा मेरी मेरे मैं मैंने मोबाइल यदि यह यहां या यूपीआई ये रहा रही रहे राज्य राशि रिपोर्ट रुपये लिए लिखा
लिखिए लिखें लिखो लिख ले वह वाला वाली वाले विषय वे शाखा शुल्क श्री श्रीमती श्रीमान संख्या संपर्क सहायता सर सहेली साथ साहब सुश्री से सेवा सेवामें स्व हम हमारा हमारी हमारे हस्ताक्षर हुआ हुई हुए है हैं हो होगा
होता हूं हूँ मरीज रोगी ग्राहक शिकायत सूचित अंक वर वधू सभी सब पहले बाद सही गलत मूल पूरा पूरी वर्तमान मुख्य सीधा नये नए पुराना पुरानी बजाय इन उन जिस सिर्फ केवल बहुत कई दूसरा दूसरी लोग जाति समाज परिवार तिथि पेंशन राशन बिजली
`;
const DEVA_PLACE_OR_FIRM = `नगर मार्ग रोड चौक कॉलोनी विहार गली बाग मैदान पार्क मंदिर महल स्टेशन अस्पताल विद्यालय विश्वविद्यालय कॉलेज स्कूल बैंक कंपनी
लिमिटेड योजना भंडार भोजनालय जयंती चालीसा कथा घाट बाजार मंडी भवन सेतु नदी अपार्टमेंट टॉवर सोसायटी पुरस्कार मोटर्स सीमेंट मोहल्ला गंज पुरम किला द्वार`;
const DEVA_HOLY = `भगवान प्रभु देवता ईश्वर मां माता स्वामी संत सम्राट राजा महाराजा गुरु जय महात्मा सरदार छत्रपति महाराणा मुंशी`;
const DEVA_PUBLIC_FIGURES = `
भीमराव अंबेडकर|भीमराव आंबेडकर|
महात्मा गांधी|इंदिरा गांधी|राजीव गांधी|सोनिया गांधी|राहुल गांधी|जवाहरलाल नेहरू|सरदार पटेल|सरदार वल्लभभाई पटेल|सुभाष चंद्र बोस|भगत सिंह|चंद्रशेखर आजाद
लाल बहादुर शास्त्री|भीमराव अंबेडकर|नरेंद्र मोदी|अटल बिहारी वाजपेयी|मनमोहन सिंह|अमित शाह|योगी आदित्यनाथ|ममता बनर्जी|नीतीश कुमार|लालू प्रसाद यादव
रवींद्रनाथ टैगोर|स्वामी विवेकानंद|सरोजिनी नायडू|प्रेमचंद|मुंशी प्रेमचंद|कबीर दास|कबीर|तुलसीदास|सूरदास|मीराबाई|कालिदास|हरिवंश राय बच्चन|महादेवी वर्मा
अमिताभ बच्चन|शाहरुख खान|सलमान खान|आमिर खान|लता मंगेशकर|आशा भोसले|किशोर कुमार|मोहम्मद रफी|सचिन तेंदुलकर|विराट कोहली|रोहित शर्मा|महेंद्र सिंह धोनी
कपिल देव|नीरज चोपड़ा|अब्दुल कलाम|एपीजे अब्दुल कलाम|सी वी रमन|कल्पना चावला|रतन टाटा|मुकेश अंबानी|गौतम अडानी|महाराणा प्रताप|रानी लक्ष्मीबाई|गौतम बुद्ध|अकबर|अशोक|गुरु नानक
अकबर बीरबल|राम सीता|राधा कृष्ण|शिव पार्वती|राम लक्ष्मण
`;

/** One word is enough to mean the famous one, when the text is about history, poetry, sport or film. */
const FAMOUS_ALONE = `gitanjali|hamid|savitri|हामिद|सावित्री|kabir|rahim|meera|mira|meerabai|tulsidas|surdas|lakshman|laxman|bharat|arjun|arjuna|bhima|bheem|nakul|sahadev|sahdev|urmila|shabari|sita|radha|krishna|mandodari
subhadra|ahilya|rohit|kohli|dravid|sehwag|gavaskar|kapil|yuvraj|shubman|rishabh|shreyas|siraj|shami|kishore|rafi|arijit|shreya|sonu|ranbir|ranveer|deepika|alia|kareena|katrina|priyanka|anushka|aishwarya
madhuri|kajol|akshay|govinda|sunny|varun|tiger|kartik|vicky|prabhas|allu|rajini|vijay|modi|gandhi|nehru|patel|bose|azad|shivaji|ashoka|akbar|birbal|humayun|aurangzeb|jahangir|babur|nanak|mahavira|vivekanand
लक्ष्मण|भरत|मीरा|कबीर|नकुल|सहदेव|उर्मिला|सुभद्रा|रोहित|कोहली|कपिल|युवराज|सलमान|शाहरुख|आमिर|कैटरीना|करीना|माधुरी|अक्षय|मोदी|गांधी|पटेल|बोस|आजाद|नानक|अंगद|जानकी`;
/** Hindi words that are names and also everyday words. */
const DEVA_WORDY = `बालचंद्र लिली नायरा दिशा भूमिका मानव रक्षा सिद्धांत विधि ऋतु प्रतीक सीमा अनामिका ध्रुव अंकित रवि डिंपल चित्र आकृति संकेत समीक्षा बिंदु प्रतीक्षा विधि श्रवण प्रवेश प्रतीक अर्जित रोशनी सारा किशोर लाभ विश्वास वसंत आदर्श ऋतु बेबी हुकुम दावा स्वरूप संस्कृति पवन नमन विक्रम रुचि कुशल राहत प्रमोद वैभव पंखुड़ी मनोहर राजकुमार राजकुमारी स्वप्निल किशोरी जगत मंशा अक्षय चंचल
दर्शन दर्शना पलक कांति प्रतिमा विहान भूरी रजत मौसमी चेतना गीतिका कोमल संगम सावन सपना सृष्टि साक्षी सिद्धि सुगंधा सज्जन हर्ष स्नेह खुशबू चमेली केसर कमला जमुना नवाज गुलशन गुलाम उत्कर्ष उज्ज्वल गरिमा प्रज्ञा प्रतिभा प्रणव मिलन रसिका शुभ्रा शीतला सुरभि वसुधा वसुंधरा विराट विलास विनायक वेद व्योम शमा नूतन निसार नगीना
माणिक मयूर मुकुल रौनक रंजन यशस्वी अर्पण अनुजा अपूर्वा आरुष मीनल शरीफ शहजाद सरताज स्वप्न सुबोध विपुल विभा सुलेख विनय विजय अजय दीपक ज्योति किरण आशा पूजा आरती कविता सुमन संध्या निशा उषा खुशी मुस्कान संतोष आनंद अमित`;
/** Everyday Hindi words whose Latin spelling happens to look like a name. */
const DEVA_NOT_A_NAME = `करता करती सर्वर कारण आयत चयन घड़ी बिना होती होता बल्कि पंक्ति ताकि पावर पॉवर लिया यादें जाना सारांश मौसम कटा भर धन लंबा मिली पालन चुका खाना चला चली क़तार कतार कटर नीला बैग चुनी पाना छोड़ें अवतार डायल आलेख माना ढाल पढ़ी छिपा गाड़ी प्रणाली क़दम कदम जानी ब्रिज कोना चंद्रमा कुत्ते आरोही पठन यात्री कर्मी इनका पतों भार दवा खड़े चिंता माँगी मांगी कोटा
विद्युत बूटर मटन पत्ती राइस बाईस पट्टी कूलर बैठे मौलिक मारता सुनी पहन नन्हे अधिकारी मिमी गोले मना किसान पालक समृद्ध समानता करी गहन गोला जानना तेवर जाली ताला नगर दादी देवर भानजा गुज़र घटक प्रदीप्ति पैक टूटी सज्जा सूजन क़तर पूर्वी बनानी बारीक पड़ा शीशा परिधि नाना नानी तना तला कथा सूखी गड्डी टीटी माला पत्तों पूर्ति पुजारी धनुष मारते सम्राट
पाती चुननी आयन भट्ठी बढ़े भँवर गुहा कद्दू कैमल धारा बोलर सेतु गाजर छल्ला टक्कर कमान सलाम प्रामाणिक लोहे लाली प्रत्यक्ष घातक कमाल भरती कांसे अंकन तलवार गमी साते टिक्का कस्बे वकील अनजाना तोता बापू बाबा मोज़े सृजन हज़म सजा सज़ा चाची चाचा मामा मामी बादल बिजली पानी रानी कहानी दिवाली होली राखी मेला थाली साड़ी चादर मसाला हलवा पुलाव समोसा`;
const DEVA_RARELY_A_PERSON = `भारत गंगा यमुना सूर्य प्रकाश विकास शांति शक्ति सत्य धर्म भक्ति प्रेम जीवन प्रगति नीति देव दीप मान मणि रूप राज राजा रानी वीर सागर विद्या भावना साधना कल्पना कामना प्रभात सोना हीरा मोती तारा ओम वर्षा शरद अमर अमृत`;

const phrases = (s: string): string[] => s.trim().split(/[|\n]/).map((p) => p.trim()).filter(Boolean);

const weakFirst = new Set([...keys(WEAK_FIRST_NAMES, ENGLISH_WORD_NAMES, MORE_WEAK_FIRST_NAMES), ...deva(DEVA_WEAK_FIRST_NAMES, MORE_DEVA_WEAK_FIRST_NAMES, DEVA_WORDY)]);
const rarelyPerson = new Set([...keys(RARELY_A_PERSON, ENGLISH_WORD_NAMES), ...deva(DEVA_RARELY_A_PERSON)]);
const weakLast = new Set([...keys(WEAK_SURNAMES, ENGLISH_WORD_SURNAMES), ...deva(DEVA_WEAK_SURNAMES, 'कदम काले माने सेठ वैद्य विश्वास पाठक मंडल सरकार टेलर पुरोहित व्यास भगत मित्रा प्रधान साव साध गिरि')]);
const first = new Set([...keys(FIRST_NAMES, REGIONAL_FIRST_NAMES, MORE_FIRST_NAMES), ...deva(DEVA_FIRST_NAMES, REGIONAL_DEVA_FIRST_NAMES, MORE_DEVA_FIRST_NAMES), ...weakFirst]);
const devaNotName = deva(DEVA_NOT_A_NAME);
const last = new Set([...keys(SURNAMES, REGIONAL_SURNAMES, MORE_SURNAMES), ...deva(DEVA_SURNAMES, REGIONAL_DEVA_SURNAMES, MORE_DEVA_SURNAMES), ...weakLast]);
const lowerWords = keys(LOWER_CASE_WORDS);
const brands = keys(BRANDS);
const stop = mixed(STOP_WORDS, DEVA_STOP_WORDS, MORE_STOP_WORDS, MORE_DEVA_STOP_WORDS);
const placeOrFirm = mixed(PLACE_OR_FIRM, DEVA_PLACE_OR_FIRM, MORE_PLACES_AND_FIRMS, MORE_DEVA_PLACES_AND_FIRMS);
const holy = mixed(HOLY, DEVA_HOLY);

const folded = (lower: string): string => (DEVANAGARI.test(lower) ? devaKey(lower) : lower);
export const isStop = (lower: string): boolean => stop.has(folded(lower));
export const isPlaceOrFirm = (lower: string): boolean => placeOrFirm.has(folded(lower));
export const isHoly = (lower: string): boolean => holy.has(folded(lower));
/** Takes a `wordKey`. 2: a clear name. 1: a name that is also an ordinary word. 0: not in the list. */
/** Endings that only names have, on folded keys: Harsimranpreet, Kulvinder, Rameshbhai, Ashokkumar, Lalrinpuia. */
const FIRST_ENDING = /^(?!mumbai)(?:[a-z]{3,}(?:prit|jit|vinder|jinder|bai|kumar|nat[ah]n|svami|murti|endra|eshvar|jyoti|kuti|gauda|puia|liana|mavia|zuala|tluanga)|[a-z]{4,}(?:lal|ben|prasad|das|rao|dip)|[\u0900-\u097f]{2,}(?:प्रीत|विंदर|जिंदर|कुमार|कुमारी|प्रसाद|नारायण|भाई|बेन|ेंद्र|ेन्द्र|ेश्वर))$/;
const LAST_ENDING = /^(?:[a-z]{3,}(?:vala|ongbam|angbam|engbam|ungbam|khongjam|pali|garu)|[\u0900-\u097f]{2,}वाला)$/;

export const firstNameLevel = (k: string): 0 | 1 | 2 => {
  return weakFirst.has(k) ? 1 : first.has(k) ? 2 : FIRST_ENDING.test(k) ? (/^[a-z]/.test(k) ? 2 : 1) : 0;
};
export const surnameLevel = (k: string): 0 | 1 | 2 => {
  return weakLast.has(k) ? 1 : last.has(k) ? 2 : LAST_ENDING.test(k) ? 1 : 0;
};

export const isRarelyPerson = (k: string): boolean => rarelyPerson.has(k);

/** Public figures as word keys joined by spaces, grouped by first word for quick lookup. */
export const publicFigures: Map<string, string[][]> = new Map();
for (const phrase of [PUBLIC_FIGURES, MORE_PUBLIC_FIGURES, FAMOUS_ALONE, DEVA_PUBLIC_FIGURES, MORE_DEVA_PUBLIC_FIGURES, MORE_FIGURES, MORE_DEVA_FIGURES].flatMap(phrases)) {
  const parts = phrase.split(' ').map(lookup);
  const group = publicFigures.get(parts[0]!) ?? [];
  group.push(parts);
  publicFigures.set(parts[0]!, group);
}
export const wordKey = lookup;

/** Famous people known by a first name that many others share. They only count as famous when the text fits. */
const clearFigures = new Set([...phrases(PUBLIC_FIGURES), ...phrases(DEVA_PUBLIC_FIGURES)].filter((p) => !p.includes(' ')).map(lookup));
export const isSharedFame = (k: string): boolean => first.has(k) && !clearFigures.has(k);

export const isBrand = (k: string): boolean => brands.has(k);
/** In lower case, or in Hindi, this is more often an ordinary word than a name. */
export const isWordy = (k: string): boolean => weakFirst.has(k) || lowerWords.has(k);

const CONSONANTS: Record<string, string> = Object.fromEntries(
  'क:k ख:kh ग:g घ:gh ङ:n च:ch छ:chh ज:j झ:jh ञ:n ट:t ठ:th ड:d ढ:dh ण:n त:t थ:th द:d ध:dh न:n प:p फ:f ब:b भ:bh म:m य:y र:r ल:l व:v श:sh ष:sh स:s ह:h ळ:l'
    .split(' ').map((p) => p.split(':') as [string, string]),
);
const VOWELS: Record<string, string> = Object.fromEntries(
  'अ:a आ:a इ:i ई:i उ:u ऊ:u ए:e ऐ:ai ओ:o औ:au ऋ:ri ऑ:o'.split(' ').map((p) => p.split(':') as [string, string]),
);
const SIGNS: Record<string, string> = {
  '\u093e': 'a', '\u093f': 'i', '\u0940': 'i', '\u0941': 'u', '\u0942': 'u', '\u0943': 'ri',
  '\u0947': 'e', '\u0948': 'ai', '\u094b': 'o', '\u094c': 'au', '\u0949': 'o',
};

/** Latin keys a Hindi word may match: with every inner "a" kept, and with the silent ones dropped. */
function romanise(word: string): string[] {
  const parts: { c: string; v: string }[] = [];
  const letters = [...devaKey(word)];
  for (let i = 0; i < letters.length; i++) {
    const ch = letters[i]!;
    if (CONSONANTS[ch]) {
      const sign = letters[i + 1] ?? '';
      if (sign === '\u094d') { parts.push({ c: CONSONANTS[ch], v: '' }); i++; }
      else if (SIGNS[sign]) { parts.push({ c: CONSONANTS[ch], v: SIGNS[sign] }); i++; }
      else parts.push({ c: CONSONANTS[ch], v: '*' });
    } else if (VOWELS[ch]) parts.push({ c: '', v: VOWELS[ch] });
    else if (ch === '\u0902') parts.push({ c: /^[पफबभम]/.test(letters[i + 1] ?? '') ? 'm' : 'n', v: '' });
    else return [];
  }
  const end = parts.at(-1);
  if (!end || parts.length < 2) return [];
  if (end.v === '*') end.v = '';
  const full = parts.map((p) => p.c + p.v.replace('*', 'a')).join('');
  for (let i = parts.length - 2; i > 0; i--) {
    if (parts[i]!.v === '*' && parts[i - 1]!.v && parts[i + 1]!.v) parts[i]!.v = '';
  }
  return [...new Set([key(full), key(parts.map((p) => p.c + p.v.replace('*', 'a')).join(''))])];
}

/** For a Hindi word that is not in the Hindi lists: does its Latin spelling look like a name? */
export function guessFromLatin(word: string): { first: boolean; last: boolean } {
  const spellings = DEVANAGARI.test(word) && !devaNotName.has(devaKey(word)) ? romanise(word).filter((k) => k.length >= 4) : [];
  return {
    first: spellings.some((k) => first.has(k) && !weakFirst.has(k) && !lowerWords.has(k)),
    last: spellings.some((k) => last.has(k) && !weakLast.has(k)),
  };
}
