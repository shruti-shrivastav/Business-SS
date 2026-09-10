package com.sscontractors.repository;

import com.sscontractors.model.Project;
import com.sscontractors.model.ProjectCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {

    List<Project> findByCategoryOrderByCreatedAtDesc(ProjectCategory category);

    List<Project> findAllByOrderByCreatedAtDesc();
}
