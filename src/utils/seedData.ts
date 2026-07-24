import { HeritageSite } from '../models/HeritageSite.js';
import { Slot } from '../models/Slot.js';
import { generateSlotsForSite } from '../services/slotService.js';

const INITIAL_SITES = [
  {
    name: 'Taj Mahal',
    slug: 'taj-mahal',
    description:
      'An immense mausoleum of white marble, built in Agra between 1631 and 1648 by order of the Mughal emperor Shah Jahan in memory of his favourite wife. It is the jewel of Muslim art in India and one of the universally admired masterpieces of world heritage.',
    historicalContext:
      'Commissioned by Shah Jahan in 1631 to hold the tomb of his beloved wife Mumtaz Mahal. Built by over 20,000 artisans over two decades.',
    location: {
      state: 'Uttar Pradesh',
      city: 'Agra',
      address: 'Dharmapuri, Forest Colony, Tajganj, Agra, Uttar Pradesh 282001',
      coordinates: { type: 'Point', coordinates: [78.0421, 27.1751] },
    },
    category: 'Tomb',
    images: [
      'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80',
    ],
    ticketPricing: {
      domesticPrice: 50,
      foreignerPrice: 1100,
      saarcPrice: 540,
      childPrice: 0,
    },
    operatingHours: {
      openTime: '06:00 AM',
      closeTime: '06:30 PM',
      closedDays: ['Friday'],
    },
    maxCapacityPerSlot: 1500,
    rules: [
      'Original Govt Photo ID mandatory for entry',
      'Friday closed for general public',
      'Shoe covers mandatory on marble platform',
      'No photography permitted inside inner sanctum mausoleum',
    ],
    isFeatured: true,
    rating: { avgRating: 4.9, numReviews: 2450 },
  },
  {
    name: 'Qutub Minar Complex',
    slug: 'qutub-minar',
    description:
      'A 73-metre high tower of victory, built in 1193 by Qutab-ud-din Aibak immediately after the defeat of Delhi last Hindu kingdom. The tower has five distinct storeys, each marked by a projecting balcony.',
    historicalContext:
      'The construction was started by Qutb-ud-din Aibak and completed by his successor Iltutmish. The complex also features the famous unrusting Iron Pillar of Delhi.',
    location: {
      state: 'Delhi',
      city: 'New Delhi',
      address: 'Seth Sarai, Mehrauli, New Delhi, Delhi 110030',
      coordinates: { type: 'Point', coordinates: [77.1855, 28.5244] },
    },
    category: 'Ancient Monument',
    images: [
      'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=1200&q=80',
    ],
    ticketPricing: {
      domesticPrice: 40,
      foreignerPrice: 600,
      saarcPrice: 300,
      childPrice: 0,
    },
    operatingHours: {
      openTime: '06:00 AM',
      closeTime: '06:00 PM',
      closedDays: [],
    },
    maxCapacityPerSlot: 800,
    rules: [
      'Carry valid photo identity proof',
      'No drone flying permitted',
      'Tripods allowed with special ASI permission',
    ],
    isFeatured: true,
    rating: { avgRating: 4.8, numReviews: 1820 },
  },
  {
    name: 'Red Fort (Lal Qila)',
    slug: 'red-fort',
    description:
      'Historic fort in Old Delhi that served as the main residence of the Mughal Emperors. Emperor Shah Jahan commissioned construction of the Red Fort on 12 May 1638, when he decided to shift his capital from Agra to Delhi.',
    historicalContext:
      'Architectural masterpiece representing the peak of Mughal creativity under Shah Jahan. Every Independence Day, the Prime Minister hoists the Indian flag at its ramparts.',
    location: {
      state: 'Delhi',
      city: 'Old Delhi',
      address: 'Netaji Subhash Marg, Lal Qila, Chandni Chowk, New Delhi, Delhi 110006',
      coordinates: { type: 'Point', coordinates: [77.241, 28.6562] },
    },
    category: 'Fort',
    images: [
      'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1200&q=80',
    ],
    ticketPricing: {
      domesticPrice: 50,
      foreignerPrice: 600,
      saarcPrice: 300,
      childPrice: 0,
    },
    operatingHours: {
      openTime: '09:30 AM',
      closeTime: '04:30 PM',
      closedDays: ['Monday'],
    },
    maxCapacityPerSlot: 1000,
    rules: [
      'Monday closed for maintenance',
      'Heavy baggage and luggage not allowed inside museum buildings',
    ],
    isFeatured: true,
    rating: { avgRating: 4.7, numReviews: 1430 },
  },
  {
    name: 'Amer Fort (Amber Fort)',
    slug: 'amer-fort',
    description:
      'Majestic fort located in Amer, Rajasthan. Known for its artistic Hindu style elements with large ramparts and series of gates and cobbled paths, overlooking Maota Lake.',
    historicalContext:
      'Constructed by Raja Man Singh in 1592 AD. Made of red sandstone and marble, layout includes Diwan-e-Aam and the breathtaking Sheesh Mahal (Mirror Palace).',
    location: {
      state: 'Rajasthan',
      city: 'Jaipur',
      address: 'Devisinghpura, Amer, Jaipur, Rajasthan 302001',
      coordinates: { type: 'Point', coordinates: [75.8513, 26.9855] },
    },
    category: 'Fort',
    images: [
      'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=80',
    ],
    ticketPricing: {
      domesticPrice: 100,
      foreignerPrice: 500,
      saarcPrice: 250,
      childPrice: 0,
    },
    operatingHours: {
      openTime: '08:00 AM',
      closeTime: '05:30 PM',
      closedDays: [],
    },
    maxCapacityPerSlot: 1200,
    rules: [
      'Sound and light show tickets sold separately',
      'Stay within marked safety walkways along fort ramparts',
    ],
    isFeatured: true,
    rating: { avgRating: 4.9, numReviews: 2100 },
  },
  {
    name: 'Ajanta Caves',
    slug: 'ajanta-caves',
    description:
      'Rock-cut Buddhist cave monuments dating from the 2nd century BCE to about 480 CE in Aurangabad district of Maharashtra state.',
    historicalContext:
      'World-famous masterpieces of Buddhist religious art with mural paintings and stone sculptures.',
    location: {
      state: 'Maharashtra',
      city: 'Sambhaji Nagar (Aurangabad)',
      address: 'Ajanta Caves Road, Lenapur, Maharashtra 431117',
      coordinates: { type: 'Point', coordinates: [75.7033, 20.5523] },
    },
    category: 'Cave',
    images: [
      'https://images.unsplash.com/photo-1600100397608-f010e423b971?auto=format&fit=crop&w=1200&q=80',
    ],
    ticketPricing: {
      domesticPrice: 40,
      foreignerPrice: 600,
      saarcPrice: 300,
      childPrice: 0,
    },
    operatingHours: {
      openTime: '09:00 AM',
      closeTime: '05:00 PM',
      closedDays: ['Monday'],
    },
    maxCapacityPerSlot: 600,
    rules: [
      'Flash photography strictly prohibited inside cave murals',
      'Monday closed',
    ],
    isFeatured: false,
    rating: { avgRating: 4.8, numReviews: 950 },
  },
];

export const seedDatabaseIfEmpty = async (): Promise<void> => {
  try {
    const existingCount = await HeritageSite.countDocuments();
    if (existingCount === 0) {
      console.log('🌱 [Seeder] Database is empty. Seeding initial Heritage Monuments...');
      const createdSites = await HeritageSite.insertMany(INITIAL_SITES);
      console.log(`✅ [Seeder] Successfully seeded ${createdSites.length} heritage sites!`);

      // Generate slots for next 14 days
      const today = new Date();
      const nextWeek = new Date();
      nextWeek.setDate(today.getDate() + 14);

      const startDateStr = today.toISOString().split('T')[0];
      const endDateStr = nextWeek.toISOString().split('T')[0];

      for (const site of createdSites) {
        await generateSlotsForSite(String((site as any)._id), startDateStr, endDateStr);
      }
      console.log('✅ [Seeder] Automatically generated time slots for the next 14 days!');
    }
  } catch (error) {
    console.error('❌ [Seeder] Error seeding database:', error);
  }
};
