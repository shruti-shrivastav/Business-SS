package com.sscontractors.service;

import com.sscontractors.dto.ContactRequest;
import com.sscontractors.dto.ContactResponse;
import com.sscontractors.exception.ResourceNotFoundException;
import com.sscontractors.model.ContactEnquiry;
import com.sscontractors.model.EnquiryStatus;
import com.sscontractors.repository.ContactEnquiryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class ContactService {

    private final ContactEnquiryRepository enquiryRepository;
    private final EmailService emailService;

    public ContactService(ContactEnquiryRepository enquiryRepository, EmailService emailService) {
        this.enquiryRepository = enquiryRepository;
        this.emailService = emailService;
    }

    public ContactResponse submitEnquiry(ContactRequest request) {
        ContactEnquiry enquiry = ContactEnquiry.builder()
                .name(request.getName())
                .company(request.getCompany())
                .email(request.getEmail())
                .phone(request.getPhone())
                .projectType(request.getProjectType())
                .location(request.getLocation())
                .area(request.getArea())
                .message(request.getMessage())
                .status(EnquiryStatus.NEW)
                .build();

        enquiry = enquiryRepository.save(enquiry);

        // Send email notification asynchronously
        emailService.sendEnquiryNotification(enquiry);

        return toResponse(enquiry);
    }

    @Transactional(readOnly = true)
    public List<ContactResponse> getAllEnquiries() {
        return enquiryRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public ContactResponse updateStatus(Long id, String status) {
        ContactEnquiry enquiry = enquiryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry", id));

        enquiry.setStatus(EnquiryStatus.valueOf(status.toUpperCase()));
        enquiry = enquiryRepository.save(enquiry);
        return toResponse(enquiry);
    }

    private ContactResponse toResponse(ContactEnquiry enquiry) {
        return ContactResponse.builder()
                .id(enquiry.getId())
                .name(enquiry.getName())
                .company(enquiry.getCompany())
                .email(enquiry.getEmail())
                .phone(enquiry.getPhone())
                .projectType(enquiry.getProjectType())
                .location(enquiry.getLocation())
                .area(enquiry.getArea())
                .message(enquiry.getMessage())
                .status(enquiry.getStatus())
                .createdAt(enquiry.getCreatedAt())
                .build();
    }
}
