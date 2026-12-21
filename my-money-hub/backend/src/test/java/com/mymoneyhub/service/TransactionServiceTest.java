package com.mymoneyhub.service;

import com.mymoneyhub.entity.Account;
import com.mymoneyhub.entity.Institution;
import com.mymoneyhub.entity.Transaction;
import com.mymoneyhub.repository.TransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TransactionServiceTest {

    @Mock TransactionRepository transactionRepository;

    TransactionService service;

    @BeforeEach
    void setUp() {
        service = new TransactionService(transactionRepository);
    }

    @Test
    void search_mapsRowsWithAccountAndInstitution() {
        Institution institution = Institution.builder().id(1L).name("Boursorama").build();
        Account account = Account.builder().id(10L).institution(institution).label("Compte courant")
                .type(Account.AccountType.CHECKING).build();
        Transaction tx = Transaction.builder().id(5L).account(account).bookingDate(LocalDate.of(2026, 12, 1))
                .amount(new BigDecimal("-64.32")).description("Carrefour").category("Courses").build();
        when(transactionRepository.search(eq(10L), isNull(), any()))
                .thenReturn(new PageImpl<>(List.of(tx), PageRequest.of(0, 50), 51));

        var page = service.search(10L, "  ", 0, 50);

        assertThat(page.items()).singleElement().satisfies(dto -> {
            assertThat(dto.accountLabel()).isEqualTo("Compte courant");
            assertThat(dto.institutionName()).isEqualTo("Boursorama");
            assertThat(dto.amount()).isEqualByComparingTo("-64.32");
        });
        assertThat(page.total()).isEqualTo(51);
        assertThat(page.hasMore()).isTrue();
    }

    @Test
    void search_lowercasesAndEscapesTheQuery() {
        when(transactionRepository.search(any(), any(), any())).thenReturn(new PageImpl<>(List.of()));

        service.search(null, " 100%_Bio ", 0, 50);

        verify(transactionRepository).search(isNull(), eq("%100\\%\\_bio%"), eq(PageRequest.of(0, 50)));
    }

    @Test
    void search_clampsPageAndSize() {
        when(transactionRepository.search(any(), any(), any())).thenReturn(new PageImpl<>(List.of()));

        var page = service.search(null, null, -3, 10_000);

        verify(transactionRepository).search(isNull(), isNull(), eq(PageRequest.of(0, TransactionService.MAX_PAGE_SIZE)));
        assertThat(page.size()).isEqualTo(TransactionService.MAX_PAGE_SIZE);
    }
}
