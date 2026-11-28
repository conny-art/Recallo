package com.csit321.g3.defenders.recallo.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@Entity
@Table(name = "topics")
@Getter
@Setter
@NoArgsConstructor
public class Topic extends BaseEntity {

    @NotNull
    @Column(name = "subject_id", nullable = false)
    private Long subjectId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "subject_id", insertable = false, updatable = false)
    private Subject subject;

    @NotBlank
    @Column(name = "topic_name", nullable = false)
    private String topicName;

    @NotNull
    @Column(name = "topic_order", nullable = false)
    private Integer topicOrder;

    @Column(length = 2000)
    private String description;
}
