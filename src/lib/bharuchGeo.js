// ============================================================
// Bharuch district geography
// ============================================================
// The samaj covers Bharuch district, Gujarat only, so district and state
// are fixed rather than asked for, and the village list is scoped per taluka.
//
// Source: Census of India 2011 village directory, Bharuch district (via
// census2011.co.in). Suffixes such as `Municipality`, `Census Town` and
// `Industrial Notified Area` have been stripped so members see plain place
// names. 660 places across 8 talukas.
//
// Netrang became a separate taluka after the 2011 census was taken; its
// villages are still listed here under Valia, which is where the census
// recorded them. Netrang itself appears in the Valia list.

export const FIXED_DISTRICT = 'Bharuch';
export const FIXED_STATE = 'Gujarat';

/** Talukas of Bharuch district, as recorded in the 2011 census. */
export const TALUKAS = [
  'Amod',
  'Ankleshwar',
  'Bharuch',
  'Hansot',
  'Jambusar',
  'Jhagadia',
  'Vagra',
  'Valia',
];

/** Villages and towns, keyed by taluka. */
export const VILLAGES_BY_TALUKA = {
  Amod: [
    'Achhod', 'Adwala', 'Ajamnagar', 'Amarpor Alias Simartha', 'Amod', 'Anor', 'Asnera',
    'Bhimpura', 'Bodka', 'Buva', 'Chaklad', 'Dadapor', 'Danda', 'Denva', 'Dora', 'Ghamnad',
    'Ikhar', 'Intola', 'Karena', 'Kerwada', 'Keshlu', 'Kobla', 'Kolavana', 'Kothi Vantarsa',
    'Kurchan', 'Machhasara', 'Malkinpura Alias Timbi', 'Mangrol', 'Manjola', 'Matar', 'Nahier',
    'Ninam', 'Ochhan', 'Pursa', 'Ranada', 'Ranipura', 'Rodh', 'Roza Tankariya', 'Samani',
    'Samiala', 'Sarbhan', 'Shrikothi', 'Sonama', 'Sudi', 'Sunthodra', 'Tanchha', 'Tegva',
    'Telod', 'Vadiya', 'Valipor', 'Vantarsa', 'Vasna', 'Vedcha',
  ],
  Ankleshwar: [
    'Adadara', 'Adol', 'Alonj', 'Amboli', 'Amrutpura', 'Andada', 'Anklesvar', 'Avadar',
    'Bakrol', 'Bhadi', 'Bhadkodara', 'Bharan', 'Boidara', 'Borbhatha', 'Borbhatha Bet',
    'Chhapra', 'Dadhal', 'Dhanturiya', 'Diva', 'Divi', 'Gadkhol', 'Hajat', 'Haripura', 'Jitali',
    'Kansiya', 'Kanwa', 'Kapodara', 'Kararvel', 'Karmali', 'Kharod', 'Kosamadi', 'Mandvabuzarg',
    'Matied', 'Motali', 'Motwan', 'Nangal', 'Naugama', 'Panoli', 'Pardi Idris', 'Pardi Mokha',
    'Piludara', 'Piprod', 'Piraman', 'Pungam', 'Ravidra', 'Sajod', 'Sakkarpor', 'Samor',
    'Sangpor', 'Sanjali', 'Sarangpore', 'Sarfuddin', 'Sarthan', 'Sisodara', 'Surwadi', 'Taria',
    'Telva', 'Uchhali', 'Umarwada', 'Utiyadara',
  ],
  Bharuch: [
    'Adol', 'Amdada', 'Amleshwar', 'Angareshwar', 'Asuria', 'Bambusar', 'Bhadbhut', 'Bharthana',
    'Bharuch', 'Bholav', 'Bhuva', 'Borbhatha Bet', 'Bori', 'Chavaj', 'Cholad', 'Dabhali',
    'Dahegam', 'Dashan', 'Dayadra', 'Derol', 'Detral', 'Eksal', 'Ghodi', 'Haldar', 'Haldarwa',
    'Hingalla', 'Hinglot', 'Jhadeshwar', 'Jhanghar', 'Jhanor', 'Kahan', 'Kamboli', 'Kanthariya',
    'Karela', 'Kargat', 'Karjan', 'Karmad', 'Karmali', 'Kasad', 'Kasva', 'Kavitha', 'Kelod',
    'Kesrol', 'Kishnad', 'Kothi', 'Kukarwada', 'Kurala', 'Kuvadar', 'Luwara', 'Mahegam',
    'Mahudhala', 'Maktampur', 'Manad', 'Manch', 'Mangleshwar', 'Manubar', 'Nabipur', 'Nand',
    'Nandelav', 'Navetha', 'Nikora', 'Osara', 'Padariya', 'Paguthan', 'Palej', 'Pariej',
    'Parkhet', 'Pipalia', 'Rahadpor', 'Samlod', 'Sankhvad', 'Sarnar', 'Segva', 'Shahpura',
    'Sherpura', 'Shuklatirth', 'Simalia', 'Sindhot', 'Sitpon', 'Tankariya', 'Tavara', 'Tham',
    'Thikaria', 'Tralsa', 'Tralsi', 'Umara', 'Umraj', 'Uparali', 'Vadadla', 'Vadva', 'Vagusana',
    'Vahalu', 'Vansi', 'Varedia', 'Verwada', 'Vesdada',
  ],
  Hansot: [
    'Alva', 'Ambheta', 'Amod', 'Aniyadara', 'Ankalva', 'Asarma', 'Asta', 'Badodara', 'Balota',
    'Bolav', 'Chhilodara', 'Dantrai', 'Dhamrad', 'Digas', 'Dungra', 'Ghodadara', 'Hansot',
    'Ilav', 'Jetpor', 'Kalam', 'Kantiyajal', 'Kathodara', 'Katpor', 'Kharach', 'Kudadara',
    'Malanpor', 'Mangrol', 'Mothiya', 'Obha', 'Pandavai', 'Panjroli', 'Pardi', 'Parvat',
    'Rayma', 'Rohid', 'Sahol', 'Samli', 'Sayan', 'Shera', 'Sunevkalla', 'Sunevkhurd', 'Utraj',
    'Vaghwan', 'Valner', 'Vamleshwar', 'Vansnoli',
  ],
  Jambusar: [
    'Amanpor Mota', 'Amanpor Nana', 'Anakhi', 'Asanvad', 'Asarsa', 'Aurangpor Timbi',
    'Bakarpor Timbi', 'Bhadkodaro', 'Bhankhetar', 'Bhodar', 'Bojadra', 'Chandpor Bara',
    'Chandpor Marva', 'Chhidra', 'Dabha', 'Dahri', 'Degam', 'Devla', 'Dolia', 'Gajera', 'Gulal',
    'Hamadpor Kanthariya', 'Islampore', 'Jafarpara', 'Jambusar', 'Jantran', 'Kahanava', 'Kalak',
    'Kaliari', 'Kangam', 'Kansagar', 'Kapuria', 'Kareli', 'Karmad', 'Kava', 'Kavi', 'Kavli',
    'Khanpor Deh', 'Kimoj', 'Kora', 'Koteshwar', 'Kundhal', 'Limaj', 'Madafar', 'Magnad',
    'Mahamadpor Kamboi', 'Mahapara', 'Molpore', 'Muradpor Neja', 'Nada', 'Nadiad', 'Nahar',
    'Nobar', 'Nondhana', 'Panchakada', 'Panchpipla', 'Piludara', 'Rampore', 'Runad',
    'Salehpor Sangdi', 'Samoj', 'Sardarpura', 'Sarod', 'Shambha', 'Sigam', 'Sindhav',
    'Singarna', 'Tankari', 'Thakore Talavdi', 'Thanava', 'Tundaj', 'Uber', 'Uchchhad', 'Umra',
    'Vad', 'Vadadala', 'Vahelam', 'Valipore', 'Vanseta', 'Vavli', 'Vedach', 'Zamdi',
  ],
  Jhagadia: [
    'Achhalia', 'Amalzar', 'Ambakhadi', 'Ambos', 'Amod', 'Anadhara', 'Andharkachhala', 'Anjoli',
    'Asha', 'Ashnavi', 'Avidha', 'Baleshwar', 'Bamalla', 'Bhalod', 'Bhimpor', 'Bhojpor',
    'Bhuri', 'Bilatha', 'Bilvada', 'Boridara', 'Borjai', 'Choki', 'Dabhal', 'Dadheda', 'Damlai',
    'Debar', 'Dharoli', 'Dholakuva', 'Dholekham', 'Dholi', 'Dhundha', 'Fichvada', 'Fichwada',
    'Fokdi', 'Fulwadi', 'Galiba', 'Gambhirpara', 'Goratia', 'Govali', 'Gundecha', 'Haripara',
    'Indore', 'Jamboi', 'Jamoli', 'Jarsad', 'Jespore', 'Jhagadia', 'Kadwali', 'Kakadpada',
    'Kakalpor', 'Kantidara', 'Kantipada', 'Kantol', 'Kapalsadi', 'Kapat', 'Karad', 'Kesharva',
    'Khadoli', 'Khalak', 'Kharchi', 'Kharchi Bhilwada', 'Kharetha', 'Kharia', 'Kochbar',
    'Koliapada', 'Kolivada', 'Kotiamau', 'Krushnapuri', 'Kund', 'Kunvarpara', 'Kuri', 'Limet',
    'Limodara', 'Machamadi', 'Madhavpara', 'Mahuvada', 'Malipipar', 'Maljipara', 'Malpor',
    'Mandvi', 'Moran', 'Moriyana', 'Mota Malpor', 'Mota Sanja', 'Mota Sorva', 'Mota Vasna',
    'Movi', 'Mulad', 'Mungaj', 'Nana Sanja', 'Nana Sorva', 'Nana Vasna', 'Navagam Mota',
    'Navapara', 'Ore', 'Pada', 'Padal', 'Padvaniya', 'Panetha', 'Panvadi', 'Patar', 'Pipalpan',
    'Pipdara', 'Pora', 'Prankad', 'Raisangpura', 'Rajpara', 'Rajpardi', 'Rajpore', 'Ramkot',
    'Rampore', 'Randedi', 'Ranipara', 'Ratanpore', 'Razalwada', 'Roomalpura', 'Rundh',
    'Rupania', 'Rupghat', 'Sajanvav', 'Samarpara', 'Sanjali', 'Sardarpura', 'Sarsa', 'Sarsad',
    'Selod', 'Shankoi', 'Shir', 'Shiyali', 'Simdhara', 'Sultanpura', 'Talodara', 'Tarsali',
    'Tavdi', 'Tejpor', 'Timla', 'Tothidara', 'Uchchhab', 'Uchedia', 'Umadhara', 'Umalla',
    'Umarkharda', 'Undi', 'Untia', 'Vadhavana', 'Vadkhunta', 'Vadpan', 'Vaghpara', 'Vala',
    'Vali', 'Valpore', 'Vanakpore', 'Vandarveli', 'Vankol', 'Vanthevad', 'Varkhadi', 'Vasna',
    'Velugam', 'Yal', 'Zarna', 'Zazpor',
  ],
  Vagra: [
    'Akhod', 'Aladar', 'Aliabet', 'Ambhel', 'Ambheta', 'Ankot', 'Aragama', 'Atali', 'Badalpura',
    'Bhensali', 'Bhersam', 'Chanchvel', 'Dahej', 'Galenda', 'Gandhar', 'Goladara', 'Jageshwar',
    'Janiadara', 'Jolva', 'Juned', 'Kadodara', 'Kaladara', 'Kalam', 'Keshwan', 'Khadkhandali',
    'Khojbal', 'Koliad', 'Kothia', 'Lakhigam', 'Limdi', 'Luvara', 'Mosam', 'Muler', 'Nadarkha',
    'Nandida', 'Narnavi', 'Ochchhan', 'Ora', 'Padariya', 'Pahaj', 'Pakhajan', 'Paldi',
    'Paniadara', 'Pipalia', 'Pisad', 'Rahad', 'Rahiad', 'Sachan', 'Sadathala', 'Saladara',
    'Samatpor', 'Sambheti', 'Saran', 'Sayakha', 'Sutrel', 'Suva', 'Trankal', 'Vachhnad',
    'Vadadla', 'Vagra', 'Vahiyal', 'Vastikhandali', 'Vav', 'Vengani', 'Vilayat', 'Vinchhiyad',
    'Vorasamni',
  ],
  Valia: [
    'Arethi', 'Atkhol', 'Baladava', 'Bedoli', 'Bhamadiya', 'Bhangoria', 'Bharadiya',
    'Bhens Khetar', 'Bhilod', 'Bilothi', 'Borkhadi', 'Chanderiya', 'Chandravan', 'Chasvad',
    'Chikhli', 'Chiklota', 'Choramla', 'Daheli', 'Dajipara', 'Dansoli', 'Datt Nagar', 'Desad',
    'Dholgam', 'Dodwada', 'Dolatpur', 'Dungari', 'Fulwadi', 'Gandhu', 'Ghanikhunt', 'Ghoda',
    'Gundia', 'Hirapor', 'Hola Kotar', 'Itkala', 'Jabugam', 'Jamaniya', 'Joli', 'Kakad Kui',
    'Kamaliya', 'Kambodiya', 'Kanerav', 'Kara', 'Karsad', 'Kavachia', 'Kelvikuva', 'Kesargam',
    'Kodvav', 'Kondh', 'Kosmadi', 'Koyali Mandvi', 'Koyalivav', 'Kup', 'Luna', 'Mauza', 'Mela',
    'Mirapor', 'Mokhadi', 'Moriyana', 'Mota Jambuda', 'Motia', 'Naldhari', 'Nana Jambuda',
    'Navapara', 'Netrang', 'Nikoli', 'Panchasim', 'Pansoli', 'Patal', 'Pathar', 'Petiya',
    'Pingot', 'Pithor', 'Rajagadh', 'Rajpara', 'Rajwadi', 'Rundha', 'Sabariya', 'Sakva',
    'Sevad', 'Shir', 'Siludi', 'Sinada', 'Singalvan', 'Singla', 'Sodgam', 'Thava', 'Tuna',
    'Umargam', 'Vagadkhol', 'Valia', 'Vandariya', 'Vatariya', 'Vitthalgam', 'Zarna',
    'Zarnavadi',
  ],
};

/** Villages for a taluka, already alphabetised. Unknown taluka -> empty. */
export const villagesForTaluka = (taluka) => VILLAGES_BY_TALUKA[taluka] || [];
