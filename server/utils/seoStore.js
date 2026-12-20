const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_PATH = path.join(DATA_DIR, 'seo-store.json');

const SEED_CITIES = [
  { name: 'Dehradun', slug: 'dehradun', hindiName: 'देहरादून', state: 'Uttarakhand', district: 'Dehradun', localities: ['Rajpur Road', 'Jakhan', 'Sahastradhara Road', 'Haridwar Bypass', 'Chakrata Road', 'Prem Nagar', 'Vasant Vihar', 'Ballupur'], nearbyCities: ['Mussoorie', 'Rishikesh', 'Haridwar', 'Roorkee'], intro: '' },
  { name: 'Haridwar', slug: 'haridwar', hindiName: 'हरिद्वार', state: 'Uttarakhand', district: 'Haridwar', localities: ['Ranipur More', 'BHEL Township', 'Shivalik Nagar', 'SIDCUL', 'Jwalapur', 'Kankhal', 'Har Ki Pauri Road', 'Bahadrabad'], nearbyCities: ['Rishikesh', 'Roorkee', 'Dehradun', 'Kotdwar'], intro: '' },
  { name: 'Rishikesh', slug: 'rishikesh', hindiName: 'ऋषिकेश', state: 'Uttarakhand', district: 'Dehradun', localities: ['Tapovan', 'Laxman Jhula', 'Muni Ki Reti', 'Shivpuri', 'AIIMS Road', 'Neelkanth Road', 'Rishikesh Bypass'], nearbyCities: ['Haridwar', 'Dehradun', 'Tehri', 'Mussoorie'], intro: '' },
  { name: 'Haldwani', slug: 'haldwani', hindiName: 'हल्द्वानी', state: 'Uttarakhand', district: 'Nainital', localities: ['Mukhani', 'Kaladhungi Road', 'Rampur Road', 'Nainital Road', 'Kathgodam', 'Kamaluwaganja', 'Kusumkhera', 'Bhotia Parao'], nearbyCities: ['Nainital', 'Ramnagar', 'Rudrapur', 'Tanakpur'], intro: '' },
  { name: 'Nainital', slug: 'nainital', hindiName: 'नैनीताल', state: 'Uttarakhand', district: 'Nainital', localities: ['Mallital', 'Tallital', 'Bhimtal', 'Bhowali', 'Sattal', 'Naukuchiatal', 'Ayarpata'], nearbyCities: ['Haldwani', 'Ramnagar', 'Ranikhet', 'Almora'], intro: '' },
  { name: 'Rudrapur', slug: 'rudrapur', hindiName: 'रुद्रपुर', state: 'Uttarakhand', district: 'Udham Singh Nagar', localities: ['Civil Lines', 'Awas Vikas', 'SIDCUL Pantnagar', 'Kichha Road', 'Kashipur Bypass', 'Nainital Highway'], nearbyCities: ['Haldwani', 'Kashipur', 'Khatima', 'Ramnagar'], intro: '' },
  { name: 'Kashipur', slug: 'kashipur', hindiName: 'काशीपुर', state: 'Uttarakhand', district: 'Udham Singh Nagar', localities: ['Ramnagar Road', 'Bazpur Road', 'Moradabad Road', 'Katoratal', 'Jaspur Khurd', 'Avas Vikas'], nearbyCities: ['Ramnagar', 'Rudrapur', 'Haldwani', 'Kotdwar'], intro: '' },
  { name: 'Roorkee', slug: 'roorkee', hindiName: 'रुड़की', state: 'Uttarakhand', district: 'Haridwar', localities: ['Civil Lines', 'IIT Roorkee Road', 'Delhi Road', 'Haridwar Road', 'Solani Park', 'Ramnagar', 'Ganeshpur'], nearbyCities: ['Haridwar', 'Dehradun', 'Rishikesh', 'Kotdwar'], intro: '' },
  { name: 'Almora', slug: 'almora', hindiName: 'अल्मोड़ा', state: 'Uttarakhand', district: 'Almora', localities: ['Mall Road', 'Kasar Devi', 'Bright End Corner', 'Dharanaula', 'Khatyari', 'Paltan Bazar'], nearbyCities: ['Ranikhet', 'Nainital', 'Haldwani', 'Bageshwar'], intro: '' },
  { name: 'Pauri', slug: 'pauri', hindiName: 'पौड़ी', state: 'Uttarakhand', district: 'Pauri Garhwal', localities: ['Mall Road Pauri', 'Kandoliya', 'Agency Chowk', 'Buakhal', 'Khirsu', 'Bubakhal'], nearbyCities: ['Srinagar', 'Lansdowne', 'Kotdwar', 'Tehri'], intro: '' },
  { name: 'Tehri', slug: 'tehri', hindiName: 'टिहरी', state: 'Uttarakhand', district: 'Tehri Garhwal', localities: ['New Tehri', 'Chamba', 'Dhanaulti', 'Kanatal', 'Koti Colony', 'Narendra Nagar'], nearbyCities: ['Rishikesh', 'Mussoorie', 'Dehradun', 'Srinagar'], intro: '' },
  { name: 'Pithoragarh', slug: 'pithoragarh', hindiName: 'पिथौरागढ़', state: 'Uttarakhand', district: 'Pithoragarh', localities: ['Siltham', 'Takaana', 'Kumaon Bazar', 'Chandak', 'Aincholi', 'Link Road'], nearbyCities: ['Almora', 'Bageshwar', 'Tanakpur', 'Ranikhet'], intro: '' },
  { name: 'Bageshwar', slug: 'bageshwar', hindiName: 'बागेश्वर', state: 'Uttarakhand', district: 'Bageshwar', localities: ['Saryu Bridge Road', 'Gomti Bazar', 'Kausani Road', 'Garur', 'Kapkot Road', 'Mandal Sera'], nearbyCities: ['Almora', 'Ranikhet', 'Pithoragarh', 'Nainital'], intro: '' },
  { name: 'Mussoorie', slug: 'mussoorie', hindiName: 'मसूरी', state: 'Uttarakhand', district: 'Dehradun', localities: ['Mall Road', 'Picture Palace', 'Library Chowk', 'Barlowganj', 'Landour', 'Hathi Paon'], nearbyCities: ['Dehradun', 'Tehri', 'Rishikesh', 'Haridwar'], intro: '' },
  { name: 'Chamoli', slug: 'chamoli', hindiName: 'चमोली', state: 'Uttarakhand', district: 'Chamoli', localities: ['Gopeshwar', 'Gauchar', 'Karnaprayag', 'Nandprayag', 'Pipalkoti', 'Auli Road'], nearbyCities: ['Joshimath', 'Srinagar', 'Pauri', 'Bageshwar'], intro: '' },
  { name: 'Uttarkashi', slug: 'uttarkashi', hindiName: 'उत्तरकाशी', state: 'Uttarakhand', district: 'Uttarkashi', localities: ['Vishwanath Chowk', 'Gyansu', 'Joshiyara', 'Netala', 'Harsil', 'Barkot'], nearbyCities: ['Tehri', 'Dehradun', 'Mussoorie', 'Rishikesh'], intro: '' },
  { name: 'Tanakpur', slug: 'tanakpur', hindiName: 'टनकपुर', state: 'Uttarakhand', district: 'Champawat', localities: ['Pilibhit Road', 'Banbasa Road', 'Purnagiri Road', 'Station Road', 'Shastri Chowk'], nearbyCities: ['Khatima', 'Haldwani', 'Rudrapur', 'Pithoragarh'], intro: '' },
  { name: 'Khatima', slug: 'khatima', hindiName: 'खटीमा', state: 'Uttarakhand', district: 'Udham Singh Nagar', localities: ['Tanakpur Road', 'Sitarganj Road', 'Pilibhit Road', 'Melaghat Road', 'Main Market'], nearbyCities: ['Tanakpur', 'Rudrapur', 'Haldwani', 'Kashipur'], intro: '' },
  { name: 'Ramnagar', slug: 'ramnagar', hindiName: 'राम नगर', state: 'Uttarakhand', district: 'Nainital', localities: ['Dhikuli', 'Jim Corbett National Park', 'Bailparao', 'Kashipur Road', 'Ranikhet Road'], nearbyCities: ['Haldwani', 'Kashipur', 'Nainital', 'Rudrapur'], intro: '' },
  { name: 'Kotdwar', slug: 'kotdwar', hindiName: 'कोटद्वार', state: 'Uttarakhand', district: 'Pauri Garhwal', localities: ['Najibabad Road', 'Jhanda Chowk', 'Badri Nath Marg', 'Dugadda Road', 'Sidhbali Road'], nearbyCities: ['Lansdowne', 'Haridwar', 'Rishikesh', 'Pauri'], intro: '' },
  { name: 'Ranikhet', slug: 'ranikhet', hindiName: 'रानीखेत', state: 'Uttarakhand', district: 'Almora', localities: ['Mall Road', 'Chaubatia', 'Jhula Devi', 'Majkhali', 'Chilianwala', 'Sadar Bazar'], nearbyCities: ['Almora', 'Nainital', 'Ramnagar', 'Bageshwar'], intro: '' },
  { name: 'Srinagar', slug: 'srinagar', hindiName: 'श्रीनगर', state: 'Uttarakhand', district: 'Pauri Garhwal', localities: ['Alaknanda Road', 'Gola Bazar', 'Srikot', 'Chauras', 'Kirtinagar'], nearbyCities: ['Pauri', 'Tehri', 'Rishikesh', 'Chamoli'], intro: '' },
  { name: 'Joshimath', slug: 'joshimath', hindiName: 'जोशीमठ', state: 'Uttarakhand', district: 'Chamoli', localities: ['Auli Road', 'Main Bazar', 'Narsingh Mandir Road', 'Marwari', 'Tapovan Road'], nearbyCities: ['Chamoli', 'Srinagar', 'Pauri', 'Bageshwar'], intro: '' },
  { name: 'Lansdowne', slug: 'lansdowne', hindiName: 'लैंसडाउन', state: 'Uttarakhand', district: 'Pauri Garhwal', localities: ['Gandhi Chowk', 'Bhulla Tal', 'Tip In Top', 'Deriyakhal', 'Jaiharikhal'], nearbyCities: ['Kotdwar', 'Pauri', 'Rishikesh', 'Haridwar'], intro: '' }
];

const DEFAULT_STORE = {
  minListingsForIndex: 0,
  customCities: [],
  overrides: {},
  updatedAt: new Date().toISOString()
};

function ensureStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2), 'utf8');
    }
  } catch (err) {
    console.warn('SEO store init warning:', err.message);
  }
}

function readStore() {
  ensureStore();
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      minListingsForIndex: Number.isFinite(Number(parsed.minListingsForIndex)) ? Number(parsed.minListingsForIndex) : 0,
      customCities: Array.isArray(parsed.customCities) ? parsed.customCities : [],
      overrides: parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
      updatedAt: parsed.updatedAt || new Date().toISOString()
    };
  } catch {
    return { ...DEFAULT_STORE };
  }
}

function writeStore(next) {
  ensureStore();
  const payload = {
    minListingsForIndex: Number.isFinite(Number(next.minListingsForIndex)) ? Number(next.minListingsForIndex) : 0,
    customCities: Array.isArray(next.customCities) ? next.customCities : [],
    overrides: next.overrides && typeof next.overrides === 'object' ? next.overrides : {},
    updatedAt: new Date().toISOString()
  };
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(payload, null, 2), 'utf8');
  } catch (err) {
    console.warn('SEO store write warning:', err.message);
  }
  return payload;
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function getAllCitiesMerged(discoveredVenueCities = []) {
  const store = readStore();
  const map = new Map();

  for (const c of SEED_CITIES) {
    map.set(c.slug, { ...c, source: 'seed' });
  }
  for (const c of store.customCities) {
    const slug = slugify(c.slug || c.name);
    if (!slug) continue;
    const prev = map.get(slug) || {};
    map.set(slug, {
      ...prev,
      name: c.name || prev.name,
      slug,
      hindiName: c.hindiName || prev.hindiName || c.name,
      state: c.state || prev.state || 'Uttarakhand',
      district: c.district || prev.district || c.name,
      localities: Array.isArray(c.localities) && c.localities.length > 0 ? c.localities : (prev.localities || ['City Center', 'Main Market']),
      nearbyCities: Array.isArray(c.nearbyCities) && c.nearbyCities.length > 0 ? c.nearbyCities : (prev.nearbyCities || ['Haldwani', 'Dehradun', 'Haridwar', 'Nainital']),
      intro: c.intro !== undefined ? c.intro : (prev.intro || ''),
      source: prev.source ? 'customized' : 'admin'
    });
  }
  for (const rawName of discoveredVenueCities) {
    const cleanName = String(rawName || '').split(',')[0].trim();
    const slug = slugify(cleanName);
    if (!slug || slug.length < 3) continue;
    if (!map.has(slug)) {
      map.set(slug, {
        name: cleanName.replace(/\b\w/g, (m) => m.toUpperCase()),
        slug,
        hindiName: cleanName,
        state: 'Uttarakhand',
        district: cleanName,
        localities: ['City Center', 'Main Market', 'Station Road', 'Bypass Road'],
        nearbyCities: ['Haldwani', 'Dehradun', 'Haridwar', 'Nainital'],
        intro: '',
        source: 'discovered'
      });
    }
  }

  return Array.from(map.values());
}

module.exports = {
  SEED_CITIES,
  readStore,
  writeStore,
  getAllCitiesMerged,
  slugify
};
