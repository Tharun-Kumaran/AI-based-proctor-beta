package com.proctor.exam.dto;

import java.util.List;

public record ExamLiveAnalyticsResponse(
        Long examId,
        String examName,
        int totalAssigned,
        int totalAttended,
        int totalCompleted,
        int totalInProgress,
        int totalNotStarted,
        double attendanceRate,
        String mostlyUsedLanguage,
        int totalCodeSubmissions,
        List<LanguageStat> languageBreakdown,
        List<TopCompletedStudent> topCompletedStudents
) {
    public record LanguageStat(
            String language,
            long count,
            double percentage
    ) {}

    public record TopCompletedStudent(
            String registerNumber,
            String name,
            String department,
            String professorName,
            int completedQuestions,
            int totalQuestions,
            Double score,
            String attemptStatus,
            String primaryLanguage
    ) {}
}
