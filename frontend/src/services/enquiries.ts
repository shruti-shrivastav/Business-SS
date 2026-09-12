import { apiClient } from "./apiClient";
import type { Enquiry, EnquiryRequest, EnquiryStatus } from "../types/enquiry";

export function submitContact(data: EnquiryRequest) {
  return apiClient.post<Enquiry>("/contact", data);
}

export function getEnquiries(config?: object) {
  return apiClient.get<Enquiry[]>("/enquiries", config);
}

export function updateEnquiryStatus(id: number, status: EnquiryStatus) {
  return apiClient.patch<Enquiry>(`/enquiries/${id}/status`, { status });
}
