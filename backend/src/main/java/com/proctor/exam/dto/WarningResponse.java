package com.proctor.exam.dto;

import java.time.Instant;

public record WarningResponse(
        Long id,
        Long attemptId,
        Short level,
        String message,
        Instant createdAt
) {}
