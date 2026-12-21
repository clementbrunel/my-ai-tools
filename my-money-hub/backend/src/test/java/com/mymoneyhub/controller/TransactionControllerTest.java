package com.mymoneyhub.controller;

import com.mymoneyhub.dto.TransactionDto;
import com.mymoneyhub.dto.TransactionPageDto;
import com.mymoneyhub.entity.DataSource;
import com.mymoneyhub.service.TransactionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(TransactionController.class)
class TransactionControllerTest {

    @Autowired MockMvc mvc;

    @MockitoBean TransactionService transactionService;

    @Test
    void defaultsToTheFirstPageOfEveryAccount() throws Exception {
        var tx = new TransactionDto(7L, 1L, "Compte courant", "Boursorama", LocalDate.of(2026, 12, 1),
                new BigDecimal("-64.32"), "EUR", "Carrefour", "Courses", DataSource.SYNC);
        when(transactionService.search(isNull(), isNull(), eq(0), eq(50)))
                .thenReturn(new TransactionPageDto(List.of(tx), 0, 50, 1, false));

        mvc.perform(get("/api/transactions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].description").value("Carrefour"))
                .andExpect(jsonPath("$.items[0].bookingDate").value("2026-12-01"))
                .andExpect(jsonPath("$.items[0].amount").value(-64.32))
                .andExpect(jsonPath("$.items[0].institutionName").value("Boursorama"))
                .andExpect(jsonPath("$.items[0].source").value("SYNC"))
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.hasMore").value(false));
    }

    @Test
    void passesTheFilters() throws Exception {
        when(transactionService.search(eq(3L), eq("loyer"), eq(2), eq(20)))
                .thenReturn(new TransactionPageDto(List.of(), 2, 20, 0, false));

        mvc.perform(get("/api/transactions").param("accountId", "3").param("q", "loyer")
                        .param("page", "2").param("size", "20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(2));

        verify(transactionService).search(3L, "loyer", 2, 20);
    }

    @Test
    void rejectsANonNumericAccountId() throws Exception {
        mvc.perform(get("/api/transactions").param("accountId", "abc"))
                .andExpect(status().isBadRequest());
    }
}
