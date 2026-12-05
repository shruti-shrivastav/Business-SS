/**
 * Enquiry types — form-only, no backend dependency.
 */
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
  "Other / Not sure yet",
] as const;

export type ContactProjectType = (typeof CONTACT_PROJECT_TYPES)[number];
