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
import javax.persistence.Table;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;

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
