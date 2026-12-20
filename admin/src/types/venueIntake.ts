export interface CategoryOverrideRule {
  category: string;
  minimumGuests: string;
  minimumSpend: string;
  exclusiveBookingCompulsory: boolean;
  exclusiveFlatCharge: string;
  chargedOnMinimumGuarantee: boolean;
  customRuleSummary: string;
}

export interface WeekendPeakRow {
  occasion: "Weekends" | "Peak Season" | "Festivals";
  minimumGuests: string;
  minimumSpend: string;
  notes: string;
}

export interface RateSlabRow {
  slabLabel: string;
  weekday: string;
  weekend: string;
  peakSeason: string;
  offSeason: string;
}

export interface SpaceSlotTiming {
  enabled: boolean;
  start: string;
  end: string;
}

export interface VenueSpaceSpec {
  id: string;
  name: string;
  setting: "Indoor" | "Outdoor" | "Indoor + Outdoor";
  ac: "AC" | "Non-AC" | "Partial AC";
  coverType: "Covered" | "Open" | "Semi-Covered";
  floatingMin: string;
  floatingMax: string;
  banquetMin: string;
  banquetMax: string;
  theatreMin: string;
  theatreMax: string;
  canCombine: boolean;
  parallelEventsAllowed: boolean;
  slots: {
    lunch: SpaceSlotTiming;
    dinner: SpaceSlotTiming;
    night: SpaceSlotTiming;
    fullDay: SpaceSlotTiming;
    hourly: SpaceSlotTiming;
  };
  setupTime: string;
  extraHourCharge: string;
  musicCutoff: string;
  closingTime: string;
  spacePhotos: string[];
  // Per-space optional override for Step 3
  minimumGuestsOverride: string;
  minimumSpendOverride: string;
}

export interface MenuPackageItem {
  name: string;
  price: string;
  items: string;
}

export interface PaymentMilestoneRow {
  milestone: string;
  percent: string;
}

export interface CancellationSlabRow {
  windowLabel: string;
  refundPercent: string;
}

export interface VenueIntakePayload {
  venueId: string;
  status: "pending" | "in_progress" | "completed";
  visibility: {
    showMinimumRequirements: boolean;
    showPricingDisplay: boolean;
    showPaymentAndCancellation: boolean;
    showFoodAlcoholVendors: boolean;
    showFacilities: boolean;
    showDisallowedCategories: boolean;
    showBlackoutDates: boolean;
  };
  basics: {
    venueName: string;
    venueType: string;
    area: string;
    city: string;
    mapPin: string;
    landmark: string;
    contactName: string;
    contactMobile: string;
    contactWhatsapp: string;
    responseHours: string;
    spaceCount: number;
  };
  partyCategories: {
    allowedCategories: string[];
    mostPopularCategory: string;
    differentRulesPerCategory: boolean;
    disallowedCategories: string[];
    disallowedReason: string;
    dayTimeLimits: string;
  };
  categoryOverrides: CategoryOverrideRule[];
  minimumRequirements: {
    minimumGuests: string;
    pricingBasis: "guest_count" | "minimum_guarantee";
    chargedOnMinimumGuarantee: boolean;
    minimumSpendType: "F&B" | "Total Event";
    minimumSpend: string;
    exclusiveBookingCompulsory: boolean;
    exclusiveFlatCharge: string;
    fullResortBooking: boolean;
    minimumRooms: string;
    fullResortInclusivePrice: string;
    minimumNights: string;
    minimumBookingHours: string;
    minimumLeadTimeDays: string;
    weekendPeakTable: WeekendPeakRow[];
    acceptsSmallGroups: boolean;
    smallGroupPrice: string;
    smallGroupPricingMode: "Per-head rate" | "Flat package";
    guaranteeAppliesTo: "Food" | "Venue" | "Both Food & Venue";
    allowGuestAdjustmentLater: boolean;
    adjustmentAllowedDaysBefore: string;
  };
  spaces: VenueSpaceSpec[];
  blackoutDates: string;
  peakSeasonDates: string;
  pricingDisplay: {
    models: string[];
    rateTable: RateSlabRow[];
    vegRate: string;
    nonVegRate: string;
    jainRate: string;
    taxMode: "Inclusive of GST & Service Charge" | "Exclusive of GST & Service Charge" | "GST Extra, Service Charge Included";
    roomRate: string;
    freeRoomsIncluded: string;
    extraGuestCharge: string;
    discountsOffer: string;
    rentalAndCateringMode: "Charged together" | "Charged separately" | "Both options available";
  };
  paymentTerms: {
    tokenType: "percent" | "fixed";
    tokenAmount: string;
    paymentSchedule: PaymentMilestoneRow[];
    acceptedModes: string[];
    securityDepositAmount: string;
    securityDepositRefundDays: string;
    cancellationSlabs: CancellationSlabRow[];
    nonRefundablePortion: string;
    reschedulingRules: string;
    reschedulingFee: string;
    advanceAdjustableNewDate: boolean;
  };
  foodAlcoholVendors: {
    cateringPolicy: "In-house only" | "Outside allowed" | "Both";
    outsideCateringFeePerPlate: string;
    menuTypes: string[];
    menuPackages: MenuPackageItem[];
    alcoholPolicy: "Not allowed" | "In-house bar" | "BYOB allowed" | "In-house & BYOB";
    byobCorkageFee: string;
    decorPolicy: "In-house only" | "Outside allowed" | "Both";
    outsideDecorFee: string;
    djAllowed: boolean;
    musicTimeLimit: string;
    outsidePhotoMakeupAllowed: boolean;
    outsideVendorFee: string;
    fireworksAllowed: boolean;
    coldPyroAllowed: boolean;
    baraatAllowed: boolean;
  };
  facilities: {
    parkingCars: string;
    parkingBuses: string;
    powerBackup: boolean;
    acAvailable: boolean;
    wifiAvailable: boolean;
    stageAvailable: boolean;
    bridalRoomAvailable: boolean;
    liftAvailable: boolean;
    roomsCount: string;
    roomsAvgRate: string;
    checkInTime: string;
    checkOutTime: string;
    smokingAllowed: boolean;
    petsAllowed: boolean;
    kidsAllowed: boolean;
    outsideCakeAllowed: boolean;
    rateCardUrl: string;
    siteVisitTimings: string;
    declarationAccepted: boolean;
  };
  seoInternal: {
    seoKeywords: string;
    seoMetaDescription: string;
    internalCallNotes: string;
    verifiedByAgent: string;
  };
}

export function createBlankSpace(index: number): VenueSpaceSpec {
  return {
    id: `space-${index + 1}`,
    name: index === 0 ? "Main Banquet / Lawn" : `Space ${index + 1}`,
    setting: "Indoor",
    ac: "AC",
    coverType: "Covered",
    floatingMin: "",
    floatingMax: "",
    banquetMin: "",
    banquetMax: "",
    theatreMin: "",
    theatreMax: "",
    canCombine: false,
    parallelEventsAllowed: false,
    slots: {
      lunch: { enabled: true, start: "12:00", end: "16:00" },
      dinner: { enabled: true, start: "19:00", end: "23:30" },
      night: { enabled: false, start: "22:00", end: "02:00" },
      fullDay: { enabled: false, start: "09:00", end: "23:30" },
      hourly: { enabled: false, start: "", end: "" },
    },
    setupTime: "2 hours prior",
    extraHourCharge: "",
    musicCutoff: "22:00",
    closingTime: "23:30",
    spacePhotos: [],
    minimumGuestsOverride: "",
    minimumSpendOverride: "",
  };
}

export function createDefaultIntake(seed?: {
  venueId: string;
  venueName?: string;
  venueType?: string;
  city?: string;
  landmark?: string;
  contactName?: string;
  contactNumber?: string;
}): VenueIntakePayload {
  return {
    venueId: seed?.venueId || "",
    status: "pending",
    visibility: {
      showMinimumRequirements: true,
      showPricingDisplay: true,
      showPaymentAndCancellation: true,
      showFoodAlcoholVendors: true,
      showFacilities: true,
      showDisallowedCategories: true,
      showBlackoutDates: false,
    },
    basics: {
      venueName: seed?.venueName || "",
      venueType: seed?.venueType || "Banquet Hall",
      area: "",
      city: seed?.city || "",
      mapPin: "",
      landmark: seed?.landmark || "",
      contactName: seed?.contactName || "",
      contactMobile: seed?.contactNumber || "",
      contactWhatsapp: seed?.contactNumber || "",
      responseHours: "10:00 AM – 8:00 PM",
      spaceCount: 1,
    },
    partyCategories: {
      allowedCategories: [],
      mostPopularCategory: "",
      differentRulesPerCategory: false,
      disallowedCategories: [],
      disallowedReason: "",
      dayTimeLimits: "",
    },
    categoryOverrides: [],
    minimumRequirements: {
      minimumGuests: "",
      pricingBasis: "minimum_guarantee",
      chargedOnMinimumGuarantee: true,
      minimumSpendType: "F&B",
      minimumSpend: "",
      exclusiveBookingCompulsory: false,
      exclusiveFlatCharge: "",
      fullResortBooking: false,
      minimumRooms: "",
      fullResortInclusivePrice: "",
      minimumNights: "1",
      minimumBookingHours: "5",
      minimumLeadTimeDays: "7",
      weekendPeakTable: [
        { occasion: "Weekends", minimumGuests: "", minimumSpend: "", notes: "" },
        { occasion: "Peak Season", minimumGuests: "", minimumSpend: "", notes: "" },
        { occasion: "Festivals", minimumGuests: "", minimumSpend: "", notes: "" },
      ],
      acceptsSmallGroups: false,
      smallGroupPrice: "",
      smallGroupPricingMode: "Per-head rate",
      guaranteeAppliesTo: "Food",
      allowGuestAdjustmentLater: true,
      adjustmentAllowedDaysBefore: "3",
    },
    spaces: [createBlankSpace(0)],
    blackoutDates: "",
    peakSeasonDates: "",
    pricingDisplay: {
      models: ["Per Plate"],
      rateTable: [
        { slabLabel: "Up to 50 PAX", weekday: "", weekend: "", peakSeason: "", offSeason: "" },
        { slabLabel: "51 – 100 PAX", weekday: "", weekend: "", peakSeason: "", offSeason: "" },
        { slabLabel: "101 – 250 PAX", weekday: "", weekend: "", peakSeason: "", offSeason: "" },
        { slabLabel: "251 – 500 PAX", weekday: "", weekend: "", peakSeason: "", offSeason: "" },
        { slabLabel: "500+ PAX", weekday: "", weekend: "", peakSeason: "", offSeason: "" },
      ],
      vegRate: "",
      nonVegRate: "",
      jainRate: "",
      taxMode: "Exclusive of GST & Service Charge",
      roomRate: "",
      freeRoomsIncluded: "0",
      extraGuestCharge: "",
      discountsOffer: "",
      rentalAndCateringMode: "Charged together",
    },
    paymentTerms: {
      tokenType: "percent",
      tokenAmount: "25",
      paymentSchedule: [
        { milestone: "At Booking / Token", percent: "25" },
        { milestone: "30 Days Before Event", percent: "25" },
        { milestone: "7 Days Before Event", percent: "40" },
        { milestone: "Event Day", percent: "10" },
      ],
      acceptedModes: ["UPI", "NEFT", "Card", "Cash"],
      securityDepositAmount: "",
      securityDepositRefundDays: "3",
      cancellationSlabs: [
        { windowLabel: "More than 60 days before", refundPercent: "75" },
        { windowLabel: "30 – 60 days before", refundPercent: "50" },
        { windowLabel: "15 – 30 days before", refundPercent: "25" },
        { windowLabel: "Under 15 days before", refundPercent: "0" },
      ],
      nonRefundablePortion: "Token booking amount",
      reschedulingRules: "",
      reschedulingFee: "",
      advanceAdjustableNewDate: true,
    },
    foodAlcoholVendors: {
      cateringPolicy: "In-house only",
      outsideCateringFeePerPlate: "",
      menuTypes: ["Veg Only", "Non-Veg"],
      menuPackages: [{ name: "Standard Banquet Menu", price: "", items: "" }],
      alcoholPolicy: "Not allowed",
      byobCorkageFee: "",
      decorPolicy: "Both",
      outsideDecorFee: "",
      djAllowed: true,
      musicTimeLimit: "22:00",
      outsidePhotoMakeupAllowed: true,
      outsideVendorFee: "",
      fireworksAllowed: false,
      coldPyroAllowed: true,
      baraatAllowed: true,
    },
    facilities: {
      parkingCars: "",
      parkingBuses: "",
      powerBackup: true,
      acAvailable: true,
      wifiAvailable: true,
      stageAvailable: true,
      bridalRoomAvailable: true,
      liftAvailable: false,
      roomsCount: "",
      roomsAvgRate: "",
      checkInTime: "14:00",
      checkOutTime: "11:00",
      smokingAllowed: false,
      petsAllowed: false,
      kidsAllowed: true,
      outsideCakeAllowed: true,
      rateCardUrl: "",
      siteVisitTimings: "11:00 AM – 7:00 PM",
      declarationAccepted: false,
    },
    seoInternal: {
      seoKeywords: "",
      seoMetaDescription: "",
      internalCallNotes: "",
      verifiedByAgent: "",
    },
  };
}
