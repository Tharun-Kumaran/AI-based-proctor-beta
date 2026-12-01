package com.proctor.exam.dto;

public record DashboardStatsResponse(
        long activeExams,
        long totalAttempts,
        long flaggedSessionsCount,
        double avgScore
) {}
