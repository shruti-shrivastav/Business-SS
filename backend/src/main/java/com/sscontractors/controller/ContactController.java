package com.sscontractors.controller;

import com.sscontractors.dto.ContactRequest;
import com.sscontractors.dto.ContactResponse;
import com.sscontractors.service.ContactService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ContactController {

    private final ContactService contactService;

    public ContactController(ContactService contactService) {
        this.contactService = contactService;
    }

    @PostMapping("/contact")
    public ResponseEntity<Map<String, String>> submitEnquiry(@Valid @RequestBody ContactRequest request) {
        contactService.submitEnquiry(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", "Enquiry submitted successfully"));
    }

    @GetMapping("/enquiries")
    public ResponseEntity<List<ContactResponse>> getAllEnquiries() {
        return ResponseEntity.ok(contactService.getAllEnquiries());
    }

    @PatchMapping("/enquiries/{id}/status")
    public ResponseEntity<ContactResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(contactService.updateStatus(id, body.get("status")));
    }
}
