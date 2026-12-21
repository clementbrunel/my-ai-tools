package com.mymoneyhub.dto;

import com.mymoneyhub.entity.DataSource;
import com.mymoneyhub.entity.Transaction;

import java.math.BigDecimal;
import java.time.LocalDate;

public record TransactionDto(
        Long id,
        Long accountId,
        String accountLabel,
        String institutionName,
        LocalDate bookingDate,
        BigDecimal amount,
        String currency,
        String description,
        String category,
        DataSource source
) {
    public static TransactionDto from(Transaction t) {
        var account = t.getAccount();
        return new TransactionDto(t.getId(), account.getId(), account.getLabel(), account.getInstitution().getName(),
                t.getBookingDate(), t.getAmount(), t.getCurrency(), t.getDescription(), t.getCategory(), t.getSource());
    }
}
