package com.mymoneyhub.controller;

import com.mymoneyhub.dto.AccountDto;
import com.mymoneyhub.dto.UpdateBalanceRequest;
import com.mymoneyhub.entity.Account;
import com.mymoneyhub.entity.Institution;
import com.mymoneyhub.service.AccountMergeService;
import com.mymoneyhub.service.AccountService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Web-layer slice test: HTTP mapping, JSON shape and bean validation, with the services mocked. */
@WebMvcTest(AccountController.class)
class AccountControllerTest {

    @Autowired MockMvc mvc;

    @MockitoBean AccountService accountService;
    @MockitoBean AccountMergeService accountMergeService;

    private static AccountDto manualAccount(BigDecimal balance) {
        return new AccountDto(1L, "SwissLife", "Assurance-vie", null, "EUR",
                Account.AccountType.LIFE_INSURANCE, Institution.ConnectorType.MANUAL, balance, null, false);
    }

    @Test
    void listsAccounts() throws Exception {
        when(accountService.listAll()).thenReturn(List.of(manualAccount(new BigDecimal("1234.50"))));

        mvc.perform(get("/api/accounts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].label").value("Assurance-vie"))
                .andExpect(jsonPath("$[0].currentBalance").value(1234.50))
                .andExpect(jsonPath("$[0].connectorType").value("MANUAL"));
    }

    @Test
    void updatesManualBalance() throws Exception {
        when(accountService.updateManualBalance(eq(1L), any())).thenReturn(manualAccount(new BigDecimal("2000.10")));

        mvc.perform(put("/api/accounts/1/balance")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"balance\": 2000.10}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentBalance").value(2000.10));

        verify(accountService).updateManualBalance(1L, new UpdateBalanceRequest(new BigDecimal("2000.10"), null));
    }

    @Test
    void rejectsBalanceWithoutAmount() throws Exception {
        mvc.perform(put("/api/accounts/1/balance")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(accountService);
    }

    @Test
    void rejectsBalanceDatedInTheFuture() throws Exception {
        mvc.perform(put("/api/accounts/1/balance")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"balance\": 10, \"date\": \"2999-01-01\"}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(accountService);
    }
}
