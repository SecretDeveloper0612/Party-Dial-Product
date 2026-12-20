export const DEFAULT_SITE_URL = 'https://www.partydial.com';

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    DEFAULT_SITE_URL;
  return raw.replace(/\/+$/, '');
}

export const DEFAULT_STATE = 'Uttarakhand';
export const DEFAULT_STATE_SLUG = 'uttarakhand';

/**
 * Justdial-style auto-indexing:
 * 0 = index all city x category & city hub pages automatically (backfilling 0-4 pages with nearby-city venues).
 * Individual pages can still be overridden to 'noindex' from Admin SEO Manager.
 */
export const MIN_LISTINGS_FOR_INDEX = 0;

export interface SeoCityConfig {
  name: string;
  slug: string;
  hindiName: string;
  state: string;
  district?: string;
  localities: string[];
  nearbyCities: string[];
  intro?: string;
}

export interface SeoCategoryFaqTemplate {
  question: string;
  answer: string;
}

export interface SeoCategoryConfig {
  slug: string;
  name: string;
  singular: string;
  title: string;
  shortDesc: string;
  aliases: string[];
  relatedSlugs: string[];
  primaryKeywordTemplate: string;
  relatedKeywords: string[];
  buyerTips: string[];
  faqTemplates: SeoCategoryFaqTemplate[];
}

export const SEO_CITIES_DATA: SeoCityConfig[] = [
  {
    name: 'Dehradun',
    slug: 'dehradun',
    hindiName: 'देहरादून',
    state: 'Uttarakhand',
    district: 'Dehradun',
    localities: ['Rajpur Road', 'Jakhan', 'Sahastradhara Road', 'Haridwar Bypass', 'Chakrata Road', 'Prem Nagar', 'Vasant Vihar', 'Ballupur', 'Clement Town', 'GMS Road'],
    nearbyCities: ['Mussoorie', 'Rishikesh', 'Haridwar', 'Roorkee'],
    intro: 'Surrounded by the Doon Valley foothills, Dehradun offers grand Rajpur Road banquet halls, Sahastradhara Road wedding lawns, and modern corporate spaces with easy airport and highway access.'
  },
  {
    name: 'Haridwar',
    slug: 'haridwar',
    hindiName: 'हरिद्वार',
    state: 'Uttarakhand',
    district: 'Haridwar',
    localities: ['Ranipur More', 'BHEL Township', 'Shivalik Nagar', 'SIDCUL', 'Jwalapur', 'Kankhal', 'Har Ki Pauri Road', 'Bahadrabad', 'Bhupatwala'],
    nearbyCities: ['Rishikesh', 'Roorkee', 'Dehradun', 'Kotdwar'],
    intro: 'Haridwar combines spiritual charm with convenient NH-58 connectivity, offering spacious wedding resorts, AC banquet halls near Ranipur More, and family-friendly pure veg venues.'
  },
  {
    name: 'Rishikesh',
    slug: 'rishikesh',
    hindiName: 'ऋषिकेश',
    state: 'Uttarakhand',
    district: 'Dehradun',
    localities: ['Tapovan', 'Laxman Jhula', 'Muni Ki Reti', 'Shivpuri', 'AIIMS Road', 'Neelkanth Road', 'Rishikesh Bypass', 'Narendra Nagar Road'],
    nearbyCities: ['Haridwar', 'Dehradun', 'Tehri', 'Mussoorie'],
    intro: 'Famous for Ganga-view destination weddings and riverside corporate retreats, Rishikesh features luxury resorts in Tapovan and Shivpuri alongside intimate celebration lawns.'
  },
  {
    name: 'Haldwani',
    slug: 'haldwani',
    hindiName: 'हल्द्वानी',
    state: 'Uttarakhand',
    district: 'Nainital',
    localities: ['Mukhani', 'Kaladhungi Road', 'Rampur Road', 'Nainital Road', 'Kathgodam', 'Kamaluwaganja', 'Kusumkhera', 'Bhotia Parao', 'Transport Nagar', 'Unchapul'],
    nearbyCities: ['Nainital', 'Ramnagar', 'Rudrapur', 'Tanakpur'],
    intro: 'As the gateway to Kumaon, Haldwani is the region’s busiest event hub with large-capacity marriage gardens, AC banquet halls along Kaladhungi and Rampur Road, and rooftop lounges.'
  },
  {
    name: 'Nainital',
    slug: 'nainital',
    hindiName: 'नैनीताल',
    state: 'Uttarakhand',
    district: 'Nainital',
    localities: ['Mallital', 'Tallital', 'Bhimtal', 'Bhowali', 'Sattal', 'Naukuchiatal', 'Ayarpata', 'Snow View Road'],
    nearbyCities: ['Haldwani', 'Ramnagar', 'Ranikhet', 'Almora'],
    intro: 'Perched around Naini Lake and neighboring Bhimtal and Sattal, Nainital hosts scenic hill-station destination weddings, boutique heritage hotels, and panoramic mountain party resorts.'
  },
  {
    name: 'Rudrapur',
    slug: 'rudrapur',
    hindiName: 'रुद्रपुर',
    state: 'Uttarakhand',
    district: 'Udham Singh Nagar',
    localities: ['Civil Lines', 'Awas Vikas', 'SIDCUL Pantnagar', 'Kichha Road', 'Kashipur Bypass', 'Nainital Highway', 'Dineshpur Road', 'Model Colony'],
    nearbyCities: ['Haldwani', 'Kashipur', 'Khatima', 'Ramnagar'],
    intro: 'An industrial and commercial center in Udham Singh Nagar, Rudrapur caters to SIDCUL corporate conferences, grand Terai wedding lawns, and well-connected highway banquet hotels.'
  },
  {
    name: 'Kashipur',
    slug: 'kashipur',
    hindiName: 'काशीपुर',
    state: 'Uttarakhand',
    district: 'Udham Singh Nagar',
    localities: ['Ramnagar Road', 'Bazpur Road', 'Moradabad Road', 'Katoratal', 'Jaspur Khurd', 'Avas Vikas', 'Drona Sagar'],
    nearbyCities: ['Ramnagar', 'Rudrapur', 'Haldwani', 'Kotdwar'],
    intro: 'Kashipur offers expansive marriage lawns, full-service AC banquet halls on Ramnagar and Bazpur Roads, and budget-friendly celebration venues serving Udham Singh Nagar families.'
  },
  {
    name: 'Roorkee',
    slug: 'roorkee',
    hindiName: 'रुड़की',
    state: 'Uttarakhand',
    district: 'Haridwar',
    localities: ['Civil Lines', 'IIT Roorkee Road', 'Delhi Road', 'Haridwar Road', 'Solani Park', 'Ramnagar', 'Ganeshpur', 'Malviya Chowk'],
    nearbyCities: ['Haridwar', 'Dehradun', 'Rishikesh', 'Kotdwar'],
    intro: 'Home to IIT Roorkee and thriving residential neighborhoods, Roorkee provides modern seminar halls, college farewell venues, wedding farmhouses, and centrally located party restaurants.'
  },
  {
    name: 'Almora',
    slug: 'almora',
    hindiName: 'अल्मोड़ा',
    state: 'Uttarakhand',
    district: 'Almora',
    localities: ['Mall Road', 'Kasar Devi', 'Bright End Corner', 'Dharanaula', 'Khatyari', 'Paltan Bazar', 'Chitai', 'Matela'],
    nearbyCities: ['Ranikhet', 'Nainital', 'Haldwani', 'Bageshwar'],
    intro: 'Set amidst pine ridges and Kasar Devi views, Almora features cozy hill resorts, cultural banquet spaces, and intimate venues suited for Kumaoni weddings and family milestones.'
  },
  {
    name: 'Pauri',
    slug: 'pauri',
    hindiName: 'पौड़ी',
    state: 'Uttarakhand',
    district: 'Pauri Garhwal',
    localities: ['Mall Road Pauri', 'Kandoliya', 'Agency Chowk', 'Buakhal', 'Khirsu', 'Bubakhal', 'Tekka'],
    nearbyCities: ['Srinagar', 'Lansdowne', 'Kotdwar', 'Tehri'],
    intro: 'Looking over the Garhwal snow peaks, Pauri offers serene hillside hotels, Khirsu retreat lawns, and traditional community venues ideal for Garhwali celebrations and small gatherings.'
  },
  {
    name: 'Tehri',
    slug: 'tehri',
    hindiName: 'टिहरी',
    state: 'Uttarakhand',
    district: 'Tehri Garhwal',
    localities: ['New Tehri', 'Chamba', 'Dhanaulti', 'Kanatal', 'Koti Colony', 'Baurari', 'Narendra Nagar'],
    nearbyCities: ['Rishikesh', 'Mussoorie', 'Dehradun', 'Srinagar'],
    intro: 'Spanning Tehri Lake, Chamba, and Kanatal, Tehri hosts unforgettable lakeside resorts, hilltop boutique properties, and adventure-themed destination weddings in Garhwal.'
  },
  {
    name: 'Pithoragarh',
    slug: 'pithoragarh',
    hindiName: 'पिथौरागढ़',
    state: 'Uttarakhand',
    district: 'Pithoragarh',
    localities: ['Siltham', 'Takaana', 'Kumaon Bazar', 'Chandak', 'Aincholi', 'Link Road', 'Bin'],
    nearbyCities: ['Almora', 'Bageshwar', 'Tanakpur', 'Ranikhet'],
    intro: 'Known as Little Kashmir in eastern Kumaon, Pithoragarh offers mountain-view hotels, spacious reception halls along Siltham and Aincholi, and warm hospitality for local functions.'
  },
  {
    name: 'Bageshwar',
    slug: 'bageshwar',
    hindiName: 'बागेश्वर',
    state: 'Uttarakhand',
    district: 'Bageshwar',
    localities: ['Saryu Bridge Road', 'Gomti Bazar', 'Kausani Road', 'Garur', 'Kapkot Road', 'Mandal Sera'],
    nearbyCities: ['Almora', 'Ranikhet', 'Pithoragarh', 'Nainital'],
    intro: 'Nestled at the Saryu-Gomti confluence near Kausani, Bageshwar provides accessible hotel banquets, hillside resorts, and scenic family celebration halls across the valley.'
  },
  {
    name: 'Mussoorie',
    slug: 'mussoorie',
    hindiName: 'मसूरी',
    state: 'Uttarakhand',
    district: 'Dehradun',
    localities: ['Mall Road', 'Picture Palace', 'Library Chowk', 'Barlowganj', 'Landour', 'Hathi Paon', 'Camels Back Road', 'Kempty Road'],
    nearbyCities: ['Dehradun', 'Tehri', 'Rishikesh', 'Haridwar'],
    intro: 'The Queen of the Hills is one of North India’s premier luxury wedding and offsite destinations, boasting misty colonial resorts, valley-view terraces, and intimate hillside hotels.'
  },
  {
    name: 'Chamoli',
    slug: 'chamoli',
    hindiName: 'चमोली',
    state: 'Uttarakhand',
    district: 'Chamoli',
    localities: ['Gopeshwar', 'Gauchar', 'Karnaprayag', 'Nandprayag', 'Pipalkoti', 'Auli Road', 'Pokhari'],
    nearbyCities: ['Joshimath', 'Srinagar', 'Pauri', 'Rudraprayag'],
    intro: 'From Gopeshwar town halls to scenic river-valley resorts in Karnaprayag and Gauchar, Chamoli connects mountain travelers and Garhwal families with welcoming event properties.'
  },
  {
    name: 'Uttarkashi',
    slug: 'uttarkashi',
    hindiName: 'उत्तरकाशी',
    state: 'Uttarakhand',
    district: 'Uttarkashi',
    localities: ['Vishwanath Chowk', 'Gyansu', 'Joshiyara', 'Netala', 'Harsil', 'Barkot', 'Chinyalisaur'],
    nearbyCities: ['Tehri', 'Dehradun', 'Mussoorie', 'Rishikesh'],
    intro: 'Along the Bhagirathi valley through Gyansu and Harsil, Uttarkashi features peaceful riverside camps, hillside lodges, and local function halls suited for spiritual and family events.'
  },
  {
    name: 'Tanakpur',
    slug: 'tanakpur',
    hindiName: 'टनकपुर',
    state: 'Uttarakhand',
    district: 'Champawat',
    localities: ['Pilibhit Road', 'Banbasa Road', 'Purnagiri Road', 'Station Road', 'Shastri Chowk', 'Ghasmandi'],
    nearbyCities: ['Khatima', 'Haldwani', 'Rudrapur', 'Pithoragarh'],
    intro: 'At the foothills of Champawat along the Sharda river, Tanakpur offers convenient marriage lawns, highway banquet halls, and affordable celebration venues near Banbasa and Purnagiri.'
  },
  {
    name: 'Khatima',
    slug: 'khatima',
    hindiName: 'खटीमा',
    state: 'Uttarakhand',
    district: 'Udham Singh Nagar',
    localities: ['Tanakpur Road', 'Sitarganj Road', 'Pilibhit Road', 'Melaghat Road', 'Main Market', 'Nanakmatta Road'],
    nearbyCities: ['Tanakpur', 'Rudrapur', 'Haldwani', 'Kashipur'],
    intro: 'Serving southeastern Udham Singh Nagar, Khatima offers large open wedding lawns, community party halls, and accessible highway resorts with generous guest parking.'
  },
  {
    name: 'Ramnagar',
    slug: 'ramnagar',
    hindiName: 'राम नगर',
    state: 'Uttarakhand',
    district: 'Nainital',
    localities: ['Dhikuli', 'Jim Corbett National Park', 'Bailparao', 'Kashipur Road', 'Ranikhet Road', 'Nainital Road', 'Garjiya', 'Mohaan'],
    nearbyCities: ['Haldwani', 'Kashipur', 'Nainital', 'Rudrapur'],
    intro: 'Home to Jim Corbett’s luxury jungle resorts along Dhikuli and the Kosi river, Ramnagar is a top destination wedding, pool party, and corporate offsite hotspot in Uttarakhand.'
  },
  {
    name: 'Kotdwar',
    slug: 'kotdwar',
    hindiName: 'कोटद्वार',
    state: 'Uttarakhand',
    district: 'Pauri Garhwal',
    localities: ['Najibabad Road', 'Jhanda Chowk', 'Badri Nath Marg', 'Dugadda Road', 'Sidhbali Road', 'Padampur', 'Devi Road'],
    nearbyCities: ['Lansdowne', 'Haridwar', 'Rishikesh', 'Pauri'],
    intro: 'Serving the Garhwal foothills from Najibabad Road to Dugadda, Kotdwar offers spacious wedding gardens, AC banquet halls, and reliable catering venues for regional ceremonies.'
  },
  {
    name: 'Ranikhet',
    slug: 'ranikhet',
    hindiName: 'रानीखेत',
    state: 'Uttarakhand',
    district: 'Almora',
    localities: ['Mall Road', 'Chaubatia', 'Jhula Devi', 'Majkhali', 'Chilianwala', 'Sadar Bazar', 'Tarikhet'],
    nearbyCities: ['Almora', 'Nainital', 'Ramnagar', 'Bageshwar'],
    intro: 'Known for serene Himalayan golf views and Majkhali pine retreats, Ranikhet attracts intimate destination weddings, family reunions, and peaceful corporate offsites.'
  },
  {
    name: 'Srinagar',
    slug: 'srinagar',
    hindiName: 'श्रीनगर',
    state: 'Uttarakhand',
    district: 'Pauri Garhwal',
    localities: ['Alaknanda Road', 'Gola Bazar', 'Srikot', 'Chauras', 'Kirtinagar', 'Agency Mohalla'],
    nearbyCities: ['Pauri', 'Tehri', 'Rishikesh', 'Chamoli'],
    intro: 'Located along the Alaknanda river in Garhwal, Srinagar is a bustling educational and regional hub offering hotel conference halls, party restaurants, and wedding venues.'
  },
  {
    name: 'Joshimath',
    slug: 'joshimath',
    hindiName: 'जोशीमठ',
    state: 'Uttarakhand',
    district: 'Chamoli',
    localities: ['Auli Road', 'Main Bazar', 'Narsingh Mandir Road', 'Marwari', 'Tapovan Road', 'Sunil Village'],
    nearbyCities: ['Chamoli', 'Srinagar', 'Pauri', 'Bageshwar'],
    intro: 'Gateway to Auli’s snow slopes, Joshimath offers scenic alpine resorts, mountain boutique hotels, and intimate gathering venues for retreats and milestone trips.'
  },
  {
    name: 'Lansdowne',
    slug: 'lansdowne',
    hindiName: 'लैंसडाउन',
    state: 'Uttarakhand',
    district: 'Pauri Garhwal',
    localities: ['Gandhi Chowk', 'Bhulla Tal', 'Tip In Top', 'Deriyakhal', 'Jaiharikhal', 'Gumkhal', 'Tadkeshwar Road'],
    nearbyCities: ['Kotdwar', 'Pauri', 'Rishikesh', 'Haridwar'],
    intro: 'A quiet oak-and-pine hill town close to Delhi NCR, Lansdowne hosts boutique destination weddings, private birthday retreats, and scenic cliffside resorts.'
  }
];

export const SEO_CITIES = SEO_CITIES_DATA.map((c) => c.name);

export const SEO_CATEGORIES: SeoCategoryConfig[] = [
  {
    slug: 'banquet-halls',
    name: 'Banquet Halls',
    singular: 'Banquet Hall',
    title: 'Banquet Halls',
    shortDesc: 'Air-conditioned indoor halls with in-house catering, stage setup, and guest parking for weddings and parties.',
    aliases: ['Banquet Hall', 'Banquet Halls', 'Marriage Hall', 'Function Hall', 'AC Banquet Hall', 'Community Hall'],
    relatedSlugs: ['wedding-venues', 'marriage-gardens', 'hotels-resorts', 'party-lawns'],
    primaryKeywordTemplate: 'best banquet halls in {c}',
    relatedKeywords: [
      'best banquet halls in {c}',
      'banquet halls in {c}',
      'top banquet halls in {c}',
      'banquet hall booking in {c}',
      'marriage hall in {c}',
      'function hall in {c}',
      'party hall in {c}',
      'AC banquet hall in {c}',
      'non AC banquet hall in {c}',
      'banquet hall price in {c}',
      'banquet hall cost in {c}',
      'banquet hall per plate price in {c}',
      'cheap banquet hall in {c}',
      'budget banquet hall in {c}',
      'affordable banquet hall in {c}',
      'luxury banquet hall in {c}',
      'banquet hall for 100 guests in {c}',
      'banquet hall for 200 guests in {c}',
      'banquet hall for 300 guests in {c}',
      'banquet hall for 500 guests in {c}',
      'banquet hall for 1000 guests in {c}',
      'banquet hall for wedding in {c}',
      'banquet hall for engagement in {c}',
      'banquet hall for reception in {c}',
      'banquet hall for birthday in {c}',
      'banquet hall for corporate event in {c}',
      'banquet hall with rooms in {c}',
      'banquet hall with catering in {c}',
      'banquet hall with parking in {c}',
      'banquet hall near me {c}',
      '{c} me banquet hall',
      'banquet hall contact number {c}',
      'banquet hall reviews and photos in {c}'
    ],
    buyerTips: [
      'Confirm both floating capacity and seated dining capacity before paying a booking token.',
      'Check whether per-plate pricing includes taxes (GST), DJ sound limit, and generator backup.',
      'Inspect parking capacity for cars and wedding buses during peak evening hours.',
      'Clarify outside catering, alcohol/corkage, and outside decorator charges in writing.',
      'Book weekend and wedding-season dates 3 to 6 months ahead for prime slots.'
    ],
    faqTemplates: [
      { question: 'What is the average price of a banquet hall in {city}?', answer: 'Banquet halls in {city} typically start around Rs {min_price} per plate and go up to Rs {max_price}+ depending on menu choices, AC hall size, and season.' },
      { question: 'Which are the best banquet halls in {city} for 300 guests?', answer: 'You can compare verified banquet halls in {city} with 300+ guest capacity across {areas}, complete with veg/non-veg plate rates and photos.' },
      { question: 'Are AC banquet halls near {area} in {city} available on PartyDial?', answer: 'Yes, filter banquet halls in {city} by locality such as {area}, AC availability, and budget to request free direct quotes.' },
      { question: 'How early should I book a banquet hall in {city}?', answer: 'For peak wedding dates (Nov–Feb and Apr–May), book 3 to 6 months in advance; birthday and corporate dates can often be booked 2 to 4 weeks ahead.' },
      { question: 'Can I get free quotes from banquet halls in {city}?', answer: 'Yes, click Get Free Quotes on PartyDial to receive direct pricing and availability from verified {city} banquet halls with zero brokerage.' }
    ]
  },
  {
    slug: 'wedding-venues',
    name: 'Wedding Venues',
    singular: 'Wedding Venue',
    title: 'Wedding Venues',
    shortDesc: 'Grand wedding destinations, shaadi halls, lawns, and heritage resorts for sangeet, mehendi, haldi, and reception.',
    aliases: ['Wedding Venue', 'Wedding Venues', 'Destination Wedding', 'Shaadi Venue', 'Wedding Garden', 'Mandap'],
    relatedSlugs: ['banquet-halls', 'marriage-gardens', 'hotels-resorts', 'resorts'],
    primaryKeywordTemplate: 'best wedding venues in {c}',
    relatedKeywords: [
      'best wedding venues in {c}',
      'wedding venues in {c}',
      'top wedding venues in {c}',
      'wedding halls in {c}',
      'shaadi venue in {c}',
      'shaadi hall in {c}',
      'wedding lawn in {c}',
      'wedding resort in {c}',
      'destination wedding venue in {c}',
      'luxury wedding venues in {c}',
      'budget wedding venues in {c}',
      'affordable wedding venues in {c}',
      'wedding venue price in {c}',
      'wedding venue packages in {c}',
      'wedding per plate rate in {c}',
      'sangeet venue in {c}',
      'mehendi venue in {c}',
      'haldi ceremony venue in {c}',
      'ring ceremony venue in {c}',
      'wedding reception venue in {c}',
      'outdoor wedding venue in {c}',
      'indoor AC wedding hall in {c}',
      'wedding venue with rooms in {c}',
      'wedding venue with catering in {c}',
      'wedding venue with decoration in {c}',
      'wedding venue for 200 guests in {c}',
      'wedding venue for 500 guests in {c}',
      'wedding venue for 1000 guests in {c}',
      'royal wedding venue in {c}',
      'verified wedding venues in {c}',
      'wedding venue near me {c}',
      'wedding venue booking in {c}'
    ],
    buyerTips: [
      'Verify minimum guest guarantee rules so you do not overpay for smaller ceremonies like haldi or mehendi.',
      'Check if rooms for bride, groom, and outstation guests are included or priced separately.',
      'Confirm music cut-off timings, baraat access, and cold-pyro/firework permissions.',
      'Ensure indoor rain-backup space is available if you choose an open wedding lawn.',
      'Review cancellation and date-rescheduling terms before paying the advance.'
    ],
    faqTemplates: [
      { question: 'What is the starting cost of wedding venues in {city}?', answer: 'Wedding venues in {city} start from Rs {min_price} per plate or flat venue rental, ranging up to Rs {max_price} for luxury destination packages.' },
      { question: 'Can I book one wedding venue in {city} for haldi, sangeet, and wedding?', answer: 'Many {city} wedding resorts and banquet complexes feature multiple indoor halls and lawns so you can host every ceremony at one property.' },
      { question: 'Which areas in {city} have the best wedding venues?', answer: 'Popular hubs for shaadi venues in {city} include {areas}, offering spacious parking and highway connectivity.' },
      { question: 'Do wedding venues in {city} allow outside decorators or DJs?', answer: 'Policies vary by property — some have empanelled vendors while others permit outside decor and DJs for a small royalty fee.' },
      { question: 'How do I get direct wedding venue quotes in {city}?', answer: 'Submit a single free inquiry on PartyDial and get direct callbacks and custom quotes from verified wedding venues in {city}.' }
    ]
  },
  {
    slug: 'marriage-gardens',
    name: 'Marriage Gardens',
    singular: 'Marriage Garden',
    title: 'Marriage Gardens',
    shortDesc: 'Expansive outdoor wedding gardens and open green lawns tailored for grand receptions and baraat processions.',
    aliases: ['Marriage Garden', 'Marriage Gardens', 'Wedding Garden', 'Marriage Lawn', 'Tent / Mandap'],
    relatedSlugs: ['party-lawns', 'wedding-venues', 'banquet-halls', 'farmhouses'],
    primaryKeywordTemplate: 'best marriage gardens in {c}',
    relatedKeywords: [
      'best marriage gardens in {c}',
      'marriage garden in {c}',
      'wedding garden in {c}',
      'top marriage gardens in {c}',
      'party lawn in {c}',
      'open lawn for wedding in {c}',
      'outdoor wedding venue in {c}',
      'marriage lawn booking in {c}',
      'marriage garden price in {c}',
      'marriage garden cost in {c}',
      'cheap marriage garden in {c}',
      'budget marriage garden in {c}',
      'luxury marriage garden in {c}',
      'garden for reception in {c}',
      'garden for sangeet in {c}',
      'garden for engagement in {c}',
      'marriage garden with hall in {c}',
      'marriage garden with rooms in {c}',
      'marriage garden with parking in {c}',
      'marriage garden with catering in {c}',
      'marriage garden with tent in {c}',
      'marriage garden for 300 guests in {c}',
      'marriage garden for 500 guests in {c}',
      'marriage garden for 1000 guests in {c}',
      'marriage garden for 1500 guests in {c}',
      'vatika in {c}',
      'wedding vatika booking in {c}',
      'open air wedding lawn in {c}',
      'marriage garden near me {c}',
      'marriage garden contact number {c}',
      'marriage garden photos and reviews in {c}',
      '{c} marriage garden rates'
    ],
    buyerTips: [
      'Always ask about covered pandal or waterproof tent backup in case of sudden hill weather.',
      'Confirm whether stage, mandap lighting, and power backup are bundled or charged separately.',
      'Check maximum baraat gathering space and dedicated valet or bus parking.',
      'Verify outdoor sound curfews (typically 10:00 PM) with local rules.',
      'Inspect washroom cleanliness and bridal dressing room proximity to the lawn.'
    ],
    faqTemplates: [
      { question: 'What is the booking price of a marriage garden in {city}?', answer: 'Marriage gardens in {city} range from Rs {min_price} to Rs {max_price} per plate or fixed lawn package depending on guest count and decor inclusions.' },
      { question: 'How many guests can marriage gardens in {city} accommodate?', answer: 'Most marriage gardens in {city} comfortably handle 200 to 1,500+ guests in floating and banquet seating layouts.' },
      { question: 'Are there marriage gardens near {area} in {city}?', answer: 'Yes, areas like {areas} feature large open marriage gardens with ample parking and easy city access.' },
      { question: 'Do marriage gardens in {city} include catering and tenting?', answer: 'You can find both full-package gardens with catering/decor and bare-space lawns allowing outside caterers.' },
      { question: 'How can I check available dates for marriage gardens in {city}?', answer: 'Use the Get Free Quotes form on PartyDial with your event date and guest size to check real-time availability.' }
    ]
  },
  {
    slug: 'hotels-resorts',
    name: 'Hotels & Resorts',
    singular: 'Hotel / Resort',
    title: 'Hotels & Resorts',
    shortDesc: 'Full-service hotels and luxury resorts offering banquet halls, overnight guest rooms, dining, and poolside lawns.',
    aliases: ['Hotel', 'Hotels', 'Hotels & Resorts', 'Resorts & Hotels', 'Hotel Banquet'],
    relatedSlugs: ['resorts', 'wedding-venues', 'banquet-halls', 'corporate-event-venues'],
    primaryKeywordTemplate: 'best hotels & resorts in {c}',
    relatedKeywords: [
      'best hotels & resorts in {c}',
      'hotels and resorts in {c}',
      'resorts for wedding in {c}',
      'hotels for party in {c}',
      'destination wedding resort in {c}',
      'resort for birthday party in {c}',
      'resort with banquet hall in {c}',
      'luxury resorts in {c} for events',
      'hotel banquet in {c}',
      'resort booking for party in {c}',
      '3 star party hotel in {c}',
      '4 star wedding hotel in {c}',
      '5 star luxury hotel banquet in {c}',
      'hotel banquet price in {c}',
      'hotel per plate rate in {c}',
      'resort wedding package in {c}',
      'hotel with lawn for wedding in {c}',
      'hotel with pool for party in {c}',
      'hotel for ring ceremony in {c}',
      'hotel for anniversary party in {c}',
      'hotel for cocktail night in {c}',
      'hotel for corporate conference in {c}',
      'residential wedding resort in {c}',
      'full resort buyout in {c}',
      'hotel with rooms for wedding guests in {c}',
      'affordable party hotels in {c}',
      'budget wedding hotels in {c}',
      'hotel banquet for 100 guests in {c}',
      'hotel banquet for 300 guests in {c}',
      'party hotel near me {c}',
      'verified hotels for events in {c}',
      'hotel and resort reviews in {c}'
    ],
    buyerTips: [
      'Compare combined room + meal packages against separate hall rental + per-plate pricing.',
      'Confirm complimentary bridal/host rooms and check-in/check-out flexibility.',
      'Ask about exclusive full-property buyouts for multi-day destination weddings.',
      'Verify poolside and terrace event noise limits if planning a late cocktail night.',
      'Check if taxes (12%–18% GST on rooms and F&B) are quoted inclusively or extra.'
    ],
    faqTemplates: [
      { question: 'What is the cost of hosting an event at hotels & resorts in {city}?', answer: 'Packages at hotels and resorts in {city} generally start around Rs {min_price} per plate and extend up to Rs {max_price} for premium residential packages.' },
      { question: 'Do hotels & resorts in {city} offer rooms along with banquet halls?', answer: 'Yes, most listed hotels and resorts in {city} offer bundled accommodation blocks along with indoor halls and lawns.' },
      { question: 'Which localities in {city} have good party hotels & resorts?', answer: 'Top clusters for hotels and resorts in {city} include {areas}.' },
      { question: 'Are corporate offsites and weddings both hosted at {city} resorts?', answer: 'Yes, you can filter properties by event type—whether wedding, birthday, or residential corporate conference.' },
      { question: 'How do I book a resort buyout in {city}?', answer: 'Request a free custom quote on PartyDial specifying your room count, dates, and guest capacity.' }
    ]
  },
  {
    slug: 'farmhouses',
    name: 'Farmhouses',
    singular: 'Farmhouse',
    title: 'Farmhouses',
    shortDesc: 'Private farmhouses with lush lawns, pools, and villas for intimate weddings, night parties, and family retreats.',
    aliases: ['Farmhouse', 'Farmhouses', 'Villa', 'Farmhouse with Pool'],
    relatedSlugs: ['party-lawns', 'resorts', 'birthday-party-venues', 'marriage-gardens'],
    primaryKeywordTemplate: 'best farmhouses in {c}',
    relatedKeywords: [
      'best farmhouses in {c}',
      'farmhouse for party in {c}',
      'farmhouse on rent in {c}',
      'farmhouse for birthday in {c}',
      'farmhouse for wedding in {c}',
      'farmhouse with pool in {c}',
      'farmhouse booking in {c}',
      'farmhouse for night party in {c}',
      'farmhouse price per day in {c}',
      'private farmhouse in {c}',
      'poolside farmhouse in {c}',
      'farmhouse for pool party in {c}',
      'farmhouse for bachelor party in {c}',
      'farmhouse for cocktail party in {c}',
      'farmhouse for haldi mehendi in {c}',
      'farmhouse for corporate outing in {c}',
      'farmhouse for house party in {c}',
      'farmhouse for New Year party in {c}',
      'farmhouse for Holi party in {c}',
      'farmhouse with rooms in {c}',
      'farmhouse with lawn in {c}',
      'farmhouse with DJ allowed in {c}',
      'BYOB farmhouse in {c}',
      'pet friendly farmhouse in {c}',
      'luxury villa farmhouse in {c}',
      'cheap farmhouse on rent in {c}',
      'budget farmhouse for party in {c}',
      'farmhouse for 50 guests in {c}',
      'farmhouse for 100 guests in {c}',
      'farmhouse for 300 guests in {c}',
      'farmhouse near me {c}',
      'verified party farmhouses in {c}'
    ],
    buyerTips: [
      'Check whether the booking is a flat daily villa rental or per-guest catering package.',
      'Ask clearly about late-night music rules, pool safety timings, and BYOB permission.',
      'Verify caretaker availability, security deposit refund timeline, and backup power.',
      'Inspect road approach and night lighting if guests are driving from city centers.',
      'Confirm linen, extra mattresses, and kitchen access for overnight family stays.'
    ],
    faqTemplates: [
      { question: 'What is the rent of a farmhouse for a party in {city}?', answer: 'Farmhouses in {city} typically start from Rs {min_price} per plate/package, with private overnight rentals varying by lawn size and pool access.' },
      { question: 'Can I book a farmhouse with a swimming pool in {city}?', answer: 'Yes, several farmhouses near {areas} in {city} feature private pools, lawns, and indoor bedrooms for pool and night parties.' },
      { question: 'Are outside catering and drinks allowed at {city} farmhouses?', answer: 'Many private farmhouses allow outside catering and BYOB setups, though some offer all-inclusive host packages.' },
      { question: 'How many guests fit in a party farmhouse in {city}?', answer: 'Intimate farmhouses suit 30 to 150 guests, while large estate farmhouses handle 300+ guests.' },
      { question: 'How do I get farmhouse prices in {city}?', answer: 'Send a free quote request on PartyDial with your date and guest count for direct owner pricing.' }
    ]
  },
  {
    slug: 'cafes-restaurants',
    name: 'Cafes & Restaurants',
    singular: 'Cafe / Restaurant',
    title: 'Cafes & Restaurants',
    shortDesc: 'Cozy cafes and dining restaurants with private party zones for birthdays, kitty parties, and anniversaries.',
    aliases: ['Cafe', 'Café', 'Restaurant', 'Cafe & Restaurant', 'Cafes & Restaurants', 'Cafés & Restaurants'],
    relatedSlugs: ['birthday-party-venues', 'rooftops-lounges', 'corporate-event-venues', 'banquet-halls'],
    primaryKeywordTemplate: 'best cafes & restaurants in {c}',
    relatedKeywords: [
      'best cafes & restaurants in {c}',
      'party restaurants in {c}',
      'restaurants for birthday party in {c}',
      'private dining in {c}',
      'cafe for small party in {c}',
      'restaurant with party hall in {c}',
      'kitty party venue in {c}',
      'candlelight dinner in {c}',
      'romantic restaurant in {c}',
      'family party restaurant in {c}',
      'veg party restaurant in {c}',
      'pure veg restaurant for party in {c}',
      'cafe booking for surprise party in {c}',
      'restaurant for anniversary dinner in {c}',
      'restaurant for baby shower in {c}',
      'restaurant for farewell party in {c}',
      'restaurant for corporate lunch in {c}',
      'restaurant buffet package in {c}',
      'restaurant party price per person in {c}',
      'affordable party cafes in {c}',
      'budget party restaurants in {c}',
      'luxury fine dining party in {c}',
      'cafe for 20 guests in {c}',
      'restaurant for 50 guests in {c}',
      'restaurant for 100 guests in {c}',
      'kids friendly party cafe in {c}',
      'live music restaurant in {c}',
      'outdoor garden cafe in {c}',
      'group dining booking in {c}',
      'party restaurant near me {c}',
      'verified party cafes in {c}',
      'best dining venues in {c}'
    ],
    buyerTips: [
      'Ask for a dedicated private dining section or exclusive floor so your group stays undisturbed.',
      'Compare fixed per-person buffet/starter packages versus a-la-carte minimum spend.',
      'Check if outside birthday cakes, balloon decor, and small acoustic setups are permitted.',
      'Confirm kids-friendly menu options and vegetarian/Jain preparation standards.',
      'Verify parking availability for weekend lunch and dinner slots.'
    ],
    faqTemplates: [
      { question: 'What is the per-person cost at party cafes & restaurants in {city}?', answer: 'Party packages at cafes and restaurants in {city} start around Rs {min_price} per person for snacks and meals.' },
      { question: 'Which cafes in {city} are best for kitty parties and small birthdays?', answer: 'Look around {areas} in {city} for cafes and restaurants offering private seating for 15 to 80 guests.' },
      { question: 'Do party restaurants in {city} allow custom cake and balloon decoration?', answer: 'Most cafes & restaurants in {city} welcome outside cakes and table decor; some also bundle decor packages.' },
      { question: 'Can I book private dining for 20–50 guests in {city}?', answer: 'Yes, filter by 0–50 guest capacity to find intimate dining halls and cafes in {city}.' },
      { question: 'How do I reserve a group table or party hall in {city}?', answer: 'Use Get Free Quotes on PartyDial to confirm slot availability and custom menu rates directly.' }
    ]
  },
  {
    slug: 'rooftops-lounges',
    name: 'Rooftops & Lounges',
    singular: 'Rooftop / Lounge',
    title: 'Rooftops & Lounges',
    shortDesc: 'Open-air rooftops, sky terraces, and vibrant lounges for cocktail nights, bachelor parties, and social mixers.',
    aliases: ['Rooftop', 'Rooftop Venue', 'Rooftop Venues', 'Lounge', 'Lounge / Bar', 'Club', 'Rooftops & Lounges'],
    relatedSlugs: ['cafes-restaurants', 'birthday-party-venues', 'djs', 'hotels-resorts'],
    primaryKeywordTemplate: 'best rooftops & lounges in {c}',
    relatedKeywords: [
      'best rooftops & lounges in {c}',
      'rooftop party venue in {c}',
      'rooftop restaurant in {c}',
      'terrace party in {c}',
      'lounge for party in {c}',
      'rooftop for birthday in {c}',
      'night party venue in {c}',
      'rooftop for anniversary in {c}',
      'bachelor party venue in {c}',
      'bachelorette party lounge in {c}',
      'cocktail party venue in {c}',
      'sky lounge in {c}',
      'open air terrace lounge in {c}',
      'club and lounge booking in {c}',
      'rooftop cafe for party in {c}',
      'rooftop with DJ in {c}',
      'rooftop bar package in {c}',
      'BYOB rooftop venue in {c}',
      'rooftop party price per head in {c}',
      'rooftop private booking in {c}',
      'rooftop for corporate mixer in {c}',
      'rooftop for engagement party in {c}',
      'rooftop for fresher party in {c}',
      'rooftop for New Year party in {c}',
      'hill view rooftop in {c}',
      'rooftop for 50 guests in {c}',
      'rooftop for 150 guests in {c}',
      'budget rooftop party place in {c}',
      'luxury lounge for events in {c}',
      'rooftop party venue near me {c}',
      'verified lounges in {c}',
      'weekend party club in {c}'
    ],
    buyerTips: [
      'Check whether the rooftop has a retractable canopy or covered backup for windy/rainy nights.',
      'Verify full-terrace buyout pricing versus minimum spend per guest on Friday/Saturday evenings.',
      'Confirm bar licensing, IMFL/craft drink packages, and age-entry rules for late-night events.',
      'Check elevator access for elderly guests and valet parking availability.',
      'Ask if an in-house DJ is included in the lounge package.'
    ],
    faqTemplates: [
      { question: 'How much does a rooftop party venue in {city} cost?', answer: 'Rooftop and lounge party packages in {city} generally range from Rs {min_price} to Rs {max_price} per person depending on food and bar inclusions.' },
      { question: 'Where can I find rooftop venues in {city}?', answer: 'Popular rooftop lounges in {city} are clustered near {areas} with scenic evening views.' },
      { question: 'Are rooftops in {city} good for bachelor parties and cocktail nights?', answer: 'Yes, rooftop terraces and lounges are top picks for cocktail mixers, anniversaries, and night celebrations.' },
      { question: 'What is the music closing time for rooftop lounges in {city}?', answer: 'Open terraces typically follow 10:00–11:00 PM outdoor music rules, with indoor lounges running later.' },
      { question: 'Can I request a private rooftop buyout in {city}?', answer: 'Yes, submit your preferred date and headcount via Get Free Quotes on PartyDial.' }
    ]
  },
  {
    slug: 'birthday-party-venues',
    name: 'Birthday Party Venues',
    singular: 'Birthday Party Venue',
    title: 'Birthday Party Venues',
    shortDesc: 'Fun, customizable halls, cafes, and pool lawns for kids’ birthdays, 1st milestones, and surprise celebrations.',
    aliases: ['Birthday Venues', 'Birthday Party', 'Birthday Party Venues', 'Kids Parties'],
    relatedSlugs: ['cafes-restaurants', 'banquet-halls', 'rooftops-lounges', 'decorators'],
    primaryKeywordTemplate: 'best birthday party venues in {c}',
    relatedKeywords: [
      'best birthday party venues in {c}',
      'birthday party venues in {c}',
      'kids birthday party places in {c}',
      'first birthday venue in {c}',
      '1st birthday celebration hall in {c}',
      'surprise party venue in {c}',
      'birthday party hall in {c}',
      'birthday venue near me {c}',
      'cheap birthday party venue in {c}',
      'budget birthday party places in {c}',
      'affordable birthday halls in {c}',
      'luxury birthday party venue in {c}',
      'theme birthday party in {c}',
      'birthday party packages in {c}',
      'birthday venue per plate price in {c}',
      'birthday venue for 30 guests in {c}',
      'birthday venue for 50 guests in {c}',
      'birthday venue for 100 guests in {c}',
      'birthday venue for 200 guests in {c}',
      'adult milestone birthday venue in {c}',
      '25th birthday party place in {c}',
      '50th birthday celebration hall in {c}',
      'poolside birthday venue in {c}',
      'rooftop birthday venue in {c}',
      'farmhouse birthday venue in {c}',
      'cafe for birthday party in {c}',
      'AC hall for birthday party in {c}',
      'birthday hall with decoration in {c}',
      'birthday party with magic show in {c}',
      'birthday venue with cake and food in {c}',
      'birthday party venue contact number {c}',
      'verified birthday places in {c}'
    ],
    buyerTips: [
      'Check if the venue offers kid-friendly menus, high chairs, and safe activity corners.',
      'Ask whether cartoon/theme backdrop decor, magician, or anchor setups are allowed.',
      'Compare lunch vs evening slot rates—afternoon birthday slots are often 15%–25% cheaper.',
      'Confirm cake-cutting charges (if bringing an outside custom designer cake).',
      'Ensure indoor AC seating is available for summer or winter celebrations.'
    ],
    faqTemplates: [
      { question: 'What are the average birthday party packages in {city}?', answer: 'Birthday party venues in {city} start from Rs {min_price} per plate for snacks + dinner packages up to Rs {max_price} for premium halls.' },
      { question: 'Which venues in {city} are best for kids’ birthday parties?', answer: 'You can explore family restaurants, indoor halls, and lawns near {areas} tailored for kids and 1st birthday parties.' },
      { question: 'Are small birthday venues for 30–50 guests available in {city}?', answer: 'Yes, use the 0–50 or 50–100 guest capacity filter to compare intimate cafes and mini party halls in {city}.' },
      { question: 'Can I bring my own birthday theme decorator in {city}?', answer: 'Many venues allow custom balloon and theme decorators; confirm if there is any setup timing window.' },
      { question: 'How quickly can I get birthday venue quotes in {city}?', answer: 'Click Get Free Quotes to receive multiple direct quotes from verified {city} venues.' }
    ]
  },
  {
    slug: 'corporate-event-venues',
    name: 'Corporate Event Venues',
    singular: 'Corporate Event Venue',
    title: 'Corporate Event Venues',
    shortDesc: 'Professional conference halls, seminar spaces, hotels, and offsite resorts equipped with AV, Wi-Fi, and dining.',
    aliases: ['Corporate Venues', 'Corporate Events', 'Corporate Event Venues', 'Convention Centre', 'Conference Hall'],
    relatedSlugs: ['hotels-resorts', 'banquet-halls', 'resorts', 'catering-services'],
    primaryKeywordTemplate: 'best corporate event venues in {c}',
    relatedKeywords: [
      'best corporate event venues in {c}',
      'corporate event venues in {c}',
      'conference hall in {c}',
      'seminar hall in {c}',
      'meeting room booking in {c}',
      'boardroom for corporate meeting in {c}',
      'team outing venue in {c}',
      'product launch venue in {c}',
      'brand launch hall in {c}',
      'corporate party venue in {c}',
      'office party venue in {c}',
      'annual day venue in {c}',
      'corporate dinner venue in {c}',
      'dealer meet hall in {c}',
      'business workshop venue in {c}',
      'training program hall in {c}',
      'convention centre in {c}',
      'auditorium for seminar in {c}',
      'residential corporate offsite in {c}',
      'team building resort in {c}',
      'corporate venue with projector in {c}',
      'conference hall with WiFi and AV in {c}',
      'corporate package per delegate in {c}',
      'corporate GST invoice venues in {c}',
      'conference hall for 50 people in {c}',
      'conference hall for 100 people in {c}',
      'conference hall for 300 people in {c}',
      'corporate networking lounge in {c}',
      'award ceremony venue in {c}',
      'corporate venue near me {c}',
      'business hotel banquet in {c}',
      'verified corporate spaces in {c}'
    ],
    buyerTips: [
      'Verify AV inclusions: projector/LED screen, cordless mics, podium, and high-speed Wi-Fi.',
      'Confirm seating style capacity (theatre, classroom, U-shape, or cluster) before finalizing.',
      'Check if GST-compliant corporate billing and tea/coffee break counters are included.',
      'Ensure quiet, sound-insulated halls when booking inside busy hotel properties.',
      'Ask about team-building lawn games and overnight stay blocks for offsites.'
    ],
    faqTemplates: [
      { question: 'What do corporate event venues in {city} charge per delegate?', answer: 'Conference and corporate party packages in {city} generally range from Rs {min_price} to Rs {max_price} per person depending on meals and AV gear.' },
      { question: 'Which venues in {city} have conference and seminar halls?', answer: 'Business hotels and banquet centers around {areas} offer theatre and cluster conference halls for 30 to 500+ delegates.' },
      { question: 'Can I book a team outing resort near {city}?', answer: 'Yes, filter Hotels & Resorts or Party Lawns in {city} for full-day or overnight team offsites.' },
      { question: 'Do corporate halls in {city} provide projector and mic setups?', answer: 'Most listed conference halls provide basic sound, projector/LED screens, and dedicated Wi-Fi on request.' },
      { question: 'Can I get an official GST quote for a corporate event in {city}?', answer: 'Yes, submit an inquiry via PartyDial to connect directly with venues that support corporate billing.' }
    ]
  },
  {
    slug: 'party-lawns',
    name: 'Party Lawns',
    singular: 'Party Lawn',
    title: 'Party Lawns',
    shortDesc: 'Open-air green party lawns for outdoor weddings, anniversaries, festive nights, and large social gatherings.',
    aliases: ['Party Lawn', 'Party Lawns', 'Outdoor Lawn', 'Open Lawn'],
    relatedSlugs: ['marriage-gardens', 'farmhouses', 'wedding-venues', 'decorators'],
    primaryKeywordTemplate: 'best party lawns in {c}',
    relatedKeywords: [
      'best party lawns in {c}',
      'party lawn in {c}',
      'top party lawns in {c}',
      'lawn for party in {c}',
      'open lawn booking in {c}',
      'lawn for birthday in {c}',
      'lawn for reception in {c}',
      'lawn for wedding in {c}',
      'lawn for sangeet in {c}',
      'lawn for haldi mehendi in {c}',
      'lawn for anniversary in {c}',
      'lawn for engagement in {c}',
      'party lawn price in {c}',
      'party lawn rent per day in {c}',
      'cheap party lawn in {c}',
      'budget party lawn in {c}',
      'luxury open party lawn in {c}',
      'mini party lawn for 100 guests in {c}',
      'party lawn for 300 guests in {c}',
      'party lawn for 500 guests in {c}',
      'party lawn for 1000 guests in {c}',
      'party lawn with covered hall in {c}',
      'party lawn with catering in {c}',
      'party lawn with rooms in {c}',
      'party lawn with parking in {c}',
      'outdoor green lawn in {c}',
      'festive gathering lawn in {c}',
      'Diwali Holi party lawn in {c}',
      'corporate annual party lawn in {c}',
      'party lawn near me {c}',
      'verified party lawns in {c}',
      'party lawn contact number {c}'
    ],
    buyerTips: [
      'Inspect lawn drainage, grass maintenance, and mosquito-fogging arrangements.',
      'Check if an adjacent covered hall or waterproof canopy is available for weather safety.',
      'Confirm floodlight/ambient lighting and generator capacity in the quoted rate.',
      'Verify setup start times so decorators can finish stage work well before guests arrive.',
      'Ask about dedicated catering prep area and clean service entry.'
    ],
    faqTemplates: [
      { question: 'What is the cost of booking a party lawn in {city}?', answer: 'Party lawns in {city} typically start at Rs {min_price} per plate or flat ground rental depending on location and guest count.' },
      { question: 'What occasions work best at party lawns in {city}?', answer: 'Open lawns are popular for weddings, receptions, sangeet nights, milestone birthdays, and Holi/Diwali gatherings.' },
      { question: 'Where are the top party lawns located in {city}?', answer: 'Major party lawns in {city} are situated around {areas} with wide approach roads and parking.' },
      { question: 'Can small groups of 100 guests book a party lawn in {city}?', answer: 'Yes, many properties offer sectioned mini lawns suitable for 80 to 150 guests.' },
      { question: 'How can I compare party lawn prices in {city}?', answer: 'Check starting prices directly on PartyDial listings or click Get Free Quotes for instant comparison.' }
    ]
  },
  {
    slug: 'resorts',
    name: 'Resorts',
    singular: 'Resort',
    title: 'Resorts',
    shortDesc: 'Scenic hill, riverside, and jungle resorts ideal for destination weddings, pool parties, and weekend getaways.',
    aliases: ['Resort', 'Resorts', 'Jungle Resort', 'Hill Resort', 'Riverside Resort'],
    relatedSlugs: ['hotels-resorts', 'wedding-venues', 'farmhouses', 'corporate-event-venues'],
    primaryKeywordTemplate: 'best resorts in {c}',
    relatedKeywords: [
      'best resorts in {c}',
      'resorts in {c} for party',
      'resort for wedding in {c}',
      'destination wedding resort in {c}',
      'resort for corporate outing in {c}',
      'riverside resort in {c}',
      'hill resort in {c} for events',
      'jungle resort in {c}',
      'resort for family function in {c}',
      'resort for birthday party in {c}',
      'resort for pool party in {c}',
      'resort for New Year party in {c}',
      'resort packages in {c}',
      'budget resort in {c}',
      'affordable party resort in {c}',
      'luxury event resort in {c}',
      '5 star resort for wedding in {c}',
      'boutique wedding resort in {c}',
      'resort with banquet hall in {c}',
      'resort with lawn in {c}',
      'resort with swimming pool in {c}',
      'resort with rooms booking in {c}',
      '2 day wedding package resort in {c}',
      'all inclusive event resort in {c}',
      'weekend getaway party resort in {c}',
      'resort for 100 guests in {c}',
      'resort for 300 guests in {c}',
      'resort for 500 guests in {c}',
      'pet friendly event resort in {c}',
      'resort near me {c}',
      'verified resorts in {c}',
      'resort reviews and prices in {c}'
    ],
    buyerTips: [
      'Ask whether full-resort buyout is mandatory for weddings or if partial lawn bookings are allowed.',
      'Confirm room inventory, extra-bed tariffs, and all-meal residential packages.',
      'Verify pool party timings, DJ permissions, and bonfire setups.',
      'Check travel distance and shuttle accessibility from the nearest railway station or highway.',
      'Review seasonal peak pricing (winter/summer weekends) early.'
    ],
    faqTemplates: [
      { question: 'What do party and wedding resorts in {city} cost?', answer: 'Event packages at resorts in {city} generally start around Rs {min_price} per plate or per-room residential tariff.' },
      { question: 'Are riverside and scenic resorts available near {city}?', answer: 'Yes, areas around {areas} feature resorts with open lawns, pools, and hillside or riverside backdrops.' },
      { question: 'Can we book a resort in {city} for a 2-day destination wedding?', answer: 'Most resorts in {city} specialize in 2-to-3 day residential weddings with in-house catering and rooms.' },
      { question: 'Do resorts in {city} host corporate offsites and team retreats?', answer: 'Yes, resorts offer conference spaces, outdoor lawns, and team activities for corporate outings.' },
      { question: 'How do I check resort availability in {city}?', answer: 'Request free quotes on PartyDial with your check-in dates and total guest count.' }
    ]
  },
  {
    slug: 'catering-services',
    name: 'Catering Services',
    singular: 'Caterer',
    title: 'Catering Services',
    shortDesc: 'Verified wedding and party caterers offering pure veg, non-veg, Jain, Kumaoni/Garhwali, and live food counters.',
    aliases: ['Catering', 'Catering Services', 'Caterers', 'In-house Catering', 'Outside Catering'],
    relatedSlugs: ['banquet-halls', 'marriage-gardens', 'party-lawns', 'event-planners'],
    primaryKeywordTemplate: 'best catering services in {c}',
    relatedKeywords: [
      'best catering services in {c}',
      'catering services in {c}',
      'caterers in {c}',
      'wedding caterers in {c}',
      'veg caterers in {c}',
      'pure veg catering in {c}',
      'non veg catering in {c}',
      'Jain food catering in {c}',
      'catering per plate price in {c}',
      'wedding catering cost in {c}',
      'buffet catering in {c}',
      'birthday party catering in {c}',
      'house party catering in {c}',
      'corporate catering in {c}',
      'office lunch catering in {c}',
      'engagement party catering in {c}',
      'housewarming catering in {c}',
      'mata ki chowki catering in {c}',
      'pooja bhandara catering in {c}',
      'halwai catering in {c}',
      'live chaat counter catering in {c}',
      'live food stall catering in {c}',
      'Kumaoni Garhwali catering in {c}',
      'luxury wedding catering in {c}',
      'budget catering services in {c}',
      'affordable caterers in {c}',
      'small party catering 50 plates in {c}',
      'outdoor event catering in {c}',
      'catering with crockery and staff in {c}',
      'best caterer near me {c}',
      'verified caterers in {c}',
      'caterer contact number {c}'
    ],
    buyerTips: [
      'Always schedule a menu tasting session and clarify exact per-plate item counts.',
      'Confirm whether service staff, crockery, chafing dishes, and ice/water are included.',
      'Ask about pure Jain or separate vegetarian kitchen counters if needed.',
      'Define the extra-plate billing buffer (e.g., 10% above minimum guarantee).',
      'Check hygiene standards and experience handling outdoor/lawn setups.'
    ],
    faqTemplates: [
      { question: 'What is the per plate catering price in {city}?', answer: 'Veg catering menus in {city} usually start near Rs {min_price} per plate, rising with live chaat, tandoor, and international counters.' },
      { question: 'Can I hire outside caterers for a birthday or house party in {city}?', answer: 'Yes, caterers in {city} serve small house gatherings of 25+ guests as well as grand 1,000+ guest weddings.' },
      { question: 'Do {city} caterers provide pure veg and regional menus?', answer: 'Many listed caterers prepare pure veg, Jain, Mughlai, Continental, and traditional Uttarakhandi Dham/dishes.' },
      { question: 'Are crockery and waiters included in per-plate quotes?', answer: 'Most full-service caterers include uniformed staff, standard crockery, and buffet setup—confirm before booking.' },
      { question: 'How can I compare catering rates in {city}?', answer: 'Click Get Free Quotes on PartyDial to request customized menu proposals from verified {city} partners.' }
    ]
  },
  {
    slug: 'event-planners',
    name: 'Event Planners',
    singular: 'Event Planner',
    title: 'Event Planners',
    shortDesc: 'End-to-end wedding planners, birthday organizers, and corporate event managers handling venues, vendors, and logistics.',
    aliases: ['Event Planner', 'Event Planners', 'Wedding Planner', 'Event Management'],
    relatedSlugs: ['decorators', 'wedding-venues', 'catering-services', 'djs'],
    primaryKeywordTemplate: 'best event planners in {c}',
    relatedKeywords: [
      'best event planners in {c}',
      'event planners in {c}',
      'wedding planners in {c}',
      'top wedding planners in {c}',
      'event management company in {c}',
      'event organisers in {c}',
      'birthday party planners in {c}',
      'kids birthday party organizer in {c}',
      'corporate event organisers in {c}',
      'destination wedding planner in {c}',
      'event planner price in {c}',
      'wedding planner packages in {c}',
      'affordable wedding planner in {c}',
      'budget event planner in {c}',
      'luxury wedding planner in {c}',
      'sangeet and mehendi organizer in {c}',
      'haldi event planner in {c}',
      'reception organizer in {c}',
      'anniversary party planner in {c}',
      'baby shower planner in {c}',
      'product launch organizer in {c}',
      'conference organizer in {c}',
      'college fest organizer in {c}',
      'private house party organizer in {c}',
      'turnkey wedding management in {c}',
      'day-of wedding coordinator in {c}',
      'artist and anchor booking in {c}',
      'event planning consultancy in {c}',
      'verified event planners in {c}',
      'event planner near me {c}',
      'event management contact number {c}',
      'event planner reviews in {c}'
    ],
    buyerTips: [
      'Clarify whether they charge a flat management fee or percentage of total vendor spend.',
      'Review real past event portfolios and client testimonials in Uttarakhand.',
      'Confirm on-site coordinator headcount on event days.',
      'Ask for itemized vendor quotes so venue, decor, and sound costs stay transparent.',
      'Verify vendor coordination experience at your shortlisted {city} venue.'
    ],
    faqTemplates: [
      { question: 'How much do event and wedding planners in {city} charge?', answer: 'Event planning packages in {city} vary by scale—from compact birthday organization to full multi-day destination wedding management.' },
      { question: 'Do event planners in {city} help shortlist venues too?', answer: 'Yes, planners coordinate venue booking, decor, artists, catering, and guest hospitality end-to-end.' },
      { question: 'Can I hire an event planner in {city} only for day-of coordination?', answer: 'Many planners offer modular partial-planning or day-of execution packages alongside turnkey plans.' },
      { question: 'Are birthday and corporate event organisers available in {city}?', answer: 'Yes, compare event professionals across {city} for corporate launches, kids’ themes, and anniversaries.' },
      { question: 'How do I get event planner proposals in {city}?', answer: 'Use Get Free Quotes on PartyDial to describe your event date, budget, and guest count.' }
    ]
  },
  {
    slug: 'decorators',
    name: 'Decorators',
    singular: 'Decorator',
    title: 'Decorators',
    shortDesc: 'Creative wedding mandap designers, floral stage artists, balloon theme stylists, and lighting decorators.',
    aliases: ['Decorator', 'Decorators', 'Decoration', 'Stage Decoration', 'Balloon Decoration'],
    relatedSlugs: ['event-planners', 'marriage-gardens', 'banquet-halls', 'birthday-party-venues'],
    primaryKeywordTemplate: 'best decorators in {c}',
    relatedKeywords: [
      'best decorators in {c}',
      'decorators in {c}',
      'wedding decorators in {c}',
      'flower decoration in {c}',
      'fresh floral decoration in {c}',
      'stage decoration in {c}',
      'birthday decorators in {c}',
      'balloon decoration in {c}',
      'home balloon decoration in {c}',
      'theme decoration in {c}',
      'kids birthday theme decor in {c}',
      'decoration price in {c}',
      'wedding decor packages in {c}',
      'mandap decoration in {c}',
      'varmala stage decoration in {c}',
      'haldi decoration in {c}',
      'mehendi decor backdrop in {c}',
      'sangeet stage lighting in {c}',
      'reception entrance decor in {c}',
      'anniversary room decoration in {c}',
      'baby shower decoration in {c}',
      'welcome baby home decor in {c}',
      'corporate stage backdrop in {c}',
      'car decoration for wedding in {c}',
      'candlelight setup decor in {c}',
      'tent and lighting decorators in {c}',
      'budget wedding decorators in {c}',
      'luxury floral designer in {c}',
      'outdoor lawn decorators in {c}',
      'decorators near me {c}',
      'verified event decorators in {c}',
      'decorator contact number {c}'
    ],
    buyerTips: [
      'Check if your selected venue permits outside decorators or charges a panel/royalty fee.',
      'Ask for a clear split between artificial vs fresh flowers and ambient truss lighting.',
      'Verify tear-down timings and electricity requirements with the venue manager.',
      'Get 3D mockups or reference photos for the mandap, varmala stage, and entrance.',
      'Confirm balloon & backdrop packages in writing for kids’ theme birthdays.'
    ],
    faqTemplates: [
      { question: 'What is the starting price for event decoration in {city}?', answer: 'Simple birthday or home decor starts affordably, while full floral mandap and reception stage decor scales with venue size and flower choices.' },
      { question: 'Can I book theme balloon decorators for birthdays in {city}?', answer: 'Yes, {city} decorators provide custom cartoon, pastel, and neon setups at homes, cafes, and banquet halls.' },
      { question: 'Do decorators in {city} provide wedding varmala and haldi setups?', answer: 'Yes, full wedding decor packages cover haldi, mehendi photobooths, varmala stages, and varmala entrances.' },
      { question: 'Should I check venue rules before hiring an outside decorator in {city}?', answer: 'Always verify if your venue requires in-house decor or charges an outside-vendor access fee.' },
      { question: 'How can I request decoration quotes in {city}?', answer: 'Send a free inquiry via PartyDial to connect with verified decorators and venues in {city}.' }
    ]
  },
  {
    slug: 'djs',
    name: 'DJs',
    singular: 'DJ',
    title: 'DJs',
    shortDesc: 'Professional wedding DJs, sangeet sound setups, LED dance floors, dhol artists, and corporate sound engineers.',
    aliases: ['DJ', 'DJs', 'DJ Allowed', 'Sound & DJ', 'Wedding DJ'],
    relatedSlugs: ['rooftops-lounges', 'banquet-halls', 'event-planners', 'decorators'],
    primaryKeywordTemplate: 'best djs in {c}',
    relatedKeywords: [
      'best djs in {c}',
      'DJ in {c}',
      'wedding DJ in {c}',
      'DJ for party in {c}',
      'DJ and sound in {c}',
      'DJ for birthday in {c}',
      'DJ price in {c}',
      'DJ booking charges in {c}',
      'DJ booking in {c}',
      'DJ for sangeet in {c}',
      'DJ for cocktail night in {c}',
      'DJ for reception in {c}',
      'DJ for haldi pool party in {c}',
      'DJ for college fresher party in {c}',
      'DJ for corporate party in {c}',
      'DJ for house party in {c}',
      'DJ with LED dance floor in {c}',
      'DJ with truss lighting in {c}',
      'DJ on wheels for baraat in {c}',
      'Punjabi dhol and DJ in {c}',
      'female DJ booking in {c}',
      'club DJ artist in {c}',
      'live percussion and DJ in {c}',
      'acoustic sound system rental in {c}',
      'JBL sound setup rent in {c}',
      'outdoor DJ system in {c}',
      'budget DJ for party in {c}',
      'affordable wedding DJ in {c}',
      'professional sound engineer in {c}',
      'DJ near me {c}',
      'verified DJs in {c}',
      'DJ contact number {c}'
    ],
    buyerTips: [
      'Confirm sound decibel and outdoor 10:00 PM curfew rules with your venue beforehand.',
      'Verify speaker wattage, wireless microphones, truss lighting, and LED wall inclusions.',
      'Ask whether your venue charges a DJ royalty fee for outside sound teams.',
      'Share your preferred Punjabi, Bollywood, Garhwali/Kumaoni, or EDM playlist early.',
      'Check if generator backup power at the venue supports heavy bass amplifiers.'
    ],
    faqTemplates: [
      { question: 'What is the booking price for a wedding or party DJ in {city}?', answer: 'DJ and sound rates in {city} depend on indoor vs outdoor speaker setup, truss lighting, and event duration.' },
      { question: 'Can I book a DJ with LED floor and dhol for sangeet in {city}?', answer: 'Yes, entertainment vendors in {city} offer complete sangeet setups including truss lights, smoke effects, and Punjabi dhol.' },
      { question: 'Are outdoor DJs allowed after 10 PM in {city}?', answer: 'Outdoor loudspeakers generally close at 10:00 PM per guidelines; indoor soundproof halls can often run later.' },
      { question: 'Do venues in {city} include an in-house DJ?', answer: 'Some banquet halls and lounges include basic DJ sound, while others let you bring your preferred DJ.' },
      { question: 'How do I book DJ & sound for my event in {city}?', answer: 'Submit your event details on PartyDial’s Get Free Quotes page to compare rates quickly.' }
    ]
  }
];

export const SEO_VARIABLE_BANK = {
  modifiers: ['best', 'top', 'top rated', 'popular', 'luxury', 'premium', 'affordable', 'cheap', 'budget', 'verified'],
  priceWords: ['price', 'cost', 'rates', 'charges', 'rent', 'per plate price', 'packages'],
  capacities: [50, 100, 200, 300, 500, 1000],
  events: [
    'wedding', 'engagement', 'sangeet', 'mehendi', 'haldi', 'reception', 'cocktail party',
    'birthday', 'kids birthday', 'first birthday', 'anniversary', 'bachelor party',
    'baby shower', 'mundan', 'kitty party', 'corporate meeting', 'conference',
    'product launch', 'team outing', 'New Year party', 'Diwali party', 'Holi party', 'farewell party'
  ],
  features: [
    'AC', 'non-AC', 'with rooms', 'with catering', 'with decoration', 'with DJ',
    'with parking', 'outdoor', 'indoor', 'poolside', 'with lawn', 'veg only',
    'pet friendly', 'hill view', 'riverside'
  ],
  actions: ['book', 'booking', 'compare', 'hire', 'rent', 'get quotes', 'check availability'],
  proximity: ['near me', 'nearby', 'near {area}', 'near railway station', 'near ISBT', 'near highway'],
  hinglish: ['{city} me banquet hall', '{city} marriage hall', 'shaadi venue', 'party lawn']
};

export const SEO_KEYWORDS = {
  modifiers: ['Best', 'Top', 'Cheap', 'Luxury', 'Budget', 'Verified', 'Affordable', 'Popular'],
  longTail: [
    'near me',
    'with price',
    'with photos',
    'reviews and ratings',
    'contact number',
    'for wedding',
    'for birthday party',
    'under 500'
  ]
};
