package com.sscontractors.dto;

import com.sscontractors.model.ProjectCategory;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectResponse {

    private Long id;
    private String title;
    private String clientName;
    private ProjectCategory category;
    private String siteAddress;
    private String description;
    private String area;
    private String areaUnit;
    private String costing;
    private List<ProjectImageResponse> images;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
