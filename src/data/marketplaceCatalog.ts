export interface CategoryDef {
  name: string;
  slug: string;
  superCategory: 'Residential' | 'Commercial' | 'Rental' | 'New Projects';
  description: string;
  heroImage: string;
}

export const CATEGORY_GROUPS: {
  superCategory: 'Residential' | 'Commercial' | 'Rental' | 'New Projects';
  tagline: string;
  accent: string;
  items: { name: string; description: string; image: string }[];
}[] = [
  {
    superCategory: 'Residential',
    tagline: 'Private Estates, Sculptural Villas, Mansions & Sovereign Residences',
    accent: '#C9A96E',
    items: [
      { name: 'Villas', description: 'Private architectural villas crafted with bespoke stone, timber, and tranquil landscaped grounds.', image: '/images/property-villa-1.jpg' },
      { name: 'Luxury Villas', description: 'Cantilevered architectural villas with private pools and panoramic vistas.', image: '/images/hero-villa.jpg' },
      { name: 'Independent Houses', description: 'Freestanding private residences with walled gardens and bespoke interiors.', image: '/images/property-residence-3.jpg' },
      { name: 'Bungalows', description: 'Low-slung heritage and contemporary limestone bungalows with expansive verandas.', image: '/images/property-manor-4.jpg' },
      { name: 'Duplex', description: 'Double-height two-level residences uniting dramatic vertical volume and intimacy.', image: '/images/interior-kitchen.jpg' },
      { name: 'Triplex', description: 'Three-level architectural sanctuaries with rooftop lounges and private lifts.', image: '/images/property-residence-3.jpg' },
      { name: 'Apartments', description: 'Curated turnkey apartments in trophy architectural towers.', image: '/images/interior-living.jpg' },
      { name: 'Flats', description: 'Well-proportioned designer residential flats in prime walkable enclaves.', image: '/images/interior-bedroom.jpg' },
      { name: 'Studio Apartments', description: 'Ultra-refined pied-à-terre studio residences for global executives.', image: '/images/interior-bedroom.jpg' },
      { name: 'Penthouses', description: 'Full-floor crown residences with wrap-around sky terraces and private pools.', image: '/images/property-penthouse-5.jpg' },
      { name: 'Mansions', description: 'Multi-acre trophy compounds designed for sovereign generational living.', image: '/images/property-estate-2.jpg' },
      { name: 'Farmhouses', description: 'Private country estates set amid olive orchards, vineyards, and equestrian grounds.', image: '/images/property-manor-4.jpg' },
      { name: 'Row Houses', description: 'Townhouse-style architectural row residences with private courtyards.', image: '/images/property-estate-2.jpg' },
      { name: 'Holiday Homes', description: 'Coastal and alpine retreats engineered for effortless seasonal escapes.', image: '/images/hero-villa.jpg' },
      { name: 'Serviced Apartments', description: 'Five-star hotel-serviced residences with concierge and bespoke furnishings.', image: '/images/property-atrium-6.jpg' },
      { name: 'Residential Plots', description: 'Prime titled freehold parcels ready for custom Aurelia ground-up villas.', image: '/images/hero-villa.jpg' },
    ],
  },
  {
    superCategory: 'Commercial',
    tagline: 'Grade-A Corporate Towers, Architectural Showrooms & Institutional Assets',
    accent: '#A855F7',
    items: [
      { name: 'Offices', description: 'Turnkey contemporary office floors in prestigious central business districts.', image: '/images/commercial-office.jpg' },
      { name: 'Corporate Offices', description: 'Full-plate Grade-A global headquarters with sky gardens and acoustic suites.', image: '/images/commercial-office.jpg' },
      { name: 'Shops', description: 'High-footfall luxury boulevard boutiques and flagship storefronts.', image: '/images/property-atrium-6.jpg' },
      { name: 'Showrooms', description: 'Double-height gallery showrooms crafted for automotive, couture, and art brands.', image: '/images/property-atrium-6.jpg' },
      { name: 'Retail Spaces', description: 'Prime experiential retail destinations within landmark mixed-use districts.', image: '/images/commercial-tower.jpg' },
      { name: 'Commercial Buildings', description: 'Entire institutional architectural towers and income-yielding trophy assets.', image: '/images/commercial-tower.jpg' },
      { name: 'Warehouses', description: 'Climate-controlled fine-art vaults and Grade-A logistics hubs.', image: '/images/commercial-tower.jpg' },
      { name: 'Industrial Buildings', description: 'Modern precision manufacturing and high-tech R&D campuses.', image: '/images/commercial-office.jpg' },
      { name: 'Commercial Land', description: 'Strategic commercial zoning parcels for flagship towers and hospitality resorts.', image: '/images/commercial-tower.jpg' },
    ],
  },
  {
    superCategory: 'Rental',
    tagline: 'Turnkey Luxury Leases, Seasonal Villa Retreats & Executive Serviced Living',
    accent: '#38BDF8',
    items: [
      { name: 'Houses', description: 'Private gated family homes with manicured grounds and security for lease.', image: '/images/property-villa-1.jpg' },
      { name: 'Villas', description: 'Private oceanfront and hillside villas available for seasonal or annual lease.', image: '/images/hero-villa.jpg' },
      { name: 'Apartments', description: 'Designer high-rise apartments in premier metropolitan neighborhoods.', image: '/images/interior-living.jpg' },
      { name: 'Penthouses', description: 'Full-floor trophy penthouses available for private executive lease.', image: '/images/property-penthouse-5.jpg' },
      { name: 'Furnished Apartments', description: 'Move-in ready residences dressed with curated Italian furniture and art.', image: '/images/interior-living.jpg' },
      { name: 'Unfurnished Apartments', description: 'Architectural blank-canvas residences awaiting your bespoke personal collection.', image: '/images/interior-kitchen.jpg' },
      { name: 'PG', description: 'Curated executive paying-guest private suites with dining and housekeeping.', image: '/images/interior-bedroom.jpg' },
      { name: 'Co-living', description: 'Design-forward boutique co-living residences with private club lounges.', image: '/images/property-atrium-6.jpg' },
      { name: 'Serviced Apartments', description: 'Hospitality-managed suites offering flexible executive lease terms.', image: '/images/interior-bedroom.jpg' },
    ],
  },
  {
    superCategory: 'New Projects',
    tagline: 'Pre-Launch Masterplans, Under-Construction Towers & Ready-to-Move Landmarks',
    accent: '#E2C792',
    items: [
      { name: 'New Launch', description: 'Freshly unveiled boutique towers and gated villa sanctuaries with launch pricing.', image: '/images/commercial-tower.jpg' },
      { name: 'Upcoming Projects', description: 'Exclusive early-access architectural masterplans prior to public release.', image: '/images/commercial-tower.jpg' },
      { name: 'Under Construction', description: 'Active landmark developments with milestone-linked RERA escrow plans.', image: '/images/property-penthouse-5.jpg' },
      { name: 'Ready to Move', description: 'Newly completed residences with occupancy certificates and immediate handover.', image: '/images/property-villa-1.jpg' },
      { name: 'Premium Projects', description: 'Integrated architectural districts uniting living, wellness, and private clubs.', image: '/images/property-estate-2.jpg' },
      { name: 'Luxury Residential Projects', description: 'Signature low-density residential enclaves crafted by world-renowned architects.', image: '/images/hero-villa.jpg' },
    ],
  },
];

export const ALL_CATEGORIES: CategoryDef[] = CATEGORY_GROUPS.flatMap((g) =>
  g.items.map((it) => ({
    name: it.name,
    slug: `${g.superCategory.toLowerCase().replace(/\s+/g, '-')}-${it.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    superCategory: g.superCategory,
    description: it.description,
    heroImage: it.image,
  }))
);

export const ALL_PROPERTY_TYPE_NAMES = Array.from(new Set(ALL_CATEGORIES.map((c) => c.name)));

export const BUILDERS = [
  {
    name: 'Aurelia Signature Estates',
    headquarters: 'Beverly Hills & Zurich',
    delivered: '46 Landmarks',
    experience: '14 Years',
    specialty: 'Cantilevered Limestone Villas & Coastal Sanctuaries',
    rating: 4.9,
    image: '/images/hero-villa.jpg',
  },
  {
    name: 'Aurelia Global Developments',
    headquarters: 'Dubai & London',
    delivered: '28 Towers',
    experience: '12 Years',
    specialty: 'Net-Zero Sky Penthouses & Waterfront Residences',
    rating: 4.9,
    image: '/images/commercial-tower.jpg',
  },
  {
    name: 'Grosvenor Aurelia Collective',
    headquarters: 'Mayfair, London',
    delivered: '34 Townhouses',
    experience: '18 Years',
    specialty: 'Heritage Facade Restorations & Turnkey Interiors',
    rating: 4.8,
    image: '/images/interior-living.jpg',
  },
];

export const AGENTS = [
  {
    name: 'Elena Vance, AIA',
    role: 'Managing Partner & Principal Estate Advisor',
    city: 'Beverly Hills • Malibu • Zurich',
    dealsClosed: '$640M+',
    listingsCount: 6,
    phone: '+1 (310) 555-0194',
    email: 'elena@aurelia-atelier.com',
    avatar: 'EV',
    verified: true,
  },
  {
    name: 'Marcus Sterling',
    role: 'Director of Private & Commercial Acquisitions',
    city: 'Los Angeles • New York • Dubai',
    dealsClosed: '$520M+',
    listingsCount: 5,
    phone: '+1 (310) 555-0148',
    email: 'marcus@aurelia-atelier.com',
    avatar: 'MS',
    verified: true,
  },
  {
    name: 'Soraia Al-Mansoor',
    role: 'Head of Turnkey Luxury Leases & Penthouses',
    city: 'London • New York • West Hollywood',
    dealsClosed: '$390M+',
    listingsCount: 5,
    phone: '+44 20 7946 0821',
    email: 'soraia@aurelia-atelier.com',
    avatar: 'SA',
    verified: true,
  },
];

export const INSIGHTS_ARTICLES = [
  {
    id: 'travertine-architecture-2026',
    category: 'Architecture & Design',
    title: 'Why Honed Travertine & Cantilevered Glass Lead 2026 Trophy Villa Valuations',
    readTime: '6 min read',
    date: 'December 2026',
    image: '/images/hero-villa.jpg',
    excerpt:
      'Residences uniting monolithic natural stone with passive thermal glazing commanded an 18.4% resale premium across Beverly Hills, London, and Dubai in 2026.',
    body: [
      'Discerning global collectors have pivoted decisively away from glossy, high-maintenance finishes toward serene architectural permanence. Honed Roman travertine, blackened bronze, and smoked European oak age gracefully while lowering lifecycle upkeep.',
      'Across Aurelia-advised transactions, properties engineered with deep structural cantilevers and floor-to-ceiling acoustic glass consistently achieved faster closing timelines and stronger institutional appraisal stability.',
    ],
  },
  {
    id: 'rera-escrow-guide',
    category: 'Legal & Investment',
    title: 'Understanding RERA Escrow Protection & Configurable 10% Reservation Deposits',
    readTime: '5 min read',
    date: 'December 2026',
    image: '/images/commercial-tower.jpg',
    excerpt:
      'How structured reservation deposits, transparent cancellation policies, and verified title deeds safeguard international luxury buyers.',
    body: [
      'A disciplined booking protocol separates genuine luxury marketplaces from informal brokerage portals. Always confirm that your booking deposit percentage is transparently calculated, tied to an itemized receipt, and verified server-side prior to execution.',
      'Before completing closing, verify RERA registration numbers, occupancy certificates, maintenance fee schedules, and freehold ownership deeds—all surfaced directly on every Aurelia Property Explore page.',
    ],
  },
  {
    id: 'rental-yield-penthouses',
    category: 'Market Intelligence',
    title: 'Turnkey Furnished Penthouses vs. Commercial Showrooms: 2027 Yield Benchmark',
    readTime: '7 min read',
    date: 'November 2026',
    image: '/images/property-penthouse-5.jpg',
    excerpt:
      'Comparing net rental yields, cap rates, and 5-year appreciation curves across Mayfair, Beverly Hills, Zurich, and DIFC.',
    body: [
      'While prime residential penthouses deliver resilient capital appreciation alongside 4.5%–6.2% gross yields, Grade-A architectural showrooms and full-floor corporate offices in Zurich and Beverly Hills are posting 6.8%–8.4% net yields on multi-year institutional leases.',
      'Use the Aurelia Financial Suite calculators to model stamp duty, mortgage LTV ratios, and 10-year compounding ROI before reserving your next acquisition.',
    ],
  },
];

export const FAQS = [
  {
    q: 'How is the Property Booking Amount calculated on AURELIA?',
    a: 'By default, AURELIA applies a configurable 10% reservation deposit (Property Price × 10 / 100), with the remaining 90% due per the formal sale deed schedule. Administrators can adjust this percentage globally in Executive Settings, and the exact payable deposit and cancellation terms are always disclosed before payment confirmation.',
  },
  {
    q: 'How is Property Booking different from Private Consultation Booking?',
    a: 'Property Booking reserves a specific listed property with a unique Booking ID, server-verified deposit payment, and downloadable receipt. Private Consultation Booking schedules an architectural, interior design, or advisory appointment with our studio partners using our appointment calendar.',
  },
  {
    q: 'Are all listings on AURELIA RERA-verified and owner-authenticated?',
    a: 'Every listing displays clear Verified, RERA Registered, and Owner Listed badges. New owner submissions pass through a multi-stage Admin approval workflow (Draft → Pending Review → Approved → Published) before appearing publicly.',
  },
  {
    q: 'Can I explore properties in 3D before scheduling an in-person site visit?',
    a: 'Yes. Every Property Explore page features an interactive 3D Architectural Viewer with 360° orbit, zoom, exterior & interior camera presets, floor-wise slicing, day/night lighting, fullscreen mode, plus a 360° room-to-room Virtual Tour and interactive Floor Plan.',
  },
  {
    q: 'Does AURELIA expose owner phone numbers publicly?',
    a: 'No. Owner contact visibility respects strict privacy permissions. Verified contact details are only revealed to authorized signed-in members when permitted by the owner, or routed discreetly via our privacy-protected enquiry relay.',
  },
  {
    q: 'Are EMI and Home Loan Calculator figures guaranteed lender quotes?',
    a: 'No. The reducing-balance EMI, amortization schedule, stamp duty, and ROI calculators provide high-precision financial estimates for planning purposes. Final interest rates, LTV eligibility, and loan approval depend on your chosen lending institution.',
  },
];
