package com.mymoneyhub.dto;

import java.util.List;

/** One page of the transaction feed, newest first. */
public record TransactionPageDto(
        List<TransactionDto> items,
        int page,
        int size,
        long total,
        boolean hasMore
) {
}
