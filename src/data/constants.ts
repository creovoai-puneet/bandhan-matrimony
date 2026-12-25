import { FilterState, PlanInfo } from '../types';

export const CITIES = [
  'All',
  'Mumbai',
  'Delhi NCR',
  'Bengaluru',
  'Pune',
  'Hyderabad',
  'Chennai',
  'Jaipur',
  'Ahmedabad',
  'Chandigarh',
  'Kolkata',
  'Lucknow',
];

export const RELIGIONS = [
  'All',
  'Hindu',
  'Muslim',
  'Sikh',
  'Christian',
  'Jain',
  'Buddhist',
];

export const EDUCATIONS = [
  'All',
  'B.Tech / B.E.',
  'MBA / PGDM',
  'MBBS / MD',
  'M.Tech / M.S.',
  'CA / CS',
  'LLB / LLM',
  'B.Arch / M.Arch',
  'M.Sc / Ph.D',
];

export const MARITAL_STATUSES = [
  'All',
  'Never Married',
  'Divorced',
  'Widowed',
];

export const DIETS = [
  'All',
  'Vegetarian',
  'Eggetarian',
  'Non-Vegetarian',
  'Jain',
  'Vegan',
];

export const DEFAULT_FILTERS: FilterState = {
  searchQuery: '',
  ageMin: 21,
  ageMax: 40,
  city: 'All',
  religion: 'All',
  education: 'All',
  maritalStatus: 'All',
  verifiedOnly: false,
  diet: 'All',
  genderFilter: 'all',
};

export const PLANS: PlanInfo[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Shuruat ke liye essential features',
    priceMonthly: '₹0',
    priceDuration: 'Forever Free',
    badgeColor: '#5F6670',
    features: [
      'Rozana 5 connect requests bhejein',
      'Basic search & smart filters',
      'Mutual matches ke saath chat preview',
      'Full profile & family details dekhein',
    ],
  },
  {
    id: 'gold',
    name: 'Bandhan Gold',
    tagline: 'Most Popular · 3× zyada responses',
    priceMonthly: '₹1,499',
    priceDuration: '3 months · Play Billing / UPI',
    badgeColor: '#C98F21',
    highlighted: true,
    features: [
      'Unlimited connect requests bhejein',
      'Sabhi mutual matches se unlimited chat',
      'Private Voice & Video Calling (number hidden)',
      'Search results mein priority boost',
      'Gold badge & contact request access',
    ],
  },
  {
    id: 'platinum',
    name: 'Bandhan Select',
    tagline: 'Assisted matchmaking & top visibility',
    priceMonthly: '₹3,999',
    priceDuration: '6 months · Play Billing / UPI',
    badgeColor: '#D8315B',
    features: [
      'Gold ke sabhi features (Voice & Video Call included)',
      'Dedicated relationship advisor (mock)',
      'Top spotlight placement in discovery',
      'Verified Priority Badge highlight',
      'Family introduction call scheduling',
    ],
  },
];

export const PLAN_AMOUNTS: Record<PlanInfo['id'], number> = {
  free: 0,
  gold: 1499,
  platinum: 3999,
};

// Linked GPay / UPI ID for Bandhan Matrimony
export const DEFAULT_MERCHANT_UPI = 'takkar.puneet123-2@okicici';
export const DEFAULT_MERCHANT_NAME = 'Bandhan Matrimony';

export const ICEBREAKERS = [
  'Namaste! Aapka profile kaafi achha laga. Kya hum baat kar sakte hain?',
  'Hi! Hamari family ko aapka background pasand aaya. Weekend par connect karein?',
  'Hello! Aapko free time mein kya karna pasand hai?',
  'Namaste! Kya aap family values aur career balance ke baare mein apne views share karenge?',
];

export const SMART_REPLIES = [
  'Namaste! Dhanyawad message karne ke liye. Mujhe bhi aapka profile kaafi genuine aur positive laga.',
  'Zaroor! Main weekend par free hoon, hum aur achhe se baat kar sakte hain.',
  'Bahut accha laga sunkar. Main family se bhi aapka profile discuss karunga/karungi.',
  'Haan bilkul, mujhe music, travel aur family time spend karna bahut pasand hai. Aapke hobbies kya hain?',
  'Aapka point bilkul sahi hai. Mutual respect aur understanding mere liye sabse important hai.',
];
