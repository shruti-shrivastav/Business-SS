package com.sscontractors.dto;

import com.sscontractors.model.ProjectCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectRequest {

    @NotBlank(message = "Project title is required")
    private String title;

    private String clientName;

    @NotNull(message = "Category is required")
    private ProjectCategory category;

    private String siteAddress;

    private String description;

    private String area;

    private String areaUnit;

    private String costing;
}
