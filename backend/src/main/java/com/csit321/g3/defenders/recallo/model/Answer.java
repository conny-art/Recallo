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
@Table(name = "answers")
@Getter
@Setter
@NoArgsConstructor
public class Answer extends BaseEntity {

    @NotNull
    @Column(name = "result_id", nullable = false)
    private Long resultId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "result_id", insertable = false, updatable = false)
    private Result result;

    @NotNull
    @Column(name = "question_id", nullable = false)
    private Long questionId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", insertable = false, updatable = false)
    private Question question;

    @NotBlank
    @Column(name = "selected_answer", nullable = false)
    private String selectedAnswer;

    @NotNull
    @Column(name = "is_correct", nullable = false)
    private Boolean isCorrect;
}
