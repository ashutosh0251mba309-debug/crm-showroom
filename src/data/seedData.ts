import type {
  ActivityEntry,
  Customer,
  CustomerFollowUp,
  Deal,
  DealStage,
  FeedbackEntry,
  FollowUpChannel,
  FollowUpPriority,
  FollowUpStatus,
  FollowUpType,
  FuelPreference,
  Lead,
  LeadSource,
  LeadStatus,
  NewsArticle,
  PurchaseTimeline,
  ServiceStatus,
  ServiceType,
  ServiceVisit,
  ShowroomUser,
  TestDrive,
  TestDriveStatus,
  UpcomingCar,
  Vehicle,
} from '../types/crm';

export const DEFAULT_SHOWROOM_USERS: ShowroomUser[] = [
  {
    id: 'exec_1',
    name: 'Anil Sharma',
    role: 'Sales Executive',
    email: 'anil.sharma@driveiq.local',
    phone: '9820110001',
    monthlyTarget: 8,
    active: true,
    avatarInitials: 'AS',
  },
  {
    id: 'exec_2',
    name: 'Pooja Mehta',
    role: 'Sales Executive',
    email: 'pooja.mehta@driveiq.local',
    phone: '9820110002',
    monthlyTarget: 8,
    active: true,
    avatarInitials: 'PM',
  },
  {
    id: 'exec_3',
    name: 'Karan Singh',
    role: 'Sales Executive',
    email: 'karan.singh@driveiq.local',
    phone: '9820110003',
    monthlyTarget: 7,
    active: true,
    avatarInitials: 'KS',
  },
  {
    id: 'exec_4',
    name: 'Sneha Iyer',
    role: 'Sales Executive',
    email: 'sneha.iyer@driveiq.local',
    phone: '9820110004',
    monthlyTarget: 8,
    active: true,
    avatarInitials: 'SI',
  },
  {
    id: 'exec_5',
    name: 'Vikram Rao',
    role: 'Sales Executive',
    email: 'vikram.rao@driveiq.local',
    phone: '9820110005',
    monthlyTarget: 7,
    active: true,
    avatarInitials: 'VR',
  },
  {
    id: 'mgr_1',
    name: 'Meera Kapoor',
    role: 'Showroom Manager',
    email: 'meera.kapoor@driveiq.local',
    phone: '9820110010',
    monthlyTarget: 35,
    active: true,
    avatarInitials: 'MK',
  },
  {
    id: 'cr_1',
    name: 'Ritu Verma',
    role: 'Customer Relations',
    email: 'ritu.verma@driveiq.local',
    phone: '9820110011',
    monthlyTarget: 25,
    active: true,
    avatarInitials: 'RV',
  },
  {
    id: 'adm_1',
    name: 'Arjun Malhotra',
    role: 'Admin',
    email: 'arjun.malhotra@driveiq.local',
    phone: '9820110012',
    monthlyTarget: 0,
    active: true,
    avatarInitials: 'AM',
  },
];

export const DEFAULT_SHOWROOM_VEHICLES: Vehicle[] = [
  {
    id: 'veh_1',
    name: 'Nova Spark LXi Petrol',
    variant: '1.2L DualJet MT',
    bodyType: 'Hatchback',
    fuelType: 'Petrol',
    transmission: 'Manual',
    exShowroomPrice: 620000,
    stock: 8,
    imageUrl: '/src/assets/images/nova_spark_petrol_1796470749916.jpg',
    mileageOrRange: '22.4 km/l',
    engineOrBattery: '1197 cc, 4-Cyl Petrol',
    waitingWeeks: 1,
  },
  {
    id: 'veh_2',
    name: 'Nova Spark ZXi CNG',
    variant: '1.2L Bi-Fuel Smart CNG',
    bodyType: 'Hatchback',
    fuelType: 'CNG',
    transmission: 'Manual',
    exShowroomPrice: 740000,
    stock: 5,
    imageUrl: '/src/assets/images/nova_spark_cng_1796470749905.jpg',
    mileageOrRange: '31.5 km/kg',
    engineOrBattery: '1197 cc Bi-Fuel CNG',
    waitingWeeks: 2,
  },
  {
    id: 'veh_3',
    name: 'Nova Aria VXi Petrol',
    variant: '1.5L i-VTEC Executive Sedan',
    bodyType: 'Sedan',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    exShowroomPrice: 1090000,
    stock: 4,
    imageUrl: '/src/assets/images/nova_aria_sedan_1796470750645.jpg',
    mileageOrRange: '18.6 km/l',
    engineOrBattery: '1498 cc CVT Petrol',
    waitingWeeks: 2,
  },
  {
    id: 'veh_4',
    name: 'Nova Terra ZX Petrol',
    variant: '1.5L Turbo GDi SUV',
    bodyType: 'SUV',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    exShowroomPrice: 1380000,
    stock: 6,
    imageUrl: '/src/assets/images/nova_terra_petrol_1796470750846.jpg',
    mileageOrRange: '16.9 km/l',
    engineOrBattery: '1482 cc Turbo Petrol',
    waitingWeeks: 3,
  },
  {
    id: 'veh_5',
    name: 'Nova Terra ZX Diesel',
    variant: '2.0L Multijet Torque SUV',
    bodyType: 'SUV',
    fuelType: 'Diesel',
    transmission: 'Automatic',
    exShowroomPrice: 1520000,
    stock: 3,
    imageUrl: '/src/assets/images/nova_terra_diesel_1796470751438.jpg',
    mileageOrRange: '19.8 km/l',
    engineOrBattery: '1956 cc Turbo Diesel',
    waitingWeeks: 4,
  },
  {
    id: 'veh_6',
    name: 'Nova Volt Premium EV',
    variant: '62 kWh Long-Range AWD',
    bodyType: 'EV Crossover',
    fuelType: 'EV',
    transmission: 'Single-Speed EV',
    exShowroomPrice: 1750000,
    stock: 2,
    imageUrl: '/src/assets/images/nova_volt_ev_1796470751405.jpg',
    mileageOrRange: '485 km / charge',
    engineOrBattery: '62 kWh LFP Battery',
    waitingWeeks: 5,
  },
];

function daysOffsetISO(daysDelta: number, hour = 11, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysDelta);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function daysOffsetDate(daysDelta: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysDelta);
  return d.toISOString().slice(0, 10);
}

interface RawCustomerSeed {
  firstName: string;
  lastName: string;
  phone: string;
  city: string;
  address: string;
  ownedVehicleIds: string[];
  ownerId: string;
  daysAgo: number;
  preferredFuel: FuelPreference;
  kycVerified: boolean;
  notes: string;
}

const CUSTOMER_SEEDS: RawCustomerSeed[] = [
  {
    firstName: 'Aarav',
    lastName: 'Deshmukh',
    phone: '9820410101',
    city: 'Mumbai',
    address: '402 Sea Breeze Towers, Bandra West, Mumbai',
    ownedVehicleIds: ['veh_6', 'veh_3'],
    ownerId: 'exec_1',
    daysAgo: 18,
    preferredFuel: 'EV',
    kycVerified: true,
    notes: 'Corporate tech founder; installed 7.4kW home wallbox and interested in fleet EV expansion.',
  },
  {
    firstName: 'Priya',
    lastName: 'Nair',
    phone: '9845120202',
    city: 'Bengaluru',
    address: '18 Indiranagar 12th Main, Bengaluru',
    ownedVehicleIds: ['veh_4'],
    ownerId: 'exec_2',
    daysAgo: 26,
    preferredFuel: 'Petrol',
    kycVerified: true,
    notes: 'Prefers automatic SUV for weekend highway trips to Coorg.',
  },
  {
    firstName: 'Rohan',
    lastName: 'Kulkarni',
    phone: '9822330303',
    city: 'Pune',
    address: '714 Blue Ridge Township, Hinjewadi, Pune',
    ownedVehicleIds: ['veh_5'],
    ownerId: 'exec_3',
    daysAgo: 42,
    preferredFuel: 'Diesel',
    kycVerified: true,
    notes: 'High monthly highway mileage; opted for 5-year extended warranty.',
  },
  {
    firstName: 'Neha',
    lastName: 'Bansal',
    phone: '9811440404',
    city: 'Delhi',
    address: 'B-24 Greater Kailash Part I, New Delhi',
    ownedVehicleIds: ['veh_6'],
    ownerId: 'exec_4',
    daysAgo: 11,
    preferredFuel: 'EV',
    kycVerified: true,
    notes: 'Early EV adopter; referred two colleagues from her architectural firm.',
  },
  {
    firstName: 'Siddharth',
    lastName: 'Joshi',
    phone: '9825550505',
    city: 'Ahmedabad',
    address: '19 Bodakdev Enclave, SG Highway, Ahmedabad',
    ownedVehicleIds: ['veh_2'],
    ownerId: 'exec_5',
    daysAgo: 55,
    preferredFuel: 'CNG',
    kycVerified: true,
    notes: 'Daily city commuter focused on low running cost and factory CNG warranty.',
  },
  {
    firstName: 'Kavita',
    lastName: 'Reddy',
    phone: '9849660606',
    city: 'Hyderabad',
    address: '82 Jubilee Hills Road No. 36, Hyderabad',
    ownedVehicleIds: ['veh_4', 'veh_6'],
    ownerId: 'exec_1',
    daysAgo: 68,
    preferredFuel: 'EV',
    kycVerified: true,
    notes: 'Multi-car household; uses Nova Terra for intercity travel and Nova Volt EV in city.',
  },
  {
    firstName: 'Manish',
    lastName: 'Agarwal',
    phone: '9829770707',
    city: 'Jaipur',
    address: '105 C-Scheme Ashok Marg, Jaipur',
    ownedVehicleIds: ['veh_3'],
    ownerId: 'exec_2',
    daysAgo: 84,
    preferredFuel: 'Petrol',
    kycVerified: true,
    notes: 'Executive sedan owner; prefers chauffeur-friendly rear seat comfort.',
  },
  {
    firstName: 'Divya',
    lastName: 'Subramanian',
    phone: '9840880808',
    city: 'Chennai',
    address: '29 Boat Club Road, RA Puram, Chennai',
    ownedVehicleIds: ['veh_1'],
    ownerId: 'exec_3',
    daysAgo: 97,
    preferredFuel: 'Petrol',
    kycVerified: false,
    notes: 'First-time car buyer; pending PAN address update for final KYC clearance.',
  },
  {
    firstName: 'Vivek',
    lastName: 'Chawla',
    phone: '9810990909',
    city: 'Delhi',
    address: 'C-88 Vasant Vihar, New Delhi',
    ownedVehicleIds: ['veh_5', 'veh_1'],
    ownerId: 'exec_4',
    daysAgo: 112,
    preferredFuel: 'Diesel',
    kycVerified: true,
    notes: 'Business owner maintaining two showroom vehicles under corporate AMC.',
  },
  {
    firstName: 'Ananya',
    lastName: 'Menon',
    phone: '9847101010',
    city: 'Kochi',
    address: '14 Marine Drive Waterfront, Kochi',
    ownedVehicleIds: ['veh_6'],
    ownerId: 'exec_5',
    daysAgo: 129,
    preferredFuel: 'EV',
    kycVerified: true,
    notes: 'Solar rooftop residence; zero-emission commute advocate.',
  },
  {
    firstName: 'Rajesh',
    lastName: 'Patel',
    phone: '9824211111',
    city: 'Surat',
    address: '501 Vesu Canal Road, Surat',
    ownedVehicleIds: ['veh_2'],
    ownerId: 'exec_1',
    daysAgo: 145,
    preferredFuel: 'CNG',
    kycVerified: true,
    notes: 'Textile merchant; prioritizes CNG fuel economy and quick service turnaround.',
  },
  {
    firstName: 'Shruti',
    lastName: 'Kamble',
    phone: '9821321212',
    city: 'Mumbai',
    address: '903 Hiranandani Gardens, Powai, Mumbai',
    ownedVehicleIds: ['veh_3'],
    ownerId: 'exec_2',
    daysAgo: 164,
    preferredFuel: 'Petrol',
    kycVerified: true,
    notes: 'Senior product manager; booked ceramic coating package at delivery.',
  },
  {
    firstName: 'Gaurav',
    lastName: 'Khanna',
    phone: '9818431313',
    city: 'Pune',
    address: '45 Koregaon Park Lane 7, Pune',
    ownedVehicleIds: ['veh_4'],
    ownerId: 'exec_3',
    daysAgo: 240,
    preferredFuel: 'Petrol',
    kycVerified: true,
    notes: 'Mid-cycle SUV owner; inquired about roof carrier and dashcam accessories.',
  },
  {
    firstName: 'Meenakshi',
    lastName: 'Venkatesh',
    phone: '9845541414',
    city: 'Bengaluru',
    address: '308 Koramangala 4th Block, Bengaluru',
    ownedVehicleIds: ['veh_1'],
    ownerId: 'cr_1',
    daysAgo: 295,
    preferredFuel: 'Petrol',
    kycVerified: false,
    notes: 'Compact hatchback owner; prefers WhatsApp reminders for scheduled maintenance.',
  },
  {
    firstName: 'Harish',
    lastName: 'Srinivasan',
    phone: '9841651515',
    city: 'Chennai',
    address: '67 Adyar Gandhi Nagar, Chennai',
    ownedVehicleIds: ['veh_3'],
    ownerId: 'exec_4',
    daysAgo: 340,
    preferredFuel: 'Petrol',
    kycVerified: true,
    notes: 'Loyal sedan driver; consistently rates periodic maintenance 5/5.',
  },
  {
    firstName: 'Pooja',
    lastName: 'Bhattacharya',
    phone: '9830761616',
    city: 'Mumbai',
    address: '1204 Lokhandwala Complex, Andheri West, Mumbai',
    ownedVehicleIds: ['veh_4'],
    ownerId: 'exec_5',
    daysAgo: 410,
    preferredFuel: 'Petrol',
    kycVerified: true,
    notes: 'Family SUV buyer; interested in upgrading when 7-seater Nova SUV launches.',
  },
  {
    firstName: 'Deepak',
    lastName: 'Tiwari',
    phone: '9826871717',
    city: 'Ahmedabad',
    address: '33 Prahlad Nagar Garden Road, Ahmedabad',
    ownedVehicleIds: ['veh_2'],
    ownerId: 'exec_1',
    daysAgo: 470,
    preferredFuel: 'CNG',
    kycVerified: false,
    notes: 'Needs KYC re-verification before upcoming insurance renewal.',
  },
  {
    firstName: 'Nandini',
    lastName: 'Rao',
    phone: '9848981818',
    city: 'Hyderabad',
    address: '15 Banjara Hills Road No. 12, Hyderabad',
    ownedVehicleIds: ['veh_5'],
    ownerId: 'exec_2',
    daysAgo: 540,
    preferredFuel: 'Diesel',
    kycVerified: true,
    notes: 'Frequent Hyderabad-Vijayawada commuter; diesel automatic enthusiast.',
  },
  {
    firstName: 'Kunal',
    lastName: 'Malik',
    phone: '9814091919',
    city: 'Delhi',
    address: 'D-19 Defence Colony, New Delhi',
    ownedVehicleIds: ['veh_3', 'veh_4'],
    ownerId: 'exec_3',
    daysAgo: 620,
    preferredFuel: 'Petrol',
    kycVerified: true,
    notes: 'Two-car showroom loyalist; strong candidate for EV crossover test drive.',
  },
  {
    firstName: 'Swati',
    lastName: 'Gokhale',
    phone: '9823102020',
    city: 'Pune',
    address: '89 Prabhat Road, Deccan Gymkhana, Pune',
    ownedVehicleIds: ['veh_1'],
    ownerId: 'cr_1',
    daysAgo: 760,
    preferredFuel: 'Petrol',
    kycVerified: true,
    notes: 'Approaching 2-year ownership mark; good fit for loyalty exchange upgrade pitch.',
  },
  {
    firstName: 'Arvind',
    lastName: 'Chauhan',
    phone: '9829212121',
    city: 'Jaipur',
    address: '211 Vaishali Nagar, Jaipur',
    ownedVehicleIds: ['veh_5'],
    ownerId: 'exec_4',
    daysAgo: 810,
    preferredFuel: 'Diesel',
    kycVerified: true,
    notes: 'Construction consultant; upgrade window open for 2027 SUV flagship.',
  },
  {
    firstName: 'Lavanya',
    lastName: 'Krishnan',
    phone: '9845322222',
    city: 'Bengaluru',
    address: '54 Sadashivanagar Sankey Tank Road, Bengaluru',
    ownedVehicleIds: ['veh_6'],
    ownerId: 'exec_5',
    daysAgo: 845,
    preferredFuel: 'EV',
    kycVerified: true,
    notes: 'First wave Nova Volt EV buyer; battery health at 98% on latest check.',
  },
  {
    firstName: 'Tarun',
    lastName: 'Chopra',
    phone: '9811432323',
    city: 'Surat',
    address: '78 Athwa Lines, Surat',
    ownedVehicleIds: ['veh_2'],
    ownerId: 'exec_1',
    daysAgo: 910,
    preferredFuel: 'CNG',
    kycVerified: false,
    notes: 'Over 2.5 years ownership; contact to update KYC and pitch Nova Aria sedan.',
  },
  {
    firstName: 'Bhavna',
    lastName: 'Shetty',
    phone: '9820542424',
    city: 'Mumbai',
    address: '601 Worli Sea Face, Mumbai',
    ownedVehicleIds: ['veh_4'],
    ownerId: 'exec_2',
    daysAgo: 980,
    preferredFuel: 'Petrol',
    kycVerified: true,
    notes: 'High-value SUV owner; previously referred 3 showroom buyers.',
  },
  {
    firstName: 'Prakash',
    lastName: 'Hegde',
    phone: '9847652525',
    city: 'Kochi',
    address: '112 Panampilly Nagar, Kochi',
    ownedVehicleIds: ['veh_1', 'veh_2'],
    ownerId: 'exec_3',
    daysAgo: 1050,
    preferredFuel: 'CNG',
    kycVerified: false,
    notes: 'Operates dual city hatchbacks; ready for fleet trade-in and KYC update.',
  },
];

export function createDummyCustomers(): Customer[] {
  return CUSTOMER_SEEDS.map((seed, index) => {
    const emailLocal = `${seed.firstName}.${seed.lastName}`.toLowerCase().replace(/[^a-z.]/g, '');
    return {
      id: `cust_${index + 1}`,
      firstName: seed.firstName,
      lastName: seed.lastName,
      phone: seed.phone,
      normalizedPhone: seed.phone,
      email: `${emailLocal}@example.com`,
      city: seed.city,
      address: seed.address,
      ownedVehicleIds: seed.ownedVehicleIds,
      ownerId: seed.ownerId,
      customerSince: daysOffsetDate(-seed.daysAgo),
      preferredFuel: seed.preferredFuel,
      kycVerified: seed.kycVerified,
      notes: seed.notes,
    };
  });
}

function createDummyLeads(): Lead[] {
  const rawLeads: Array<{
    firstName: string;
    lastName: string;
    phone: string;
    source: LeadSource;
    interestedModelId: string;
    budgetRange: string;
    fuelPreference: FuelPreference;
    purchaseTimeline: PurchaseTimeline;
    exchangeVehicle: boolean;
    financeNeeded: boolean;
    ownerId: string;
    status: LeadStatus;
    lostReason?: string;
    daysAgo: number;
    city: string;
    notes: string;
  }> = [
    { firstName: 'Raghav', lastName: 'Verma', phone: '9820710001', source: 'Walk-in', interestedModelId: 'veh_4', budgetRange: 'Rs. 12L - 16L', fuelPreference: 'Petrol', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: true, ownerId: 'exec_1', status: 'Qualified', daysAgo: 4, city: 'Mumbai', notes: 'Trading in 2019 compact SUV; wants white Terra ZX automatic.' },
    { firstName: 'Ishita', lastName: 'Sen', phone: '9831720002', source: 'Website', interestedModelId: 'veh_6', budgetRange: 'Rs. 16L - 20L', fuelPreference: 'EV', purchaseTimeline: 'within 30 days', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_2', status: 'Test Drive Booked', daysAgo: 3, city: 'Bengaluru', notes: 'Comparing EV range; scheduled home test drive today.' },
    { firstName: 'Nikhil', lastName: 'Kamat', phone: '9823730003', source: 'Referral', interestedModelId: 'veh_3', budgetRange: 'Rs. 8L - 12L', fuelPreference: 'Petrol', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: false, ownerId: 'exec_3', status: 'Qualified', daysAgo: 8, city: 'Pune', notes: 'Referred by Aarav Deshmukh; ready for quotation.' },
    { firstName: 'Tanvi', lastName: 'Sood', phone: '9811740004', source: 'Social Media', interestedModelId: 'veh_2', budgetRange: 'Rs. 6L - 8L', fuelPreference: 'CNG', purchaseTimeline: '1-3 months', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_4', status: 'Contacted', daysAgo: 6, city: 'Delhi', notes: 'Clicked Instagram CNG mileage reel; prefers evening callback.' },
    { firstName: 'Aditya', lastName: 'Pillai', phone: '9847750005', source: 'Auto Expo', interestedModelId: 'veh_5', budgetRange: 'Rs. 12L - 16L', fuelPreference: 'Diesel', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: true, ownerId: 'exec_5', status: 'Qualified', daysAgo: 12, city: 'Kochi', notes: 'Impressed by highway torque at Auto Expo pavilion.' },
    { firstName: 'Sanya', lastName: 'Kapadia', phone: '9825760006', source: 'Phone', interestedModelId: 'veh_1', budgetRange: 'Rs. 6L - 8L', fuelPreference: 'Petrol', purchaseTimeline: 'within 30 days', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_1', status: 'New', daysAgo: 1, city: 'Ahmedabad', notes: 'Inbound call asking for on-road price in Gujarat.' },
    { firstName: 'Pranav', lastName: 'Bhatt', phone: '9820770007', source: 'Walk-in', interestedModelId: 'veh_6', budgetRange: 'Rs. 16L - 20L', fuelPreference: 'EV', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: false, ownerId: 'exec_2', status: 'Qualified', daysAgo: 15, city: 'Mumbai', notes: 'Cash buyer seeking immediate Nova Volt EV allotment.' },
    { firstName: 'Roshni', lastName: 'Iyer', phone: '9840780008', source: 'Website', interestedModelId: 'veh_4', budgetRange: 'Rs. 12L - 16L', fuelPreference: 'Petrol', purchaseTimeline: '1-3 months', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_3', status: 'Test Drive Booked', daysAgo: 9, city: 'Chennai', notes: 'Requested weekend family test drive.' },
    { firstName: 'Yash', lastName: 'Bhardwaj', phone: '9818790009', source: 'Social Media', interestedModelId: 'veh_3', budgetRange: 'Rs. 8L - 12L', fuelPreference: 'Petrol', purchaseTimeline: 'later', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_4', status: 'Lost', lostReason: 'Budget mismatch on automatic variant', daysAgo: 19, city: 'Delhi', notes: 'Decided to wait for year-end bonus.' },
    { firstName: 'Madhuri', lastName: 'Jadhav', phone: '9822800010', source: 'Walk-in', interestedModelId: 'veh_2', budgetRange: 'Rs. 6L - 8L', fuelPreference: 'CNG', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: true, ownerId: 'exec_5', status: 'Qualified', daysAgo: 21, city: 'Pune', notes: 'Looking for fast delivery before family wedding.' },
    { firstName: 'Varun', lastName: 'Sethi', phone: '9810810011', source: 'Referral', interestedModelId: 'veh_5', budgetRange: 'Rs. 12L - 16L', fuelPreference: 'Diesel', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: true, ownerId: 'exec_1', status: 'Qualified', daysAgo: 27, city: 'Delhi', notes: 'Needs diesel SUV for NCR-Jaipur highway business travel.' },
    { firstName: 'Komal', lastName: 'Desai', phone: '9824820012', source: 'Phone', interestedModelId: 'veh_1', budgetRange: 'Rs. 6L - 8L', fuelPreference: 'Petrol', purchaseTimeline: '1-3 months', exchangeVehicle: false, financeNeeded: false, ownerId: 'exec_2', status: 'Contacted', daysAgo: 31, city: 'Surat', notes: 'Requested brochure and EMI chart on WhatsApp.' },
    { firstName: 'Suresh', lastName: 'Gowda', phone: '9845830013', source: 'Auto Expo', interestedModelId: 'veh_4', budgetRange: 'Rs. 12L - 16L', fuelPreference: 'Petrol', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: true, ownerId: 'exec_3', status: 'Qualified', daysAgo: 38, city: 'Bengaluru', notes: 'Booked test drive at Expo booth; high conversion intent.' },
    { firstName: 'Pallavi', lastName: 'Saxena', phone: '9829840014', source: 'Website', interestedModelId: 'veh_6', budgetRange: 'Rs. 16L - 20L', fuelPreference: 'EV', purchaseTimeline: '1-3 months', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_4', status: 'Test Drive Booked', daysAgo: 44, city: 'Jaipur', notes: 'Checking society EV charging NOC.' },
    { firstName: 'Nitin', lastName: 'Makhija', phone: '9820850015', source: 'Walk-in', interestedModelId: 'veh_3', budgetRange: 'Rs. 8L - 12L', fuelPreference: 'Petrol', purchaseTimeline: 'later', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_5', status: 'Lost', lostReason: 'Bought competitor compact SUV', daysAgo: 52, city: 'Mumbai', notes: 'Chose rival model due to immediate stock.' },
    { firstName: 'Aishwarya', lastName: 'Kulkarni', phone: '9849860016', source: 'Referral', interestedModelId: 'veh_4', budgetRange: 'Rs. 12L - 16L', fuelPreference: 'Petrol', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: false, ownerId: 'exec_1', status: 'Qualified', daysAgo: 58, city: 'Hyderabad', notes: 'Converted to deal; strong referral customer.' },
    { firstName: 'Devendra', lastName: 'Rawat', phone: '9814870017', source: 'Phone', interestedModelId: 'veh_5', budgetRange: 'Rs. 12L - 16L', fuelPreference: 'Diesel', purchaseTimeline: '1-3 months', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_2', status: 'Lost', lostReason: 'Waiting period too long (4 weeks)', daysAgo: 64, city: 'Delhi', notes: 'Needed immediate delivery for outstation tour.' },
    { firstName: 'Preeti', lastName: 'Choudhary', phone: '9829880018', source: 'Social Media', interestedModelId: 'veh_2', budgetRange: 'Rs. 6L - 8L', fuelPreference: 'CNG', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: true, ownerId: 'exec_3', status: 'Qualified', daysAgo: 72, city: 'Jaipur', notes: 'Opted for CNG bi-fuel with exchange bonus.' },
    { firstName: 'Kishore', lastName: 'Nambiar', phone: '9847890019', source: 'Walk-in', interestedModelId: 'veh_6', budgetRange: 'Rs. 16L - 20L', fuelPreference: 'EV', purchaseTimeline: 'within 30 days', exchangeVehicle: false, financeNeeded: false, ownerId: 'exec_4', status: 'Qualified', daysAgo: 79, city: 'Kochi', notes: 'Interested in AWD EV crossover with solar home setup.' },
    { firstName: 'Shalini', lastName: 'Mishra', phone: '9825900020', source: 'Website', interestedModelId: 'veh_1', budgetRange: 'Rs. 6L - 8L', fuelPreference: 'Petrol', purchaseTimeline: 'later', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_5', status: 'Lost', lostReason: 'Postponed purchase by 6 months', daysAgo: 86, city: 'Ahmedabad', notes: 'Relocating offices next quarter.' },
    { firstName: 'Omkar', lastName: 'Shinde', phone: '9822910021', source: 'Auto Expo', interestedModelId: 'veh_4', budgetRange: 'Rs. 12L - 16L', fuelPreference: 'Petrol', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: true, ownerId: 'exec_1', status: 'Qualified', daysAgo: 93, city: 'Pune', notes: 'Finalized loan terms after test drive.' },
    { firstName: 'Reema', lastName: 'Tandon', phone: '9811920022', source: 'Referral', interestedModelId: 'veh_3', budgetRange: 'Rs. 8L - 12L', fuelPreference: 'Petrol', purchaseTimeline: 'within 30 days', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_2', status: 'Qualified', daysAgo: 101, city: 'Delhi', notes: 'Executive sedan shortlist after family TD.' },
    { firstName: 'Farhan', lastName: 'Qureshi', phone: '9820930023', source: 'Walk-in', interestedModelId: 'veh_5', budgetRange: 'Rs. 12L - 16L', fuelPreference: 'Diesel', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: false, ownerId: 'exec_3', status: 'Qualified', daysAgo: 110, city: 'Mumbai', notes: 'Diesel SUV booking priority.' },
    { firstName: 'Gayatri', lastName: 'Ranganathan', phone: '9840940024', source: 'Phone', interestedModelId: 'veh_2', budgetRange: 'Rs. 6L - 8L', fuelPreference: 'CNG', purchaseTimeline: '1-3 months', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_4', status: 'Lost', lostReason: 'Loan eligibility rejected by bank', daysAgo: 118, city: 'Chennai', notes: 'May reapply with co-applicant later.' },
    { firstName: 'Harshvardhan', lastName: 'Mehta', phone: '9824950025', source: 'Website', interestedModelId: 'veh_6', budgetRange: 'Rs. 16L - 20L', fuelPreference: 'EV', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: true, ownerId: 'exec_5', status: 'Qualified', daysAgo: 124, city: 'Surat', notes: 'High EV interest; booked Nova Volt EV.' },
    { firstName: 'Nupur', lastName: 'Kothari', phone: '9845960026', source: 'Social Media', interestedModelId: 'veh_1', budgetRange: 'Rs. 6L - 8L', fuelPreference: 'Petrol', purchaseTimeline: 'within 30 days', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_1', status: 'Qualified', daysAgo: 132, city: 'Bengaluru', notes: 'Smooth hatchback purchase.' },
    { firstName: 'Chetan', lastName: 'Bhatnagar', phone: '9818970027', source: 'Walk-in', interestedModelId: 'veh_3', budgetRange: 'Rs. 8L - 12L', fuelPreference: 'Petrol', purchaseTimeline: 'later', exchangeVehicle: false, financeNeeded: false, ownerId: 'exec_2', status: 'Lost', lostReason: 'Chose pre-owned luxury sedan', daysAgo: 141, city: 'Delhi', notes: 'Opted for used German sedan.' },
    { firstName: 'Snehal', lastName: 'Patwardhan', phone: '9823980028', source: 'Auto Expo', interestedModelId: 'veh_4', budgetRange: 'Rs. 12L - 16L', fuelPreference: 'Petrol', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: true, ownerId: 'exec_3', status: 'Qualified', daysAgo: 150, city: 'Pune', notes: 'Booked Terra ZX Petrol after Auto Expo TD.' },
    { firstName: 'Arjun', lastName: 'Vijayan', phone: '9847990029', source: 'Phone', interestedModelId: 'veh_6', budgetRange: 'Rs. 16L - 20L', fuelPreference: 'EV', purchaseTimeline: '1-3 months', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_4', status: 'Contacted', daysAgo: 2, city: 'Kochi', notes: 'Requested EV subsidy and corporate lease details.' },
    { firstName: 'Rituja', lastName: 'Chavan', phone: '9821000030', source: 'Website', interestedModelId: 'veh_4', budgetRange: 'Rs. 12L - 16L', fuelPreference: 'Petrol', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: true, ownerId: 'exec_5', status: 'New', daysAgo: 0, city: 'Mumbai', notes: 'Fresh website enquiry for Nova Terra ZX Petrol.' },
    { firstName: 'Vikas', lastName: 'Malhotra', phone: '9811010031', source: 'Referral', interestedModelId: 'veh_5', budgetRange: 'Rs. 12L - 16L', fuelPreference: 'Diesel', purchaseTimeline: 'later', exchangeVehicle: false, financeNeeded: true, ownerId: 'exec_1', status: 'Lost', lostReason: 'No immediate requirement', daysAgo: 162, city: 'Delhi', notes: 'Deferred fleet upgrade to next fiscal year.' },
    { firstName: 'Meera', lastName: 'Narasimhan', phone: '9849020032', source: 'Walk-in', interestedModelId: 'veh_2', budgetRange: 'Rs. 6L - 8L', fuelPreference: 'CNG', purchaseTimeline: 'within 30 days', exchangeVehicle: true, financeNeeded: false, ownerId: 'exec_2', status: 'Test Drive Booked', daysAgo: 5, city: 'Hyderabad', notes: 'Bringing family for CNG boot-space check.' },
  ];

  return rawLeads.map((l, idx) => {
    const emailLocal = `${l.firstName}.${l.lastName}`.toLowerCase().replace(/[^a-z.]/g, '');
    const createdAt = daysOffsetISO(-l.daysAgo, 10 + (idx % 7), 15);
    const updatedAt = daysOffsetISO(-Math.max(0, l.daysAgo - 1), 16, 0);
    return {
      id: `lead_${idx + 1}`,
      firstName: l.firstName,
      lastName: l.lastName,
      phone: l.phone,
      normalizedPhone: l.phone,
      email: `${emailLocal}@example.com`,
      source: l.source,
      interestedModelId: l.interestedModelId,
      budgetRange: l.budgetRange,
      fuelPreference: l.fuelPreference,
      purchaseTimeline: l.purchaseTimeline,
      exchangeVehicle: l.exchangeVehicle,
      financeNeeded: l.financeNeeded,
      ownerId: l.ownerId,
      status: l.status,
      lostReason: l.lostReason,
      createdAt,
      updatedAt,
      city: l.city,
      notes: l.notes,
    };
  });
}

function createDummyTestDrives(leads: Lead[], customers: Customer[]): TestDrive[] {
  const routes = [
    'Showroom Loop (8 km)',
    'Expressway Sprint (14 km)',
    'City Traffic & Parking Loop (6 km)',
    'Hill Climb & Suspension Track (12 km)',
  ];

  const items: Array<{
    leadIdx?: number;
    custIdx?: number;
    vehicleId: string;
    ownerId: string;
    daysDelta: number;
    hour: number;
    status: TestDriveStatus;
    dlVerified: boolean;
    rating?: number;
    feedbackNotes?: string;
  }> = [
    // 3 Today's Test Drives
    { leadIdx: 1, vehicleId: 'veh_6', ownerId: 'exec_2', daysDelta: 0, hour: 11, status: 'Scheduled', dlVerified: true, feedbackNotes: 'Home pickup requested at Indiranagar.' },
    { leadIdx: 7, vehicleId: 'veh_4', ownerId: 'exec_3', daysDelta: 0, hour: 15, status: 'Scheduled', dlVerified: true, feedbackNotes: 'Family accompanying for rear seat comfort check.' },
    { leadIdx: 31, vehicleId: 'veh_2', ownerId: 'exec_2', daysDelta: 0, hour: 17, status: 'Scheduled', dlVerified: false, feedbackNotes: 'Verify original DL at reception before handover.' },
    // Upcoming
    { leadIdx: 13, vehicleId: 'veh_6', ownerId: 'exec_4', daysDelta: 2, hour: 11, status: 'Scheduled', dlVerified: true },
    // Completed & historical across 6 months
    { leadIdx: 0, vehicleId: 'veh_4', ownerId: 'exec_1', daysDelta: -2, hour: 12, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Loved turbo petrol acceleration and panoramic sunroof.' },
    { leadIdx: 2, vehicleId: 'veh_3', ownerId: 'exec_3', daysDelta: -6, hour: 14, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Very smooth CVT gearbox in city traffic.' },
    { leadIdx: 4, vehicleId: 'veh_5', ownerId: 'exec_5', daysDelta: -10, hour: 16, status: 'Completed', dlVerified: true, rating: 4, feedbackNotes: 'Strong diesel pull; checking color availability.' },
    { leadIdx: 6, vehicleId: 'veh_6', ownerId: 'exec_2', daysDelta: -13, hour: 11, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Regenerative braking felt natural; ready to book.' },
    { leadIdx: 9, vehicleId: 'veh_2', ownerId: 'exec_5', daysDelta: -19, hour: 15, status: 'Completed', dlVerified: true, rating: 4, feedbackNotes: 'Seamless switch between petrol and CNG.' },
    { leadIdx: 10, vehicleId: 'veh_5', ownerId: 'exec_1', daysDelta: -24, hour: 10, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Confident highway stability at 100 km/h.' },
    { leadIdx: 12, vehicleId: 'veh_4', ownerId: 'exec_3', daysDelta: -35, hour: 13, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Great ride quality over speed breakers.' },
    { leadIdx: 14, vehicleId: 'veh_3', ownerId: 'exec_5', daysDelta: -48, hour: 16, status: 'No Show', dlVerified: false, feedbackNotes: 'Customer stuck in client meeting; did not reschedule.' },
    { leadIdx: 15, vehicleId: 'veh_4', ownerId: 'exec_1', daysDelta: -55, hour: 12, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Booked immediately after test drive.' },
    { leadIdx: 17, vehicleId: 'veh_2', ownerId: 'exec_3', daysDelta: -69, hour: 14, status: 'Completed', dlVerified: true, rating: 4, feedbackNotes: 'Appreciated cabin refinement for CNG.' },
    { leadIdx: 18, vehicleId: 'veh_6', ownerId: 'exec_4', daysDelta: -76, hour: 11, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Instant EV torque won over family.' },
    { leadIdx: 20, vehicleId: 'veh_4', ownerId: 'exec_1', daysDelta: -90, hour: 15, status: 'Completed', dlVerified: true, rating: 4, feedbackNotes: 'Happy with ADAS lane keep assist.' },
    { leadIdx: 21, vehicleId: 'veh_3', ownerId: 'exec_2', daysDelta: -98, hour: 12, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Quiet cabin and plush rear seating.' },
    { leadIdx: 22, vehicleId: 'veh_5', ownerId: 'exec_3', daysDelta: -107, hour: 10, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Diesel NVH well-controlled.' },
    { leadIdx: 23, vehicleId: 'veh_2', ownerId: 'exec_4', daysDelta: -115, hour: 16, status: 'Cancelled', dlVerified: false, feedbackNotes: 'Cancelled due to heavy rain.' },
    { leadIdx: 24, vehicleId: 'veh_6', ownerId: 'exec_5', daysDelta: -121, hour: 14, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Booked long-range AWD variant.' },
    { leadIdx: 25, vehicleId: 'veh_1', ownerId: 'exec_1', daysDelta: -129, hour: 11, status: 'Completed', dlVerified: true, rating: 4, feedbackNotes: 'Easy city maneuverability and light clutch.' },
    { leadIdx: 27, vehicleId: 'veh_4', ownerId: 'exec_3', daysDelta: -147, hour: 15, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Booked white metallic Terra ZX.' },
    { custIdx: 0, vehicleId: 'veh_6', ownerId: 'exec_1', daysDelta: -160, hour: 12, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Executive demo before second fleet purchase.' },
    { custIdx: 5, vehicleId: 'veh_4', ownerId: 'exec_1', daysDelta: -170, hour: 16, status: 'Completed', dlVerified: true, rating: 5, feedbackNotes: 'Spouse test drove before finalizing booking.' },
  ];

  return items.map((item, idx) => {
    const lead = item.leadIdx !== undefined ? leads[item.leadIdx] : undefined;
    const cust = item.custIdx !== undefined ? customers[item.custIdx] : undefined;
    const prospectName = lead
      ? `${lead.firstName} ${lead.lastName}`
      : cust
        ? `${cust.firstName} ${cust.lastName}`
        : 'Walk-in Prospect';
    const phone = lead?.phone ?? cust?.phone ?? '9820000000';
    const scheduledAt = daysOffsetISO(item.daysDelta, item.hour, 0);
    return {
      id: `td_${idx + 1}`,
      leadId: lead?.id,
      customerId: cust?.id,
      prospectName,
      phone,
      vehicleId: item.vehicleId,
      ownerId: item.ownerId,
      scheduledAt,
      durationMins: 30 + (idx % 2) * 15,
      status: item.status,
      dlVerified: item.dlVerified,
      route: routes[idx % routes.length],
      rating: item.rating,
      feedbackNotes: item.feedbackNotes,
      createdAt: daysOffsetISO(item.daysDelta - 2, 10, 0),
    };
  });
}

function createDummyDeals(
  leads: Lead[],
  customers: Customer[],
  vehicles: Vehicle[]
): Deal[] {
  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
  const rawDeals: Array<{
    leadIdx?: number;
    custIdx?: number;
    vehicleId: string;
    discountRequested: number;
    discountStatus: Deal['discountStatus'];
    discountApprovedBy?: string;
    exchangeBonus: number;
    financeRequired: boolean;
    financierName?: string;
    ownerId: string;
    stage: DealStage;
    lostReason?: string;
    daysAgo: number;
    closeDeltaDays: number;
  }> = [
    // Open deals (including Pending Discount Approval for Manager)
    { leadIdx: 0, vehicleId: 'veh_4', discountRequested: 45000, discountStatus: 'Pending Approval', exchangeBonus: 35000, financeRequired: true, financierName: 'HDFC Bank Auto', ownerId: 'exec_1', stage: 'Negotiation', daysAgo: 3, closeDeltaDays: 7 },
    { leadIdx: 2, vehicleId: 'veh_3', discountRequested: 25000, discountStatus: 'Approved', discountApprovedBy: 'Meera Kapoor', exchangeBonus: 25000, financeRequired: false, ownerId: 'exec_3', stage: 'Booking', daysAgo: 6, closeDeltaDays: 4 },
    { leadIdx: 4, vehicleId: 'veh_5', discountRequested: 60000, discountStatus: 'Pending Approval', exchangeBonus: 40000, financeRequired: true, financierName: 'ICICI Auto Finance', ownerId: 'exec_5', stage: 'Finance', daysAgo: 9, closeDeltaDays: 6 },
    { leadIdx: 6, vehicleId: 'veh_6', discountRequested: 30000, discountStatus: 'Approved', discountApprovedBy: 'Meera Kapoor', exchangeBonus: 50000, financeRequired: false, ownerId: 'exec_2', stage: 'Booking', daysAgo: 12, closeDeltaDays: 3 },
    { leadIdx: 9, vehicleId: 'veh_2', discountRequested: 15000, discountStatus: 'None', exchangeBonus: 20000, financeRequired: true, financierName: 'SBI Car Loan', ownerId: 'exec_5', stage: 'Quotation', daysAgo: 16, closeDeltaDays: 12 },
    { leadIdx: 10, vehicleId: 'veh_5', discountRequested: 55000, discountStatus: 'Pending Approval', exchangeBonus: 30000, financeRequired: true, financierName: 'Axis Bank Auto', ownerId: 'exec_1', stage: 'Negotiation', daysAgo: 21, closeDeltaDays: 9 },
    { leadIdx: 12, vehicleId: 'veh_4', discountRequested: 20000, discountStatus: 'Approved', discountApprovedBy: 'Meera Kapoor', exchangeBonus: 25000, financeRequired: true, financierName: 'Kotak Mahindra Prime', ownerId: 'exec_3', stage: 'Finance', daysAgo: 29, closeDeltaDays: 5 },
    // Closed Won across last 6 months (linked to customers for rich CLV & regression!)
    { custIdx: 0, leadIdx: 18, vehicleId: 'veh_6', discountRequested: 35000, discountStatus: 'Approved', discountApprovedBy: 'Meera Kapoor', exchangeBonus: 0, financeRequired: false, ownerId: 'exec_1', stage: 'Closed Won', daysAgo: 18, closeDeltaDays: -18 },
    { custIdx: 1, vehicleId: 'veh_4', discountRequested: 25000, discountStatus: 'Approved', discountApprovedBy: 'Meera Kapoor', exchangeBonus: 30000, financeRequired: true, financierName: 'HDFC Bank Auto', ownerId: 'exec_2', stage: 'Closed Won', daysAgo: 26, closeDeltaDays: -26 },
    { custIdx: 2, vehicleId: 'veh_5', discountRequested: 30000, discountStatus: 'Approved', discountApprovedBy: 'Meera Kapoor', exchangeBonus: 35000, financeRequired: true, financierName: 'ICICI Auto Finance', ownerId: 'exec_3', stage: 'Closed Won', daysAgo: 42, closeDeltaDays: -42 },
    { custIdx: 3, vehicleId: 'veh_6', discountRequested: 20000, discountStatus: 'Approved', discountApprovedBy: 'Meera Kapoor', exchangeBonus: 0, financeRequired: true, financierName: 'SBI Green EV Loan', ownerId: 'exec_4', stage: 'Closed Won', daysAgo: 11, closeDeltaDays: -11 },
    { custIdx: 4, vehicleId: 'veh_2', discountRequested: 10000, discountStatus: 'None', exchangeBonus: 15000, financeRequired: true, financierName: 'Axis Bank Auto', ownerId: 'exec_5', stage: 'Closed Won', daysAgo: 55, closeDeltaDays: -55 },
    { custIdx: 5, leadIdx: 15, vehicleId: 'veh_4', discountRequested: 28000, discountStatus: 'Approved', discountApprovedBy: 'Meera Kapoor', exchangeBonus: 40000, financeRequired: false, ownerId: 'exec_1', stage: 'Closed Won', daysAgo: 68, closeDeltaDays: -68 },
    { custIdx: 6, leadIdx: 21, vehicleId: 'veh_3', discountRequested: 18000, discountStatus: 'Approved', discountApprovedBy: 'Meera Kapoor', exchangeBonus: 20000, financeRequired: true, financierName: 'HDFC Bank Auto', ownerId: 'exec_2', stage: 'Closed Won', daysAgo: 84, closeDeltaDays: -84 },
    { custIdx: 8, vehicleId: 'veh_5', discountRequested: 40000, discountStatus: 'Approved', discountApprovedBy: 'Meera Kapoor', exchangeBonus: 45000, financeRequired: false, ownerId: 'exec_4', stage: 'Closed Won', daysAgo: 112, closeDeltaDays: -112 },
    { custIdx: 9, leadIdx: 24, vehicleId: 'veh_6', discountRequested: 25000, discountStatus: 'Approved', discountApprovedBy: 'Meera Kapoor', exchangeBonus: 0, financeRequired: true, financierName: 'SBI Green EV Loan', ownerId: 'exec_5', stage: 'Closed Won', daysAgo: 129, closeDeltaDays: -129 },
    { custIdx: 10, vehicleId: 'veh_2', discountRequested: 12000, discountStatus: 'None', exchangeBonus: 18000, financeRequired: true, financierName: 'Kotak Mahindra Prime', ownerId: 'exec_1', stage: 'Closed Won', daysAgo: 145, closeDeltaDays: -145 },
    { custIdx: 11, vehicleId: 'veh_3', discountRequested: 22000, discountStatus: 'Approved', discountApprovedBy: 'Meera Kapoor', exchangeBonus: 25000, financeRequired: true, financierName: 'ICICI Auto Finance', ownerId: 'exec_2', stage: 'Closed Won', daysAgo: 164, closeDeltaDays: -164 },
    // Closed Lost
    { leadIdx: 14, vehicleId: 'veh_3', discountRequested: 75000, discountStatus: 'Rejected', exchangeBonus: 0, financeRequired: true, financierName: 'HDFC Bank Auto', ownerId: 'exec_5', stage: 'Closed Lost', lostReason: 'Discount cap exceeded; buyer chose competitor', daysAgo: 50, closeDeltaDays: -45 },
    { leadIdx: 16, vehicleId: 'veh_5', discountRequested: 40000, discountStatus: 'None', exchangeBonus: 0, financeRequired: true, financierName: 'Axis Bank Auto', ownerId: 'exec_2', stage: 'Closed Lost', lostReason: '4-week waiting period unacceptable', daysAgo: 62, closeDeltaDays: -58 },
    { leadIdx: 19, vehicleId: 'veh_1', discountRequested: 30000, discountStatus: 'Rejected', exchangeBonus: 0, financeRequired: true, financierName: 'SBI Car Loan', ownerId: 'exec_5', stage: 'Closed Lost', lostReason: 'Buyer deferred purchase by 6 months', daysAgo: 85, closeDeltaDays: -80 },
    { leadIdx: 26, vehicleId: 'veh_3', discountRequested: 85000, discountStatus: 'Rejected', exchangeBonus: 0, financeRequired: false, ownerId: 'exec_2', stage: 'Closed Lost', lostReason: 'Opted for pre-owned luxury vehicle', daysAgo: 138, closeDeltaDays: -132 },
  ];

  return rawDeals.map((d, idx) => {
    const vehicle = vehicleMap.get(d.vehicleId) ?? vehicles[0];
    const lead = d.leadIdx !== undefined ? leads[d.leadIdx] : undefined;
    const cust = d.custIdx !== undefined ? customers[d.custIdx] : undefined;
    const customerName = cust
      ? `${cust.firstName} ${cust.lastName}`
      : lead
        ? `${lead.firstName} ${lead.lastName}`
        : 'Showroom Buyer';
    const effectiveDiscount = d.discountStatus === 'Rejected' ? 0 : d.discountRequested;
    const finalValue = Math.max(0, vehicle.exShowroomPrice - effectiveDiscount - d.exchangeBonus);
    return {
      id: `deal_${idx + 1}`,
      dealName: `${customerName} - ${vehicle.name.replace('Nova ', '')}`,
      leadId: lead?.id,
      customerId: cust?.id,
      customerName,
      vehicleId: vehicle.id,
      exShowroomPrice: vehicle.exShowroomPrice,
      discountRequested: d.discountRequested,
      discountStatus: d.discountStatus,
      discountApprovedBy: d.discountApprovedBy,
      exchangeBonus: d.exchangeBonus,
      finalValue,
      financeRequired: d.financeRequired,
      financierName: d.financierName,
      ownerId: d.ownerId,
      stage: d.stage,
      lostReason: d.lostReason,
      expectedCloseDate: daysOffsetDate(d.closeDeltaDays),
      createdAt: daysOffsetISO(-d.daysAgo, 11, 30),
      updatedAt: daysOffsetISO(-Math.max(0, d.daysAgo - 2), 17, 0),
    };
  });
}

function createDummyServiceVisits(customers: Customer[]): ServiceVisit[] {
  const stateCodes = ['MH 02', 'KA 03', 'MH 12', 'DL 08', 'GJ 01', 'TS 09', 'RJ 14', 'TN 01', 'KL 07', 'GJ 05'];
  const serviceTypes: ServiceType[] = [
    'Periodic Maintenance',
    'EV Diagnostics',
    'Accessories Fitment',
    'Warranty Repair',
    'Body Shop',
  ];

  return customers.map((cust, idx) => {
    const vehicleId = cust.ownedVehicleIds[0] ?? 'veh_1';
    const isEv = vehicleId === 'veh_6';
    const serviceType: ServiceType = isEv && idx % 2 === 0 ? 'EV Diagnostics' : serviceTypes[idx % serviceTypes.length];
    const status: ServiceStatus =
      idx < 3 ? 'Scheduled' : idx < 6 ? 'In Service' : 'Completed';
    const daysDelta = status === 'Scheduled' ? 2 + idx : status === 'In Service' ? 0 : -(7 + idx * 6);
    const costBase =
      serviceType === 'Periodic Maintenance'
        ? 6800
        : serviceType === 'EV Diagnostics'
          ? 4200
          : serviceType === 'Accessories Fitment'
            ? 14500
            : serviceType === 'Warranty Repair'
              ? 2400
              : 18500;
    const cost = costBase + (idx % 4) * 1250;
    const regNum = `${stateCodes[idx % stateCodes.length]} ${String.fromCharCode(65 + (idx % 8))}${String.fromCharCode(75 + (idx % 6))} ${4100 + idx * 137}`;
    const csatRating = status === 'Completed' ? (idx % 5 === 0 ? 4 : 5) : undefined;

    return {
      id: `sv_${idx + 1}`,
      customerId: cust.id,
      customerName: `${cust.firstName} ${cust.lastName}`,
      vehicleId,
      registrationNumber: regNum,
      serviceType,
      visitDate: daysOffsetDate(daysDelta),
      advisorName: 'Ritu Verma',
      cost,
      status,
      csatRating,
      notes:
        status === 'Completed'
          ? `${serviceType} completed on schedule; multi-point safety inspection passed.`
          : `${serviceType} bay slot confirmed with complimentary pickup & drop.`,
    };
  });
}

function createDummyFollowUps(customers: Customer[]): CustomerFollowUp[] {
  const templates: Array<{
    custIdx: number;
    type: FollowUpType;
    channel: FollowUpChannel;
    priority: FollowUpPriority;
    status: FollowUpStatus;
    dueDeltaDays: number;
    subject: string;
    notes: string;
    outcomeNotes?: string;
  }> = [
    { custIdx: 7, type: 'Payment / Document Follow-Up', channel: 'WhatsApp', priority: 'High', status: 'Pending', dueDeltaDays: -4, subject: 'Collect updated PAN address proof for KYC', notes: 'Customer promised scanned copy on WhatsApp.' },
    { custIdx: 16, type: 'Insurance / Warranty Renewal', channel: 'Call', priority: 'High', status: 'Pending', dueDeltaDays: -2, subject: 'Zero-dep insurance & KYC renewal call', notes: 'Policy expiring next week; offer cashless renewal.' },
    { custIdx: 19, type: 'Exchange / Upgrade Pitch', channel: 'Call', priority: 'High', status: 'Pending', dueDeltaDays: -1, subject: '2-year loyalty exchange valuation pitch', notes: 'Offer complimentary pre-owned appraisal for Nova Terra upgrade.' },
    { custIdx: 24, type: 'Exchange / Upgrade Pitch', channel: 'In-Person', priority: 'Medium', status: 'Pending', dueDeltaDays: -3, subject: 'Fleet hatchback trade-in & KYC refresh', notes: 'Schedule showroom visit for dual vehicle evaluation.' },
    { custIdx: 0, type: 'Post-Delivery Check-in', channel: 'Call', priority: 'High', status: 'Pending', dueDeltaDays: 0, subject: 'Confirm 7.4kW wallbox charging performance', notes: 'Check first 30-day EV range satisfaction and invite fleet discussion.' },
    { custIdx: 3, type: 'Feedback & CSAT', channel: 'WhatsApp', priority: 'Medium', status: 'Pending', dueDeltaDays: 0, subject: 'Post-delivery referral bonus & CSAT check', notes: 'Thank Neha for 2 colleague referrals.' },
    { custIdx: 13, type: 'Service Reminder', channel: 'WhatsApp', priority: 'Medium', status: 'Pending', dueDeltaDays: 0, subject: '10,000 km periodic service bay slot', notes: 'Send morning pickup availability via WhatsApp.' },
    { custIdx: 1, type: 'Feedback & CSAT', channel: 'Call', priority: 'Medium', status: 'Pending', dueDeltaDays: 2, subject: '1-month SUV highway drive feedback', notes: 'Ask about Coorg trip comfort and accessory needs.' },
    { custIdx: 5, type: 'Service Reminder', channel: 'Call', priority: 'High', status: 'Pending', dueDeltaDays: 4, subject: 'Priority multi-car service scheduling', notes: 'Coordinate joint pickup for both family vehicles.' },
    { custIdx: 18, type: 'Exchange / Upgrade Pitch', channel: 'Email', priority: 'Medium', status: 'Pending', dueDeltaDays: 6, subject: 'Exclusive EV Crossover test drive invite', notes: 'Share Nova Volt AWD comparison deck.' },
    { custIdx: 20, type: 'Exchange / Upgrade Pitch', channel: 'Call', priority: 'High', status: 'Pending', dueDeltaDays: 9, subject: 'Flagship SUV upgrade loyalty offer', notes: 'Share Rs. 35,000 loyalty bonus eligibility.' },
    { custIdx: 22, type: 'Payment / Document Follow-Up', channel: 'SMS', priority: 'Low', status: 'Pending', dueDeltaDays: 14, subject: 'KYC document refresh before annual service', notes: 'Send secure upload link.' },
    { custIdx: 15, type: 'Service Reminder', channel: 'Call', priority: 'Low', status: 'Pending', dueDeltaDays: 18, subject: 'Annual AC sanitization & wheel alignment', notes: 'Pre-monsoon service checkup.' },
    { custIdx: 2, type: 'Post-Delivery Check-in', channel: 'Call', priority: 'Medium', status: 'Completed', dueDeltaDays: -12, subject: 'Extended warranty booklet delivery confirm', notes: 'Verify 5-year warranty certificate received.', outcomeNotes: 'Customer confirmed digital warranty certificate received; 5/5 feedback.' },
    { custIdx: 6, type: 'Feedback & CSAT', channel: 'Email', priority: 'Low', status: 'Completed', dueDeltaDays: -20, subject: 'Quarterly executive sedan satisfaction check', notes: 'Collect chauffeur comfort feedback.', outcomeNotes: 'Very happy with rear AC and CVT smoothness.' },
    { custIdx: 9, type: 'Post-Delivery Check-in', channel: 'WhatsApp', priority: 'Medium', status: 'Completed', dueDeltaDays: -28, subject: 'Solar home charger telemetry check', notes: 'Confirm overnight charge schedule.', outcomeNotes: 'Charging seamlessly on rooftop solar; no issues.' },
    { custIdx: 23, type: 'Feedback & CSAT', channel: 'Call', priority: 'High', status: 'Completed', dueDeltaDays: -35, subject: 'Thank-you call for 3 customer referrals', notes: 'Deliver referral voucher.', outcomeNotes: 'Appreciated voucher; interested in upcoming EV SUV.' },
    { custIdx: 12, type: 'Service Reminder', channel: 'SMS', priority: 'Low', status: 'Skipped', dueDeltaDays: -15, subject: 'Dashcam fitment camp invite', notes: 'Already installed during earlier visit.', outcomeNotes: 'Customer already completed accessory fitment.' },
  ];

  return templates.map((t, idx) => {
    const cust = customers[t.custIdx] ?? customers[0];
    const nowIso = daysOffsetISO(t.dueDeltaDays, 10, 0);
    return {
      id: `fu_${idx + 1}`,
      customerId: cust.id,
      customerName: `${cust.firstName} ${cust.lastName}`,
      phone: cust.phone,
      vehicleId: cust.ownedVehicleIds[0],
      ownerId: cust.ownerId,
      type: t.type,
      channel: t.channel,
      priority: t.priority,
      status: t.status,
      dueDate: daysOffsetDate(t.dueDeltaDays),
      subject: t.subject,
      notes: t.notes,
      outcomeNotes: t.outcomeNotes,
      completedAt: t.status === 'Completed' ? nowIso : undefined,
      createdAt: daysOffsetISO(t.dueDeltaDays - 7, 9, 30),
      updatedAt: nowIso,
    };
  });
}

function createDummyActivities(leads: Lead[], deals: Deal[], customers: Customer[]): ActivityEntry[] {
  const entries: ActivityEntry[] = [
    { id: 'act_1', recordType: 'lead', recordId: leads[0].id, type: 'Call', subject: 'Initial Discovery Call', description: 'Discussed Nova Terra ZX Petrol variant, exchange valuation, and HDFC financing.', createdBy: 'Anil Sharma', createdAt: daysOffsetISO(-4, 12, 0) },
    { id: 'act_2', recordType: 'lead', recordId: leads[0].id, type: 'Status Change', subject: 'Qualified after Test Drive', description: 'Customer completed expressway test drive and requested final quotation.', createdBy: 'Anil Sharma', createdAt: daysOffsetISO(-2, 14, 0) },
    { id: 'act_3', recordType: 'deal', recordId: deals[0].id, type: 'Approval', subject: 'Discount Requested: Rs. 45,000', description: 'Submitted special corporate discount request for Showroom Manager review.', createdBy: 'Anil Sharma', createdAt: daysOffsetISO(-1, 16, 30) },
    { id: 'act_4', recordType: 'deal', recordId: deals[1].id, type: 'Approval', subject: 'Discount Approved (Rs. 25,000)', description: 'Approved loyalty discount by Meera Kapoor.', createdBy: 'Meera Kapoor', createdAt: daysOffsetISO(-3, 15, 0) },
    { id: 'act_5', recordType: 'customer', recordId: customers[0].id, type: 'Meeting', subject: 'Home Wallbox Inspection', description: 'Coordinated EV charger installation check at Bandra West residence.', createdBy: 'Anil Sharma', createdAt: daysOffsetISO(-14, 11, 0) },
    { id: 'act_6', recordType: 'customer', recordId: customers[3].id, type: 'Call', subject: 'Referral Program Onboarding', description: 'Shared referral codes for two colleagues interested in Nova Volt EV.', createdBy: 'Sneha Iyer', createdAt: daysOffsetISO(-7, 17, 15) },
    { id: 'act_7', recordType: 'lead', recordId: leads[1].id, type: 'Email', subject: 'EV Cost-of-Ownership Comparison Sent', description: 'Emailed 5-year petrol vs Nova Volt EV savings sheet.', createdBy: 'Pooja Mehta', createdAt: daysOffsetISO(-2, 11, 45) },
    { id: 'act_8', recordType: 'deal', recordId: deals[2].id, type: 'Note', subject: 'ICICI Auto Loan Sanction In Progress', description: 'Awaiting salary slip verification for final disbursement.', createdBy: 'Vikram Rao', createdAt: daysOffsetISO(-4, 13, 20) },
  ];
  return entries;
}

function createDummyFeedbacks(customers: Customer[], testDrives: TestDrive[]): FeedbackEntry[] {
  return [
    { id: 'fb_1', recordType: 'customer', recordId: customers[0].id, rating: 5, category: 'Delivery Experience', comment: 'Flawless EV handover and wallbox installation guidance.', submittedBy: `${customers[0].firstName} ${customers[0].lastName}`, createdAt: daysOffsetISO(-15, 18, 0) },
    { id: 'fb_2', recordType: 'customer', recordId: customers[1].id, rating: 5, category: 'Sales Consultation', comment: 'Transparent pricing and prompt test drive arrangement.', submittedBy: `${customers[1].firstName} ${customers[1].lastName}`, createdAt: daysOffsetISO(-22, 16, 0) },
    { id: 'fb_3', recordType: 'customer', recordId: customers[2].id, rating: 5, category: 'Service Quality', comment: 'Zero wait time at periodic maintenance bay.', submittedBy: `${customers[2].firstName} ${customers[2].lastName}`, createdAt: daysOffsetISO(-12, 15, 30) },
    { id: 'fb_4', recordType: 'customer', recordId: customers[3].id, rating: 5, category: 'Delivery Experience', comment: 'Loved the digital paperwork and showroom hospitality.', submittedBy: `${customers[3].firstName} ${customers[3].lastName}`, createdAt: daysOffsetISO(-9, 14, 0) },
    { id: 'fb_5', recordType: 'testDrive', recordId: testDrives[4].id, rating: 5, category: 'Test Drive Experience', comment: 'Expressway route highlighted turbo SUV performance well.', submittedBy: testDrives[4].prospectName, createdAt: daysOffsetISO(-2, 13, 0) },
    { id: 'fb_6', recordType: 'testDrive', recordId: testDrives[7].id, rating: 5, category: 'Test Drive Experience', comment: 'Silent EV cabin and smooth regen modes impressed the family.', submittedBy: testDrives[7].prospectName, createdAt: daysOffsetISO(-13, 12, 30) },
  ];
}

function createDummyNews(): { newsArticles: NewsArticle[]; upcomingCars: UpcomingCar[] } {
  const newsArticles: NewsArticle[] = [
    {
      id: 'news_seed_1',
      title: 'India EV Crossover Demand Climbs 34% Ahead of New Charging Corridor Rollout',
      summary:
        'Urban buyers in Mumbai, Bengaluru, and Delhi-NCR are increasingly shortlisting 450+ km range EVs as highway DC fast chargers expand across major expressways.',
      category: 'Market & EV',
      sourceName: 'AutoRetail India Brief',
      publishedAt: daysOffsetDate(-3),
      impactTag: 'Pitch Nova Volt EV',
      bookmarked: true,
    },
    {
      id: 'news_seed_2',
      title: 'RBI Repo Stability Keeps Festive & Q4 Auto Loan EMIs Competitive at 8.75%',
      summary:
        'Partner banks including HDFC, ICICI, and SBI have retained special green EV and salaried auto loan slabs, boosting finance conversion for Rs. 10L-18L SUVs.',
      category: 'Policy & Finance',
      sourceName: 'DriveIQ Finance Desk',
      publishedAt: daysOffsetDate(-6),
      impactTag: 'Highlight Low EMI',
    },
    {
      id: 'news_seed_3',
      title: 'Showroom Advisory: Dual-Cylinder CNG Hatchbacks Lead First-Time Buyer Enquiries',
      summary:
        'With factory-fitted bi-fuel warranties and minimal boot compromise, CNG hatchbacks are capturing 28% of walk-in city commuter footfall.',
      category: 'Showroom Bulletin',
      sourceName: 'DriveIQ Showroom Desk',
      publishedAt: daysOffsetDate(-9),
      impactTag: 'Stock Focus: Spark CNG',
    },
  ];

  const upcomingCars: UpcomingCar[] = [
    {
      id: 'upc_seed_1',
      modelName: 'Nova Terra 7-Seater Hybrid',
      brand: 'Nova Motors',
      bodyType: 'SUV',
      powertrain: 'Hybrid',
      expectedLaunch: 'Q2 2027',
      estimatedPriceRange: 'Rs. 16.5L - 21.0L',
      highlights: 'Strong-hybrid 3-row family SUV delivering 24 km/l combined efficiency with ADAS Level 2.',
      watchlistCount: 14,
    },
    {
      id: 'upc_seed_2',
      modelName: 'Nova Spark EV City',
      brand: 'Nova Motors',
      bodyType: 'Hatchback',
      powertrain: 'EV',
      expectedLaunch: 'Q1 2027',
      estimatedPriceRange: 'Rs. 8.9L - 11.4L',
      highlights: '340 km ARAI range urban electric hatchback with 45-minute DC fast charging.',
      watchlistCount: 22,
    },
    {
      id: 'upc_seed_3',
      modelName: 'Nova Aria Turbo RS',
      brand: 'Nova Motors',
      bodyType: 'Sedan',
      powertrain: 'Petrol',
      expectedLaunch: 'March 2027',
      estimatedPriceRange: 'Rs. 12.8L - 15.2L',
      highlights: '1.5L direct-injection turbo petrol sedan with paddle shifters and ventilated seats.',
      watchlistCount: 9,
    },
  ];

  return { newsArticles, upcomingCars };
}

export function createFullDummyWorkspaceData(): {
  users: ShowroomUser[];
  vehicles: Vehicle[];
  leads: Lead[];
  customers: Customer[];
  customerFollowUps: CustomerFollowUp[];
  testDrives: TestDrive[];
  deals: Deal[];
  serviceVisits: ServiceVisit[];
  activities: ActivityEntry[];
  feedbacks: FeedbackEntry[];
  newsArticles: NewsArticle[];
  upcomingCars: UpcomingCar[];
} {
  const customers = createDummyCustomers();
  const leads = createDummyLeads();
  const testDrives = createDummyTestDrives(leads, customers);
  const deals = createDummyDeals(leads, customers, DEFAULT_SHOWROOM_VEHICLES);
  const serviceVisits = createDummyServiceVisits(customers);
  const customerFollowUps = createDummyFollowUps(customers);
  const activities = createDummyActivities(leads, deals, customers);
  const feedbacks = createDummyFeedbacks(customers, testDrives);
  const { newsArticles, upcomingCars } = createDummyNews();

  return {
    users: DEFAULT_SHOWROOM_USERS,
    vehicles: DEFAULT_SHOWROOM_VEHICLES,
    leads,
    customers,
    customerFollowUps,
    testDrives,
    deals,
    serviceVisits,
    activities,
    feedbacks,
    newsArticles,
    upcomingCars,
  };
}

export function createEmptyWorkspaceData(): {
  users: ShowroomUser[];
  vehicles: Vehicle[];
  leads: Lead[];
  customers: Customer[];
  customerFollowUps: CustomerFollowUp[];
  testDrives: TestDrive[];
  deals: Deal[];
  serviceVisits: ServiceVisit[];
  activities: ActivityEntry[];
  feedbacks: FeedbackEntry[];
} {
  return {
    users: DEFAULT_SHOWROOM_USERS,
    vehicles: DEFAULT_SHOWROOM_VEHICLES,
    leads: [],
    customers: [],
    customerFollowUps: [],
    testDrives: [],
    deals: [],
    serviceVisits: [],
    activities: [],
    feedbacks: [],
  };
}
