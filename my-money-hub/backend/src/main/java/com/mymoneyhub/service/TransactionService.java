package com.mymoneyhub.service;

import com.mymoneyhub.dto.TransactionDto;
import com.mymoneyhub.dto.TransactionPageDto;
import com.mymoneyhub.entity.Transaction;
import com.mymoneyhub.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class TransactionService {

    static final int MAX_PAGE_SIZE = 200;

    private final TransactionRepository transactionRepository;

    /**
     * Transaction feed, newest first. {@code accountId} null = every non-archived account; {@code query} matches the
     * description or the category, case-insensitive.
     */
    @Transactional(readOnly = true)
    public TransactionPageDto search(Long accountId, String query, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        String pattern = query == null || query.isBlank()
                ? null
                : "%" + escapeLike(query.trim().toLowerCase(Locale.ROOT)) + "%";
        Page<Transaction> result = transactionRepository.search(accountId, pattern, PageRequest.of(safePage, safeSize));
        return new TransactionPageDto(
                result.getContent().stream().map(TransactionDto::from).toList(),
                safePage, safeSize, result.getTotalElements(), result.hasNext());
    }

    static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
