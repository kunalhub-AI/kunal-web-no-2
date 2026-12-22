export interface User {
  id: number;
  owner_agent_uid?: string;
  name: string;
  email: string;
  role: 'admin' | 'agent' | 'customer' | 'client' | string;
  title: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  city?: string;
  state?: string;
  pin_code?: string;
  avatar: string;
  created_at?: string;
}

export interface NeighborhoodInfo {
  description?: string;
  landmarks?: string[];
  schools?: string[];
  hospitals?: string[];
  transportation?: string[];
  distances?: { label: string; distance: string }[];
}

export interface VirtualTourStop {
  id: string;
  label: string;
  image: string;
  hotspotX: number;
  hotspotY: number;
  nextId: string;
}

export interface GalleryImageItem {
  id: number;
  image_uid: string;
  gallery_uid: string;
  property_id: number;
  category_slot: string;
  storage_key: string;
  cdn_url: string;
  thumbnail_url: string;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  width: number;
  height: number;
  sha256_hash: string;
  perceptual_hash: string;
  sort_order: number;
  approval_status: string;
  license_source?: string;
  created_at?: string;
}

export interface GalleryStats {
  galleryUid: string;
  approvedCount: number;
  totalRequired: number;
  missingCategories: string[];
  canPublish: boolean;
}

export interface DuplicateImageReport {
  id: number;
  attempted_property_id: number;
  attempted_property_code?: string;
  attempted_property_title?: string;
  attempted_gallery_uid: string;
  matched_property_id: number;
  matched_property_code: string;
  matched_gallery_uid: string;
  matched_image_url: string;
  attempted_filename: string;
  detection_method: 'SHA-256 Exact' | 'Perceptual Hash Similar' | string;
  hamming_distance: number;
  similarity_pct: number;
  sha256_hash: string;
  perceptual_hash: string;
  actor_email: string;
  resolution_status: string;
  created_at: string;
}

export interface ImportJob {
  id: number;
  job_uid: string;
  source_type: string;
  source_name: string;
  status: string;
  total_rows: number;
  successful_rows: number;
  failed_rows: number;
  duplicate_rows: number;
  missing_photos_rows: number;
  invalid_price_rows: number;
  missing_desc_rows: number;
  pending_approval_rows: number;
  created_by: string;
  created_at: string;
  completed_at?: string;
}

export interface ImportJobError {
  id: number;
  job_id: number;
  row_number: number;
  error_code: string;
  error_message: string;
  raw_row_json: string;
}

export interface Property {
  id: number;
  property_uid?: string;
  code: string;
  slug?: string;
  canonical_url?: string;
  gallery_uid?: string;
  owner_agent_uid?: string;
  title: string;
  subtitle: string;
  description: string;
  price: number;
  rent_price?: number;
  deposit_amount?: number;
  lease_term?: string;
  maintenance_charges?: number;
  location: string;
  city: string;
  locality: string;
  state?: string;
  pin_code?: string;
  category: string;
  super_category: 'Residential' | 'Commercial' | 'Rental' | 'New Projects' | string;
  listing_type: string;
  bedrooms: number;
  bathrooms: number;
  balconies?: number;
  floors?: number;
  floor_number?: string;
  parking_spaces?: number;
  sqft: number;
  carpet_area?: number;
  lot_area: string;
  property_age?: string;
  facing?: string;
  furnishing?: string;
  construction_status?: string;
  possession_date?: string;
  ownership_type?: string;
  rera_id?: string;
  rera_registered?: boolean;
  owner_listed?: boolean;
  verified?: boolean;
  premium?: boolean;
  approval_status?: 'Draft' | 'Pending Images' | 'Pending Review' | 'Approved' | 'Published' | 'Archived';
  status: 'Available' | 'Under Offer' | 'Sold' | 'Reserved' | 'Rented' | 'Archived';
  featured: boolean;
  views_count?: number;
  images: string[];
  thumbnails?: string[];
  gallery_images?: GalleryImageItem[];
  gallery_stats?: GalleryStats;
  video_url?: string;
  floor_plan_url?: string;
  model_3d_url?: string;
  model_3d_preset?: string;
  virtual_tour?: VirtualTourStop[];
  amenities: string[];
  neighborhood?: NeighborhoodInfo;
  architect: string;
  builder_name?: string;
  year_built: number;
  broker_name: string;
  broker_email?: string;
  broker_phone?: string;
  owner_name?: string;
  owner_email?: string | null;
  owner_phone?: string | null;
  owner_contact_permission?: string;
  owner_contact_revealed?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PropertyReview {
  id: number;
  property_id: number;
  author_name: string;
  author_role: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface PropertyBooking {
  id: number;
  booking_code: string;
  property_id: number;
  property_code: string;
  property_title: string;
  property_type: string;
  property_location: string;
  user_id?: number | null;
  customer_name: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pin_code: string;
  total_price: number;
  booking_percentage: number;
  booking_amount: number;
  remaining_amount: number;
  payment_status: string;
  payment_method: string;
  payment_reference: string;
  payment_verified_at: string;
  booking_status: string;
  notes?: string;
  created_at: string;
}

export interface PropertyVisit {
  id: number;
  visit_code: string;
  property_id: number;
  property_code: string;
  property_title: string;
  visitor_name: string;
  email: string;
  phone: string;
  whatsapp: string;
  visit_date: string;
  visit_time: string;
  visit_mode: string;
  status: string;
  notes: string;
  created_at: string;
}

export interface PropertyEnquiry {
  id: number;
  property_id: number;
  property_code: string;
  property_title: string;
  enquiry_type: string;
  customer_name: string;
  email: string;
  phone: string;
  proposed_amount: number;
  lease_duration: string;
  message: string;
  status: string;
  created_at: string;
}

export interface Consultation {
  id: number;
  consultation_code: string;
  full_name: string;
  email: string;
  phone: string;
  current_address: string;
  consultation_type: string;
  preferred_date: string;
  preferred_time: string;
  estimated_investment: string;
  project_description: string;
  status: string;
  assigned_partner: string;
  created_at: string;
}

export interface Project {
  id: number;
  code: string;
  title: string;
  category: string;
  location: string;
  client_name: string;
  budget: number;
  area_sqft: number;
  year: number;
  status: 'Concept' | 'In Progress' | 'Completed';
  completion_pct: number;
  summary: string;
  challenge: string;
  solution: string;
  images: string[];
  featured: boolean;
  created_at?: string;
}

export interface Lead {
  id: number;
  name: string;
  email: string;
  phone: string;
  source: string;
  interest_type: string;
  property_code: string;
  budget_range: string;
  message: string;
  status: 'New' | 'Contacted' | 'Site Visit' | 'Negotiation' | 'Closed Won' | 'Lost';
  assigned_to: string;
  created_at: string;
}

export interface Offer {
  id: number;
  code: string;
  property_id?: number;
  property_code: string;
  property_title: string;
  buyer_name: string;
  buyer_email: string;
  offer_amount: number;
  asking_price: number;
  status: 'Pending' | 'Countered' | 'Accepted' | 'Declined';
  expires_at: string;
  notes: string;
  created_at: string;
}

export interface Agreement {
  id: number;
  code: string;
  title: string;
  type: string;
  party_name: string;
  property_code: string;
  value: number;
  status: 'Draft' | 'Sent' | 'Signed' | 'Archived';
  signed_date: string;
  created_at: string;
}

export interface CalendarEvent {
  id: number;
  title: string;
  event_type: string;
  date_str: string;
  time_str: string;
  location: string;
  client_name: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  notes: string;
}

export interface Activity {
  id: number;
  type: string;
  title: string;
  detail: string;
  actor_name: string;
  entity_ref: string;
  created_at: string;
}

export interface Contact {
  id: number;
  name: string;
  organization: string;
  role_type: 'Client' | 'Organization' | 'Broker' | 'External Agent';
  email: string;
  phone: string;
  location: string;
  deals_count: number;
  portfolio_value: number;
  status: string;
}

export interface Campaign {
  id: number;
  name: string;
  channel: string;
  status: 'Active' | 'Scheduled' | 'Paused' | 'Completed';
  audience_size: number;
  leads_generated: number;
  conversion_rate: number;
  budget: number;
}

export interface DocumentItem {
  id: number;
  title: string;
  category: string;
  file_type: string;
  file_size: string;
  linked_ref: string;
  uploaded_by: string;
  created_at: string;
}

export interface MessageItem {
  id: number;
  recipient_name: string;
  recipient_email: string;
  property_code: string;
  subject: string;
  body: string;
  direction: 'outbound' | 'inbound';
  is_read: number;
  created_at: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  detail: string;
  type: string;
  is_read: number;
  created_at: string;
}

export interface SavedSearch {
  id: number;
  name: string;
  alert_enabled?: boolean;
  query: Record<string, string | number>;
}

export interface AnalyticsData {
  kpis: {
    totalProperties: number;
    publishedProperties?: number;
    pendingProperties?: number;
    availableProperties?: number;
    soldProperties: number;
    rentedProperties?: number;
    underOfferProperties: number;
    verifiedListings?: number;
    totalVillas?: number;
    totalApartments?: number;
    totalPenthouses?: number;
    totalImages?: number;
    missingImageGalleries?: number;
    duplicateImageReports?: number;
    importJobsCount?: number;
    totalBookings?: number;
    paidBookingsVolume?: number;
    pendingApprovals?: number;
    portfolioValue: number;
    ytdRevenue: number;
    activeProjects: number;
    totalLeads: number;
    wonLeads: number;
    activeOffers: number;
    bookingPercentage?: number;
    targetScaleCapacity?: string;
  };
  infrastructure?: {
    provider: string;
    cdnBaseUrl: string;
    databaseEngine: string;
    cacheEngine: string;
  };
  cacheStats?: {
    entries: number;
    hits: number;
    misses: number;
    hitRatePct: number;
  };
  byCategory: { name: string; count: number; value: number }[];
  leadsByStage: { stage: string; count: number }[];
  monthlyPerformance: { month: string; sales: number; interiors: number; leads: number }[];
  recentActivities: Activity[];
}
