/** Enquiry status enum served by the backend (`EnquiryStatus.java`). */
export const ENQUIRY_STATUSES = ["NEW", "CONTACTED", "CLOSED"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

/** Enquiry as served by GET /enquiries. */
export interface Enquiry {
  id: number;
  name: string;
  company: string | null;
  email: string;
  phone: string | null;
  projectType: string | null;
  location: string | null;
  area: string | null;
  message: string | null;
  status: EnquiryStatus;
  createdAt: string;
}

/** Enquiry form payload for POST /contact — exact keys the backend DTO expects. */
export interface EnquiryRequest {
  name: string;
  company: string;
  email: string;
  phone: string;
  projectType: string;
  location: string;
  area: string;
  message: string;
}

/** Project-type options offered on the contact form. */
export const CONTACT_PROJECT_TYPES = [
  "Industrial",
  "Residential",
  "Commercial",
  "Renovation",
  "Interior Work",
  "Other",
] as const;
