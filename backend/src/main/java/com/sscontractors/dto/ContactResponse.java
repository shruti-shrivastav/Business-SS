package com.sscontractors.dto;

import com.sscontractors.model.EnquiryStatus;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContactResponse {

    private Long id;
    private String name;
    private String company;
    private String email;
    private String phone;
    private String projectType;
    private String location;
    private String area;
    private String message;
    private EnquiryStatus status;
    private LocalDateTime createdAt;
}
