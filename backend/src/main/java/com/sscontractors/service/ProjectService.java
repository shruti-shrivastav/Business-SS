package com.sscontractors.service;

import com.sscontractors.dto.*;
import com.sscontractors.exception.ResourceNotFoundException;
import com.sscontractors.model.Project;
import com.sscontractors.model.ProjectCategory;
import com.sscontractors.model.ProjectImage;
import com.sscontractors.repository.ProjectImageRepository;
import com.sscontractors.repository.ProjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectImageRepository imageRepository;
    private final CloudinaryService cloudinaryService;

    public ProjectService(ProjectRepository projectRepository,
                          ProjectImageRepository imageRepository,
                          CloudinaryService cloudinaryService) {
        this.projectRepository = projectRepository;
        this.imageRepository = imageRepository;
        this.cloudinaryService = cloudinaryService;
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getAllProjects(String category) {
        List<Project> projects;
        if (category != null && !category.isBlank()) {
            ProjectCategory cat = ProjectCategory.valueOf(category.toUpperCase());
            projects = projectRepository.findByCategoryOrderByCreatedAtDesc(cat);
        } else {
            projects = projectRepository.findAllByOrderByCreatedAtDesc();
        }
        return projects.stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProjectResponse getProject(Long id) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project", id));
        return toResponse(project);
    }

    public ProjectResponse createProject(ProjectRequest request) {
        Project project = Project.builder()
                .title(request.getTitle())
                .clientName(request.getClientName())
                .category(request.getCategory())
                .siteAddress(request.getSiteAddress())
                .description(request.getDescription())
                .area(request.getArea())
                .areaUnit(request.getAreaUnit())
                .costing(request.getCosting())
                .build();

        project = projectRepository.save(project);
        return toResponse(project);
    }

    public ProjectResponse updateProject(Long id, ProjectRequest request) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project", id));

        project.setTitle(request.getTitle());
        project.setClientName(request.getClientName());
        project.setCategory(request.getCategory());
        project.setSiteAddress(request.getSiteAddress());
        project.setDescription(request.getDescription());
        project.setArea(request.getArea());
        project.setAreaUnit(request.getAreaUnit());
        project.setCosting(request.getCosting());

        project = projectRepository.save(project);
        return toResponse(project);
    }

    public void deleteProject(Long id) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project", id));

        // Delete all images from Cloudinary
        for (ProjectImage image : project.getImages()) {
            if (image.getCloudinaryPublicId() != null) {
                try {
                    cloudinaryService.delete(image.getCloudinaryPublicId());
                } catch (IOException e) {
                    // Log but don't fail the delete
                }
            }
        }

        projectRepository.delete(project);
    }

    public ProjectImageResponse addImage(Long projectId, MultipartFile file) throws IOException {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project", projectId));

        Map<String, Object> uploadResult = cloudinaryService.upload(file);
        String imageUrl = (String) uploadResult.get("secure_url");
        String publicId = (String) uploadResult.get("public_id");

        int nextOrder = imageRepository.countByProjectId(projectId);

        ProjectImage image = ProjectImage.builder()
                .project(project)
                .imageUrl(imageUrl)
                .cloudinaryPublicId(publicId)
                .displayOrder(nextOrder)
                .build();

        image = imageRepository.save(image);

        return ProjectImageResponse.builder()
                .id(image.getId())
                .imageUrl(image.getImageUrl())
                .displayOrder(image.getDisplayOrder())
                .build();
    }

    public void deleteImage(Long projectId, Long imageId) throws IOException {
        ProjectImage image = imageRepository.findById(imageId)
                .orElseThrow(() -> new ResourceNotFoundException("Image", imageId));

        if (!image.getProject().getId().equals(projectId)) {
            throw new IllegalArgumentException("Image does not belong to the specified project");
        }

        if (image.getCloudinaryPublicId() != null) {
            cloudinaryService.delete(image.getCloudinaryPublicId());
        }

        imageRepository.delete(image);
    }

    public void reorderImages(Long projectId, List<Long> imageIds) {
        List<ProjectImage> images = imageRepository.findByProjectIdOrderByDisplayOrderAsc(projectId);

        for (int i = 0; i < imageIds.size(); i++) {
            Long imageId = imageIds.get(i);
            for (ProjectImage image : images) {
                if (image.getId().equals(imageId)) {
                    image.setDisplayOrder(i);
                    imageRepository.save(image);
                    break;
                }
            }
        }
    }

    private ProjectResponse toResponse(Project project) {
        List<ProjectImageResponse> imageResponses = project.getImages().stream()
                .map(img -> ProjectImageResponse.builder()
                        .id(img.getId())
                        .imageUrl(img.getImageUrl())
                        .displayOrder(img.getDisplayOrder())
                        .build())
                .collect(Collectors.toList());

        return ProjectResponse.builder()
                .id(project.getId())
                .title(project.getTitle())
                .clientName(project.getClientName())
                .category(project.getCategory())
                .siteAddress(project.getSiteAddress())
                .description(project.getDescription())
                .area(project.getArea())
                .areaUnit(project.getAreaUnit())
                .costing(project.getCosting())
                .images(imageResponses)
                .createdAt(project.getCreatedAt())
                .updatedAt(project.getUpdatedAt())
                .build();
    }
}
