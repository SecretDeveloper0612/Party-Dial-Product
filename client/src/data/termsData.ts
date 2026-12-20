export interface TermsClause {
  id: string;
  text: string;
  link?: {
    label: string;
    href: string;
  };
}

export interface TermsSection {
  num: string;
  title: string;
  clauses: TermsClause[];
}

export const ACCOUNT_TERMS_SECTIONS: TermsSection[] = [
  {
    num: '1',
    title: 'Acceptance & Account Eligibility',
    clauses: [
      {
        id: '1.1',
        text: 'By creating a PartyDial account or browsing the Platform, you agree to these Account & Platform Terms, our Privacy Policy, and our Refund Policy. Together they form a binding agreement under the Indian Contract Act, 1872 and the Information Technology Act, 2000.',
      },
      {
        id: '1.2',
        text: 'You must be at least 18 years old and legally competent to enter into a contract to create an account, send venue inquiries, or use PartyDial services.',
      },
      {
        id: '1.3',
        text: 'When registering via mobile OTP, Google, or email, you must provide truthful and up-to-date details (name, phone number, email address). You are responsible for keeping your session and login credentials confidential and for all actions taken through your account.',
      },
    ],
  },
  {
    num: '2',
    title: 'Finding Venues for Your Parties & Events',
    clauses: [
      {
        id: '2.1',
        text: 'PartyDial helps account holders discover, compare, shortlist, and request quotes from banquet halls, resorts, hotels, farmhouses, lawns, cafés, and restaurants for weddings, birthdays, corporate events, and private parties.',
      },
      {
        id: '2.2',
        text: 'PartyDial acts strictly as a technology discovery and lead-facilitation marketplace under the Consumer Protection (E-Commerce) Rules, 2020. Any final venue booking, catering arrangement, pricing negotiation, advance deposit, cancellation, or service agreement is directly between you and the respective venue owner or partner.',
      },
      {
        id: '2.3',
        text: 'While PartyDial reviews venue partner profiles and listing information, we do not guarantee availability, pricing quotes, venue quality, statutory licences, or event execution by independent venues. Always verify venue capacity, licences, food/beverage rules, and refund terms directly with the venue before paying any venue booking advance.',
      },
    ],
  },
  {
    num: '3',
    title: 'Finding & Joining Live Parties',
    clauses: [
      {
        id: '3.1',
        text: 'Your PartyDial account also allows you to browse curated club nights, pool sundowners, house parties, concerts, and community RSVPs listed by venues and independent Hosts.',
      },
      {
        id: '3.2',
        text: 'When you proceed to book or RSVP to a listed party pass, separate Guest Booking Terms apply alongside these Account Terms (including entry rules, ID/age verification, 18% GST tax on paid tickets, and cancellation rules). Review the Party Booking Terms carefully at checkout.',
        link: {
          label: 'Read Party Booking Terms for Guests',
          href: '/terms/party-booking',
        },
      },
      {
        id: '3.3',
        text: 'If you decide to publish and host your own party using your account, separate Host Terms govern your event, KYC, statutory licences, 5% Host Fee settlement, and legal warranties.',
        link: {
          label: 'Read Terms & Conditions for Hosts',
          href: '/terms/host',
        },
      },
    ],
  },
  {
    num: '4',
    title: 'Fair Use & Prohibited Account Activity',
    clauses: [
      {
        id: '4.1',
        text: 'You must use your account solely for genuine venue discovery, event inquiries, party discovery, or authorised hosting. Automated scraping, spam inquiries, fake contact submissions, abusive reviews, impersonation, or unauthorized access attempts are strictly prohibited.',
      },
      {
        id: '4.2',
        text: 'Venue partners and master administrators are not permitted to use consumer accounts for unauthorized access or solicitation in breach of platform rules. PartyDial may suspend, restrict, or terminate accounts involved in misuse, fraud, or unlawful conduct.',
      },
    ],
  },
  {
    num: '5',
    title: 'Communications, Privacy & Data (DPDP Act, 2023)',
    clauses: [
      {
        id: '5.1',
        text: 'By submitting a venue quote inquiry or callback request, you consent to PartyDial sharing your inquiry details (name, contact info, event type, guest count, preferred date/budget) with relevant matching venues so they can respond directly.',
      },
      {
        id: '5.2',
        text: 'We process personal data in accordance with the Digital Personal Data Protection Act, 2023. You may review our data collection practices, update your profile, withdraw consent, or request data erasure under our Privacy Policy.',
        link: {
          label: 'View Privacy Policy',
          href: '/privacy',
        },
      },
    ],
  },
  {
    num: '6',
    title: 'Reviews, Photos & User Content',
    clauses: [
      {
        id: '6.1',
        text: 'Any venue review, rating, photo, or inquiry note you submit must be genuine, lawful, non-defamatory, and free of third-party copyright infringement.',
      },
      {
        id: '6.2',
        text: 'You grant PartyDial a non-exclusive, royalty-free licence to display public reviews and ratings on the Platform.',
      },
    ],
  },
  {
    num: '7',
    title: 'Intellectual Property & Platform Availability',
    clauses: [
      {
        id: '7.1',
        text: 'All trademarks, brand logos, software, interface elements, and curated content on PartyDial remain the exclusive property of PartyDial and its licensors.',
      },
      {
        id: '7.2',
        text: 'Platform access is provided on an “as is” and “as available” basis without warranties of uninterrupted availability.',
      },
    ],
  },
  {
    num: '8',
    title: 'Limitation of Liability',
    clauses: [
      {
        id: '8.1',
        text: 'To the fullest extent permitted by applicable Indian law, PartyDial shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or for disputes arising solely between account holders and third-party venues or event hosts outside paid transactions processed directly on PartyDial.',
      },
    ],
  },
  {
    num: '9',
    title: 'Grievance Redressal',
    clauses: [
      {
        id: '9.1',
        text: 'Grievance Officer (Rule 4(5), Consumer Protection E-Commerce Rules, 2020): Customer Trust & Grievance Desk, PartyDial | Address: Near Krishna Hospital, Subhash Nagar, Bhotia Parao, Haldwani, Uttarakhand 263139 | Email: support@partydial.com | Phone: +91 8679933302 | Working Hours: Mon–Fri, 9:00 AM – 6:00 PM IST.',
      },
      {
        id: '9.2',
        text: 'Complaints are acknowledged within 48 hours and resolved within one month of receipt.',
      },
    ],
  },
  {
    num: '10',
    title: 'Governing Law, Jurisdiction & Updates',
    clauses: [
      {
        id: '10.1',
        text: 'These Account Terms are governed by the laws of India. Subject to statutory consumer remedies under the Consumer Protection Act, 2019, courts at Agra, Uttar Pradesh hold exclusive jurisdiction.',
      },
      {
        id: '10.2',
        text: 'PartyDial may update these Terms periodically; continued use of your account constitutes acceptance of the revised Terms.',
      },
    ],
  },
];

export const GUEST_PARTY_TERMS_SECTIONS: TermsSection[] = [
  {
    num: '1',
    title: 'Acceptance and Eligibility',
    clauses: [
      {
        id: '1.1',
        text: 'By booking a party pass or RSVP on the PartyDial website or app (“Platform”), you agree to these Party Booking Terms, the Privacy Policy, and the Refund Policy. These form a binding contract under the Indian Contract Act, 1872 and the Information Technology Act, 2000.',
      },
      {
        id: '1.2',
        text: 'You must be 18 or older and legally able to contract. Minors may attend only events that allow minors, and only with a guardian who has booked and accepted responsibility.',
      },
      {
        id: '1.3',
        text: 'You must give accurate attendee details (name, phone number, and email). You are responsible for all booking activity on your account.',
      },
    ],
  },
  {
    num: '2',
    title: 'PartyDial is a Marketplace Only',
    clauses: [
      {
        id: '2.1',
        text: 'PartyDial is a technology intermediary. It is a marketplace e-commerce entity under the Consumer Protection (E-Commerce) Rules, 2020, and an intermediary under the IT Act.',
      },
      {
        id: '2.2',
        text: 'PartyDial does not organise, host, own, or control any party or event. The contract for attending an event is directly between you and the Host.',
      },
      {
        id: '2.3',
        text: 'PartyDial does not guarantee the quality, safety, or legality of an event, or that it will take place. It verifies Host details only as stated in clause 2.4.',
      },
      {
        id: '2.4',
        text: 'PartyDial conducts basic KYC and listing review of Hosts. This review is not a certification of the event or the venue.',
      },
    ],
  },
  {
    num: '3',
    title: 'Booking and Payment',
    clauses: [
      {
        id: '3.1',
        text: 'A booking is confirmed only when you receive a confirmation message or ticket with a QR code or booking ID.',
      },
      {
        id: '3.2',
        text: 'Applicable 18% GST tax is added to paid pass bookings at checkout, and you will see the complete final amount before you pay. Free RSVP passes incur ₹0.',
      },
      {
        id: '3.3',
        text: 'Payments go through RBI-authorised payment aggregators or gateways. PartyDial does not store full card or UPI credentials.',
      },
      {
        id: '3.4',
        text: 'Charges are not billed to you separately by PartyDial for the 5% Host Fee. The platform and payment gateway fee is deducted from the Host’s earnings.',
      },
      {
        id: '3.5',
        text: 'Tickets are personal to you. Reselling or transferring them for profit, or using bots, is prohibited. PartyDial may cancel such tickets without a refund.',
      },
    ],
  },
  {
    num: '4',
    title: 'Entry Conditions',
    clauses: [
      {
        id: '4.1',
        text: 'Age limits are set by the Host and the law. You must carry valid government photo ID. Entry can be refused without a refund if your ID is missing or you are under the age limit.',
      },
      {
        id: '4.2',
        text: 'Alcohol is served only by licensed persons or venues, and only to those of legal drinking age in that state (for example 21 or 25). Where an event is marked BYOB, you may bring alcohol only if the law and venue allow it, and you may not carry alcohol across state lines in breach of the law.',
      },
      {
        id: '4.3',
        text: 'Drugs, narcotics, and psychotropic substances are strictly banned under the NDPS Act, 1985. Weapons, explosives, and other illegal items are also banned.',
      },
      {
        id: '4.4',
        text: 'You must follow the venue’s rules, security checks, capacity limits, and instructions from staff or police. The Host or venue may refuse entry or remove you for misconduct, intoxication, or safety reasons, without a refund.',
      },
      {
        id: '4.5',
        text: 'Do not drive under the influence. You are solely responsible for your transport and conduct (Motor Vehicles Act, 1988).',
      },
      {
        id: '4.6',
        text: 'Harassment, discrimination, violence, and any conduct that outrages the modesty of a woman are prohibited. They may lead to a ban and criminal action under the Bharatiya Nyaya Sanhita, 2023.',
      },
    ],
  },
  {
    num: '5',
    title: 'Cancellations and Refunds',
    clauses: [
      {
        id: '5.1',
        text: 'If the Host cancels, the event is not held, or it is materially changed (date, venue, or lineup), you will get a full refund of the ticket price to the original payment method within 5–7 working days of the cancellation date.',
      },
      {
        id: '5.2',
        text: 'If you cancel, the refund depends on the Host’s policy shown on the listing (where no custom schedule is stated, standard tiers apply: 100% refund more than 7 days before the event, 50% from 3 to 7 days before, and none within 72 hours). Payment gateway charges on user-initiated cancellations may be non-refundable where disclosed at checkout.',
      },
      {
        id: '5.3',
        text: 'If an event is stopped partway for reasons the Host could have prevented, you may claim a pro-rata or partial refund. Where the cause is outside anyone’s control (force majeure), see clause 9.',
      },
      {
        id: '5.4',
        text: 'No refund is given if you are denied entry for breaching clause 4.',
      },
    ],
  },
  {
    num: '6',
    title: 'Safety and Risk',
    clauses: [
      {
        id: '6.1',
        text: 'You attend at your own risk. Parties involve crowds, noise, alcohol, and physical activity.',
      },
      {
        id: '6.2',
        text: 'To the extent the law allows, PartyDial is not liable for injury, loss, theft, or damage at an event. This does not limit liability that cannot be excluded by law, such as liability for death or personal injury caused by negligence or fraud.',
      },
      {
        id: '6.3',
        text: 'Report safety issues, harassment, or illegal activity to support@partydial.com or +91 8679933302 and, in an emergency, dial 112.',
      },
    ],
  },
  {
    num: '7',
    title: 'Photography and Content',
    clauses: [
      {
        id: '7.1',
        text: 'Events may be photographed or filmed. By attending, you agree that the Host or PartyDial may use such footage for promotion, unless the Host’s listing states otherwise.',
      },
      {
        id: '7.2',
        text: 'Reviews you post must be honest and based on real attendance. You grant PartyDial a non-exclusive, royalty-free licence to display them.',
      },
    ],
  },
  {
    num: '8',
    title: 'Privacy and Data (DPDP Act, 2023)',
    clauses: [
      {
        id: '8.1',
        text: 'PartyDial acts as a Data Fiduciary under the Digital Personal Data Protection Act, 2023. We collect only the data needed to run bookings, safety, fraud prevention, and legal compliance, and ask for your consent through a clear notice before processing.',
      },
      {
        id: '8.2',
        text: 'We share your name and booking details with the Host for entry and event communication. Hosts must treat this data strictly for that event.',
      },
      {
        id: '8.3',
        text: 'You may access, correct, or erase your data, withdraw consent, and nominate someone to act for you by writing to the Grievance Officer. See our Privacy Policy for details.',
        link: {
          label: 'View Privacy Policy',
          href: '/privacy',
        },
      },
    ],
  },
  {
    num: '9',
    title: 'Force Majeure',
    clauses: [
      {
        id: '9.1',
        text: 'Neither PartyDial nor the Host is liable for failure caused by events beyond reasonable control, such as natural disasters, epidemics, government orders, bans, riots, or power failure. In such cases, you will receive a refund as described in clause 5.1 where the event is cancelled.',
      },
    ],
  },
  {
    num: '10',
    title: 'Prohibited Conduct',
    clauses: [
      {
        id: '10.1',
        text: 'You must not give false information, make fraudulent chargebacks, scrape or hack the Platform, impersonate others, or use the Platform for any unlawful purpose. We may suspend or terminate your account for breach.',
      },
    ],
  },
  {
    num: '11',
    title: 'Intellectual Property',
    clauses: [
      {
        id: '11.1',
        text: 'All Platform content, logos, and software belong to PartyDial or its licensors. You may not copy or exploit them without written consent.',
      },
    ],
  },
  {
    num: '12',
    title: 'Limitation of Liability',
    clauses: [
      {
        id: '12.1',
        text: 'To the extent the law allows, PartyDial’s total liability to you for any claim related to a booking is limited to the amount you paid for that booking. PartyDial is not liable for indirect or consequential losses.',
      },
    ],
  },
  {
    num: '13',
    title: 'Grievance Redressal',
    clauses: [
      {
        id: '13.1',
        text: 'Grievance Officer: Customer Trust & Grievance Desk, PartyDial | Address: Near Krishna Hospital, Subhash Nagar, Bhotia Parao, Haldwani, Uttarakhand 263139 | Email: support@partydial.com | Phone: +91 8679933302 | Working Hours: Mon–Fri, 9:00 AM – 6:00 PM IST. We acknowledge complaints within 48 hours and resolve them within one month under Rule 4(5) of the Consumer Protection (E-Commerce) Rules, 2020.',
      },
    ],
  },
  {
    num: '14',
    title: 'Governing Law and Disputes',
    clauses: [
      {
        id: '14.1',
        text: 'Indian law governs these Terms.',
      },
      {
        id: '14.2',
        text: 'Parties will first try to settle disputes amicably within 30 days. Failing that, disputes will be settled by arbitration under the Arbitration and Conciliation Act, 1996, by a sole arbitrator appointed by PartyDial, with the seat in Agra and proceedings in English. Nothing in this clause limits your statutory right to approach a Consumer Commission under the Consumer Protection Act, 2019.',
      },
      {
        id: '14.3',
        text: 'Subject to clause 14.2, the courts at Agra, Uttar Pradesh have exclusive jurisdiction.',
      },
    ],
  },
  {
    num: '15',
    title: 'General',
    clauses: [
      {
        id: '15.1',
        text: 'PartyDial may change these Terms by posting updates, and continued use means you accept them. If any clause is invalid, the rest remains in force. These Terms are the entire booking agreement between you and PartyDial.',
      },
    ],
  },
];

export const HOST_TERMS_SECTIONS: TermsSection[] = [
  {
    num: '1',
    title: 'Definitions and Relationship',
    clauses: [
      {
        id: '1.1',
        text: '“Host” means any individual or entity that lists an event on PartyDial. “Event” means the party, gathering, or experience listed. “Gross Ticket Sales” means the total amount of paid tickets sold, as paid by guests.',
      },
      {
        id: '1.2',
        text: 'PartyDial is an intermediary and marketplace. It is not your employer, agent, partner, or the organiser of your Event. You are an independent contractor and the sole organiser of your Event.',
      },
      {
        id: '1.3',
        text: 'You are the seller of the service (the Event entry) to the guest. You are the “e-commerce participant” and PartyDial is the “e-commerce operator” for tax purposes.',
      },
    ],
  },
  {
    num: '2',
    title: 'Eligibility and KYC',
    clauses: [
      {
        id: '2.1',
        text: 'You must be 18 or older, be resident in India (or provide documents PartyDial specifies), and be able to contract.',
      },
      {
        id: '2.2',
        text: 'You must give true KYC details: PAN, Aadhaar or other government ID, address, bank account in your own name, and GSTIN where applicable. For companies, firms, and LLPs, you must give registration documents and authority proof.',
      },
      {
        id: '2.3',
        text: 'PartyDial may refuse, delay, or remove any listing or Host account if KYC is incomplete or suspicious.',
      },
      {
        id: '2.4',
        text: 'You must keep your details current and notify PartyDial of any change within 7 days.',
      },
    ],
  },
  {
    num: '3',
    title: 'Host Obligations and Warranties',
    clauses: [
      {
        id: '3.1',
        text: 'Listing accuracy: Your listing is true, complete, and not misleading. It covers date, time, venue address, description, lineup, inclusions, dress code, and rules.',
      },
      {
        id: '3.2',
        text: 'Ticket pricing: Prices are clear and final, tax-inclusive or tax-exclusive as stated, and you do not charge guests anything off-platform for entry that was not disclosed. You will not mislead guests with fake discounts or hidden charges (Consumer Protection Act, 2019 and the E-Commerce Rules, 2020).',
      },
      {
        id: '3.3',
        text: 'Age limits: You will set lawful age limits, check ID at entry, and not admit under-age persons to any area where alcohol is served or consumed.',
      },
      {
        id: '3.4',
        text: 'Alcohol and BYOB: You will clearly disclose whether alcohol is served, sold, complimentary, or BYOB. Alcohol will be sold or served only if you or the venue hold the licence required by state excise law (bar, club, one-day event, banquet licence, or special permit). You will not sell alcohol or allow BYOB where prohibited, and remain responsible for dry days and local restrictions.',
      },
      {
        id: '3.5',
        text: 'Music permissions: You will hold all licences for music played or performed at your Event, covering public performance and sound recording rights (e.g., IPRS, PPL, or Novex under the Copyright Act, 1957), and comply with noise-pollution rules and loudspeaker timings under the Noise Pollution (Regulation and Control) Rules, 2000.',
      },
      {
        id: '3.6',
        text: 'Venue capacity and safety: You will not sell more tickets than the lawful capacity of the venue, will comply with fire, building, structural, crowd management, emergency exit, first aid, and electrical safety requirements, and will hold written permission from the venue owner plus required police, fire, municipal, or local licences.',
      },
      {
        id: '3.7',
        text: 'Venue policies: You will follow the venue’s rules and any agreement with its owner.',
      },
      {
        id: '3.8',
        text: 'Lawful content: The Event will not involve illegal gambling, drugs, obscenity, trafficking, prostitution, hate speech, or any activity illegal under Indian law, including the NDPS Act, 1985, Immoral Traffic (Prevention) Act, 1956, Public Gambling Act or equivalent state laws, and Bharatiya Nyaya Sanhita, 2023.',
      },
      {
        id: '3.9',
        text: 'Guest safety: You will provide reasonable security and take reasonable steps against harassment, spiked drinks, and overcrowding, and must report any serious incident to PartyDial and the authorities immediately.',
      },
      {
        id: '3.10',
        text: 'Insurance: You should hold public liability insurance where the Event is large or high-risk.',
      },
      {
        id: '3.11',
        text: 'Taxes and other licences: You will obtain all other registrations required, including GST, entertainment tax where applicable, and FSSAI certification where food is sold.',
      },
      {
        id: '3.12',
        text: 'Ownership of content: You own or have rights to all images, logos, and text you upload, and they do not infringe anyone’s rights.',
      },
    ],
  },
  {
    num: '4',
    title: 'Platform Fee: 5% Host Fee',
    clauses: [
      {
        id: '4.1',
        text: 'PartyDial charges Hosts a 5% platform and payment gateway fee on Gross Ticket Sales.',
      },
      {
        id: '4.2',
        text: 'The fee is deducted from the Host’s gross paid ticket sales at payout and is not billed separately to guests.',
      },
      {
        id: '4.3',
        text: 'Applicable taxes: The 5% Host Fee is exclusive of applicable GST. PartyDial will charge GST on its Host Fee where applicable and issue a tax invoice to the Host.',
      },
      {
        id: '4.4',
        text: 'The fee applies only to paid tickets. Free or complimentary RSVP entries carry no fee.',
      },
      {
        id: '4.5',
        text: 'For refunded tickets, the Host Fee on those tickets is reversed, subject to non-recoverable payment gateway processing charges where incurred.',
      },
      {
        id: '4.6',
        text: 'PartyDial may change the fee for future listings after giving at least 15 days’ prior notice. Events already published keep the existing fee.',
      },
    ],
  },
  {
    num: '5',
    title: 'Payout Settlement',
    clauses: [
      {
        id: '5.1',
        text: 'Payouts are made on a T+1 basis, meaning one working day after the scheduled end date and time of the Event, unless cancelled or disputed.',
      },
      {
        id: '5.2',
        text: 'Payout equals Gross Ticket Sales less: (a) the 5% Host Fee (and applicable GST thereon), (b) refunds and chargebacks, (c) tax deducted at source (TDS), and (d) any other amount owed to PartyDial.',
      },
      {
        id: '5.3',
        text: 'Payouts go only to the verified bank account or UPI ID in the Host’s own name. PartyDial is not liable for delay caused by wrong details, bank holidays, or gateway delays.',
      },
      {
        id: '5.4',
        text: 'Holds and reserves: PartyDial may delay, withhold, or set off payouts where there is a dispute, complaint, suspected fraud, chargeback risk, law-enforcement or court order, cancellation, breach of these Terms, or incomplete KYC.',
      },
      {
        id: '5.5',
        text: 'Cancelled Events: If an Event is cancelled or not held as promised, all ticket money is refunded to guests and no payout is made. PartyDial may recover any non-refundable gateway costs and refunds paid.',
      },
      {
        id: '5.6',
        text: 'Where a refund or chargeback is made after payout, you must repay PartyDial within 7 days, failing which PartyDial may recover it from future payouts.',
      },
      {
        id: '5.7',
        text: 'Funds are held under arrangements with an RBI-authorised payment aggregator, and PartyDial does not pay interest on them.',
      },
    ],
  },
  {
    num: '6',
    title: 'Taxes',
    clauses: [
      {
        id: '6.1',
        text: 'TDS: Under Section 194-O of the Income-tax Act, 1961 (or successor provisions in force), an e-commerce operator deducts tax at source at 1% (or higher where PAN is missing) of gross facilitated sales and issues TDS certificates where applicable.',
      },
      {
        id: '6.2',
        text: 'GST: You are solely responsible for your own GST registration, collection, and payment on tickets where required, and for providing valid GSTIN details for e-commerce TCS compliance.',
      },
      {
        id: '6.3',
        text: 'You are solely responsible for all income tax, GST, and statutory taxes on your earnings.',
      },
    ],
  },
  {
    num: '7',
    title: 'Cancellation, Changes and Refunds by Host',
    clauses: [
      {
        id: '7.1',
        text: 'You must tell PartyDial immediately of any cancellation, venue change, reschedule, or material change.',
      },
      {
        id: '7.2',
        text: 'The refund policy chosen at listing applies and cannot be changed after tickets are sold, except in the guest’s favour.',
      },
      {
        id: '7.3',
        text: 'If you cancel without valid reason, PartyDial may suspend your account and recover administrative and payment processing costs incurred.',
      },
      {
        id: '7.4',
        text: 'Force majeure and government orders: guests are refunded, and the Host Fee is not charged on refunded tickets.',
      },
    ],
  },
  {
    num: '8',
    title: 'Check-In and Conduct at the Event',
    clauses: [
      {
        id: '8.1',
        text: 'You must use PartyDial’s ticket scanning or verification tool at entry and check valid government ID for age-restricted access.',
      },
      {
        id: '8.2',
        text: 'You are responsible for your staff, performers, vendors, and security, and must follow labour and safety laws.',
      },
      {
        id: '8.3',
        text: 'You must not collect additional off-platform entry payments from guests for listed tickets or redirect guests to avoid the fee; doing so allows suspension and recovery of the fee due.',
      },
    ],
  },
  {
    num: '9',
    title: 'Indemnity',
    clauses: [
      {
        id: '9.1',
        text: 'You agree to indemnify and hold harmless PartyDial, its directors, employees, and partners from all claims, losses, penalties, fines, and legal costs arising from your Event, breach of these Terms or any law, injury or death at your Event, unlicensed alcohol, music, or venue use, infringement of rights, or your negligence or misconduct.',
      },
    ],
  },
  {
    num: '10',
    title: 'Liability and Disclaimers',
    clauses: [
      {
        id: '10.1',
        text: 'PartyDial does not guarantee any number of bookings or revenue.',
      },
      {
        id: '10.2',
        text: 'To the extent the law allows, PartyDial’s total liability to you is limited to the fees it earned from you in the 3 months before the claim.',
      },
      {
        id: '10.3',
        text: 'PartyDial is not liable for the Host’s acts or omissions, or for any incident at the Event.',
      },
    ],
  },
  {
    num: '11',
    title: 'Compliance with Law and Cooperation',
    clauses: [
      {
        id: '11.1',
        text: 'PartyDial may remove listings and disclose information to authorities as required under the IT Act, 2000 and the Intermediary Guidelines and Digital Media Ethics Code Rules, 2021 upon lawful orders or valid complaints.',
      },
      {
        id: '11.2',
        text: 'You must cooperate with investigations and give police, excise, fire, and municipal authorities full access.',
      },
      {
        id: '11.3',
        text: 'You will not hold PartyDial responsible for enforcement actions taken by authorities against your Event.',
      },
    ],
  },
  {
    num: '12',
    title: 'Guest Data (DPDP Act, 2023 & Rules, 2025)',
    clauses: [
      {
        id: '12.1',
        text: 'You may receive guest data only to run your Event. Under the DPDP Act, 2023, you must keep it secure, use it solely for that Event, never sell it, never send unsolicited marketing without separate consent, delete it when no longer needed, and report any breach to PartyDial immediately.',
      },
      {
        id: '12.2',
        text: 'PartyDial’s consent notice under the DPDP Act, 2023 and DPDP Rules, 2025 applies to guest data shared for Event management.',
      },
    ],
  },
  {
    num: '13',
    title: 'Intellectual Property and Licence',
    clauses: [
      {
        id: '13.1',
        text: 'You grant PartyDial a worldwide, non-exclusive, royalty-free licence to use your name, logo, photos, and event content to display and promote your Event.',
      },
    ],
  },
  {
    num: '14',
    title: 'Suspension and Termination',
    clauses: [
      {
        id: '14.1',
        text: 'PartyDial may suspend or terminate your account or any listing at once without notice for breach, illegal activity, safety risk, repeated complaints, fraud, or legal mandate.',
      },
      {
        id: '14.2',
        text: 'You may close your account after all Events are completed and all payouts and refunds are settled.',
      },
      {
        id: '14.3',
        text: 'Clauses on fees, payments, indemnity, liability, governing law, and data survive termination.',
      },
    ],
  },
  {
    num: '15',
    title: 'Grievance Redressal',
    clauses: [
      {
        id: '15.1',
        text: 'Grievance Officer (Rule 4(5), Consumer Protection E-Commerce Rules, 2020): Customer Trust & Grievance Desk, PartyDial | Near Krishna Hospital, Subhash Nagar, Bhotia Parao, Haldwani, Uttarakhand 263139 | Email: support@partydial.com | Phone: +91 8679933302 (Mon–Fri, 9:00 AM – 6:00 PM IST). Complaints are acknowledged within 48 hours and resolved within one month.',
      },
    ],
  },
  {
    num: '16',
    title: 'Governing Law and Disputes',
    clauses: [
      {
        id: '16.1',
        text: 'Indian law applies. Disputes go first to good-faith negotiation (30 days), then to arbitration under the Arbitration and Conciliation Act, 1996, by a sole arbitrator seated in Agra in English. Courts at Agra, Uttar Pradesh have exclusive jurisdiction.',
      },
    ],
  },
  {
    num: '17',
    title: 'General',
    clauses: [
      {
        id: '17.1',
        text: 'These Terms are the entire agreement with the Host. PartyDial may amend them with notice. Hosts may not assign their rights. Notices are given by email or in-app. Failure to enforce a right is not a waiver, and invalidity of one clause leaves the rest valid.',
      },
    ],
  },
];
