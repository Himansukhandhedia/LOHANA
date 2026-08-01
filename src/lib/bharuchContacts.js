// ============================================================
// Ankleshwar & Bharuch district public contacts
// ============================================================
// Two sources, merged:
//
//   (A) The directory supplied by the samaj administrator, August 2026 —
//       Ankleshwar-focused, and the only source covering the industrial
//       associations, gas and water utilities.
//   (B) Official government listings read on 2026-08-01:
//         bharuch.nic.in/helpline/ · /contact-us/
//         bharuch.nic.in/public-utility-category/{hospitals,schools,electricity}/
//         spbharuch.gujarat.gov.in (police control points)
//
// Numbers are transcribed exactly. Nothing is inferred, completed or
// "corrected". Where the two sources disagree, BOTH are kept and the entry
// says so — silently picking one would hide a discrepancy behind a number
// somebody may dial in an emergency.
//
// `source` marks provenance so an admin can tell where a number came from.
// ============================================================

const ADMIN = 'Samaj directory (Aug 2026)';
const NIC = 'bharuch.nic.in';
const SP = 'spbharuch.gujarat.gov.in';

/** Nationally and state-standardised numbers. */
export const HELPLINES = [
  { title: 'All Emergencies (ERSS)', number: '112', category: 'emergency', source: ADMIN },
  { title: 'Police Control Room', number: '100', category: 'police', source: ADMIN },
  { title: 'Fire & Rescue', number: '101', category: 'fire', source: ADMIN },
  { title: 'Ambulance (EMRI 108)', number: '108', category: 'hospital', source: ADMIN },
  { title: 'Disaster Management', number: '1077', category: 'emergency', source: ADMIN },
  { title: 'Women Helpline (Abhayam)', number: '181', category: 'emergency', source: ADMIN },
  { title: 'Child Helpline', number: '1098', category: 'emergency', source: NIC },
  { title: 'Blood Bank', number: '1910', category: 'hospital', source: NIC },
  { title: 'Cyber Fraud Helpline', number: '1930', category: 'emergency', source: ADMIN },
  { title: 'Electoral Roll Helpline', number: '1950', category: 'government', source: NIC },
  { title: 'Commissioner of Rescue & Relief', number: '1070', category: 'emergency', source: NIC },
];

/** Ankleshwar — the samaj's own town, so these come first in the app. */
export const ANKLESHWAR = [
  {
    title: 'Fire & Rescue Station, Ankleshwar',
    number: '+912646248222',
    category: 'fire',
    description: 'Municipal Fire Station',
    source: ADMIN,
  },
  {
    title: 'Ankleshwar Nagarpalika',
    number: '+912646246033',
    category: 'government',
    description: 'Near Station Road, Ankleshwar 393001 · alt +91 2646 246133 · also listed for Water Works',
    source: ADMIN,
  },
  {
    title: 'Mamlatdar Office, Ankleshwar',
    number: '+912646246022',
    category: 'government',
    description: 'Seva Sadan, Near Railway Station, Ankleshwar 393001',
    source: ADMIN,
  },
  {
    title: 'Ankleshwar GIDC Police Station',
    number: '+912646220033',
    category: 'police',
    description: 'GIDC Estate, Ankleshwar 393002',
    source: ADMIN,
  },
  // NOTE: the supplied directory lists Ankleshwar City Police Station on
  // +91 2646 246033 — the same line as the Nagarpalika and the municipal
  // Water Works. Three unrelated bodies cannot share one number, and a police
  // entry is the worst place to guess, so it is omitted pending verification.
  // The SP-site control points below cover Ankleshwar in the meantime.
  { title: 'Police — Chauta Bazar, Ankleshwar', number: '02646247352', category: 'police', source: SP },
  { title: 'Police — Piraman Chokdi, Ankleshwar', number: '02646221400', category: 'police', source: SP },
  { title: 'Police — Patel Timbers Mart, Ankleshwar', number: '02646220960', category: 'police', source: SP },
  { title: 'Police — GIDC, Ankleshwar', number: '02646225551', category: 'police', source: SP },
  { title: 'Fire Station, Panoli', number: '02646272100', category: 'fire', source: SP },
];

export const HOSPITALS = [
  {
    title: 'Civil Hospital, Bharuch',
    number: '+912642240300',
    category: 'hospital',
    description: 'Station Road, Bharuch 392001 · 24x7 · bharuch.nic.in also publishes 02642 243515',
    source: ADMIN,
  },
  {
    title: 'Jayaaben Modi Hospital, Ankleshwar',
    number: '+912646221222',
    category: 'hospital',
    description: 'GIDC Estate, Ankleshwar 393002 · 24x7 · cancer centre also on 90990 28826',
    source: ADMIN,
  },
  {
    title: 'Sardar Patel Hospital, Ankleshwar',
    number: '+912646225500',
    category: 'hospital',
    description: 'Station Road / GIDC, Ankleshwar 393001 · 24x7',
    source: ADMIN,
  },
  {
    title: 'ESIC Hospital, Ankleshwar',
    number: '+912646220130',
    category: 'hospital',
    description: 'GIDC Estate, Ankleshwar 393002 · 24x7 · government / industrial',
    source: ADMIN,
  },
  {
    title: 'Sevashram Hospital, Bharuch',
    number: '+912642243493',
    category: 'hospital',
    description: 'Sevashram Road, Opp. Hostel Ground, Moti Doongri, Bharuch 392001',
    source: NIC,
  },
  {
    title: 'Orchid Multispeciality Hospital, Bharuch',
    number: '02642261108',
    category: 'hospital',
    description: '57 Bluechip Complex, Opp. Reliance Mall, Sevashram Road, Bharuch 392001',
    source: NIC,
  },
  {
    title: 'Baroda Heart & Multi Speciality Hospital, Bharuch',
    number: '02642260551',
    category: 'hospital',
    description: 'Capital Business Centre, Wing-B, Panchbatti, Station Road, Bharuch',
    source: NIC,
  },
  {
    title: 'Healing Touch Multi Speciality Hospital, Bharuch',
    number: '9825306787',
    category: 'hospital',
    description: '2nd–3rd Floor, R. K. Casta, Behind Supermarket, Falshruti Nagar, Bharuch 392001',
    source: NIC,
  },
];

export const DISTRICT_OFFICES = [
  {
    title: 'District Collectorate, Bharuch',
    number: '+912642240600',
    category: 'government',
    description: 'Railway Station Road, Bharuch 392001 · alt 240601 · collector-bha@gujarat.gov.in · nic.in also lists 222332 / 268872',
    source: ADMIN,
  },
  {
    title: 'District Superintendent of Police, Bharuch',
    number: '+912642225000',
    category: 'police',
    description: 'DSP Office, Court Road, Bharuch 392001 · alt 240000 · sp-bha@gujarat.gov.in',
    source: ADMIN,
  },
  {
    title: 'District Emergency Operation Centre (SEOC)',
    number: '+912642243222',
    category: 'emergency',
    description: 'Bharuch District Collectorate · nic.in also publishes 02642 242300',
    source: ADMIN,
  },
];

/** Industrial bodies — specific to Ankleshwar GIDC, absent from the NIC site. */
export const INDUSTRIAL = [
  {
    title: 'Disaster Prevention & Management Centre (DPMC), GIDC',
    number: '+912646220202',
    category: 'emergency',
    description: 'Chemical and industrial hazard response · GIDC Estate, Ankleshwar 393002 · alt 221202',
    source: ADMIN,
  },
  {
    title: 'Ankleshwar Industrial Association (AIA)',
    number: '+912646221122',
    category: 'committee',
    description: 'AIA House, GIDC Estate, Ankleshwar 393002 · alt 222122 · aiagidc.com',
    link: 'https://aiagidc.com',
    source: ADMIN,
  },
];

export const UTILITIES = [
  {
    title: 'DGVCL Electricity — 24x7 Complaints',
    number: '19123',
    category: 'utility',
    description: 'Also 1800 233 3003 / 1800 233 5988 · dgvcl@gebmail.com',
    source: ADMIN,
  },
  {
    title: 'DGVCL Bharuch Circle Office',
    number: '+912642240016',
    category: 'utility',
    description: 'Rangoli Shopping Center, Station Road, Bharuch · seombharuch@gebmail.com',
    source: ADMIN,
  },
  {
    title: 'Gujarat Gas — 24x7 Emergency',
    number: '18001024008',
    category: 'utility',
    description: 'Gas leak emergency · also 1800 233 5566 · gujaratgas.com',
    link: 'https://www.gujaratgas.com',
    source: ADMIN,
  },
  {
    title: 'Gujarat Gas — Ankleshwar City Office',
    number: '+912646246620',
    category: 'utility',
    description: '19/20 Anuradha Shopping Centre, Station Road, Ankleshwar',
    source: ADMIN,
  },
  {
    title: 'Gujarat Gas — Bharuch Main Office',
    number: '+912642243352',
    category: 'utility',
    description: 'Anand Mangal Society, Sontalavdi, Nandelav Road, Bharuch',
    source: ADMIN,
  },
  {
    title: 'GIDC Notified Area — Water & Drainage',
    number: '+912646222487',
    category: 'utility',
    description: 'Plot 624/B, Valia Road, GIDC, Ankleshwar 393002 · deedrg.na.ank@gmail.com',
    source: ADMIN,
  },
  {
    title: 'Bharuch Nagarpalika Water Supply',
    number: '+912642260022',
    category: 'utility',
    description: 'Bharuch city municipal area',
    source: ADMIN,
  },
];

export const SCHOOLS = [
  { title: 'Aditya Birla Public School', number: '02642290149', category: 'school',
    description: 'Kesrol, Post Eksal, Dahej Road, Bharuch 392001', source: NIC },
  { title: 'B E S Union High School', number: '02642263246', category: 'school',
    description: 'Chunarwad, Junabazar, Bharuch 392001', source: NIC },
  { title: "Queen of Angels' Convent High School", number: '02642230837', category: 'school',
    description: 'At & Post Vadadla, Bharuch 392001', source: NIC },
];

/** Police control points elsewhere in the district, from the SP site. */
export const DISTRICT_POLICE = [
  { title: 'Police — Shoneri Mahel, Bharuch', number: '02642269133', category: 'police', source: SP },
  { title: 'Police — Limdi Chowk Bambakhana, Bharuch', number: '02642269233', category: 'police', source: SP },
  { title: 'Police — Maktampur, Bharuch', number: '02642225312', category: 'police', source: SP },
  { title: 'Police — Kali Talavdi, Bharuch', number: '02642245801', category: 'police', source: SP },
  { title: 'Police — Kasak, Bharuch', number: '02642229333', category: 'police', source: SP },
  { title: 'Police — Panchbatti, Bharuch', number: '02642250595', category: 'police', source: SP },
  { title: 'Police — Mamlatdar Office, Valia', number: '02643270633', category: 'police', source: SP },
  { title: 'Police — Taluka Panchayat, Jhagadia', number: '02645220033', category: 'police', source: SP },
  { title: 'Police — GIDC, Jhagadia', number: '02645226400', category: 'police', source: SP },
  { title: 'Police — Nava Faliya, Umalla', number: '02645234330', category: 'police', source: SP },
  { title: 'Police — Railway Crossing, Nabipur', number: '02642283233', category: 'police', source: SP },
  { title: 'Police — NH-8, Palej', number: '02642277333', category: 'police', source: SP },
  { title: 'Police — Harsiddh Mataji, Dahej', number: '02641256233', category: 'police', source: SP },
  { title: 'Police — Taluka Panchayat, Jambusar', number: '02644222411', category: 'police', source: SP },
  { title: 'Police — Mamlatdar Office, Amod', number: '02641245333', category: 'police', source: SP },
  { title: 'Police — ST Stand, Kavi', number: '02644230233', category: 'police', source: SP },
  { title: 'Police — Bus Stand, Vedach', number: '02644233303', category: 'police', source: SP },
  { title: 'Police — Chiman Chowk, Vagra', number: '02641225233', category: 'police', source: SP },
  { title: 'Police — L. C. Sheth High School, Hansot', number: '02646262033', category: 'police', source: SP },
  // "નર્મદા ચોકી ભરૂચ | 02642-0" on the SP site is truncated. Omitted.
];

/** Seed order: what a member needs fastest comes first. */
export const BHARUCH_CONTACTS = [
  ...HELPLINES,
  ...ANKLESHWAR,
  ...HOSPITALS,
  ...INDUSTRIAL,
  ...DISTRICT_OFFICES,
  ...UTILITIES,
  ...DISTRICT_POLICE,
  ...SCHOOLS,
];
