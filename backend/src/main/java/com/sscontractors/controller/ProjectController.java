package com.sscontractors.controller;

import com.sscontractors.dto.ProjectImageResponse;
import com.sscontractors.dto.ProjectRequest;
import com.sscontractors.dto.ProjectResponse;
import com.sscontractors.service.ProjectService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    public ResponseEntity<List<ProjectResponse>> getAllProjects(
            @RequestParam(required = false) String category) {
        return ResponseEntity.ok(projectService.getAllProjects(category));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProjectResponse> getProject(@PathVariable Long id) {
        return ResponseEntity.ok(projectService.getProject(id));
    }

    @PostMapping
    public ResponseEntity<ProjectResponse> createProject(@Valid @RequestBody ProjectRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.createProject(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProjectResponse> updateProject(
            @PathVariable Long id,
            @Valid @RequestBody ProjectRequest request) {
        return ResponseEntity.ok(projectService.updateProject(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProject(@PathVariable Long id) {
        projectService.deleteProject(id);
        return ResponseEntity.noContent().build();
    }

    // --- Image endpoints ---

    @PostMapping("/{id}/images")
    public ResponseEntity<ProjectImageResponse> addImage(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file) throws IOException {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.addImage(id, file));
    }

    @DeleteMapping("/{projectId}/images/{imageId}")
    public ResponseEntity<Void> deleteImage(
            @PathVariable Long projectId,
            @PathVariable Long imageId) throws IOException {
        projectService.deleteImage(projectId, imageId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/images/reorder")
    public ResponseEntity<Void> reorderImages(
            @PathVariable Long id,
            @RequestBody Map<String, List<Long>> body) {
        projectService.reorderImages(id, body.get("imageIds"));
        return ResponseEntity.ok().build();
    }
}
