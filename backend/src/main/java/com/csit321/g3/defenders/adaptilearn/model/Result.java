package com.csit321.g3.defenders.adaptilearn.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.FetchType;
import javax.persistence.JoinColumn;
import javax.persistence.ManyToOne;
import javax.persistence.PrePersist;
import javax.persistence.Table;
import javax.validation.constraints.NotNull;
import java.time.LocalDateTime;

@Entity
@Table(name = "results")
@Getter
@Setter
@NoArgsConstructor
public class Result extends BaseEntity {

    @NotNull
    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", insertable = false, updatable = false)
    private Student student;

    @NotNull
    @Column(name = "assessment_id", nullable = false)
    private Long assessmentId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assessment_id", insertable = false, updatable = false)
    private Assessment assessment;

    @NotNull
    @Column(nullable = false)
    private Double score;

    @NotNull
    @Column(name = "total_items", nullable = false)
    private Integer totalItems;

    @Column(name = "taken_at", nullable = false, updatable = false)
    private LocalDateTime takenAt;

    @PrePersist
    void setTakenAt() {
        if (takenAt == null) {
            takenAt = LocalDateTime.now();
        }
    }
}
