package com.sscontractors.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectImageResponse {

    private Long id;
    private String imageUrl;
    private Integer displayOrder;
}
