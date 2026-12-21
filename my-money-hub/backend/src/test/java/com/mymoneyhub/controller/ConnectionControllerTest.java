package com.mymoneyhub.controller;

import com.mymoneyhub.connector.EnableBankingConnector;
import com.mymoneyhub.connector.EnableBankingConnector.Aspsp;
import com.mymoneyhub.connector.EnableBankingException;
import com.mymoneyhub.dto.ConnectionStatusDto;
import com.mymoneyhub.dto.ConnectionStatusDto.ConnectorStatus;
import com.mymoneyhub.service.ConnectionStatusService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ConnectionController.class)
class ConnectionControllerTest {

    @Autowired MockMvc mvc;

    @MockitoBean ConnectionStatusService connectionStatusService;
    @MockitoBean EnableBankingConnector enableBankingConnector;

    @Test
    void returnsConnectorStatus() throws Exception {
        when(connectionStatusService.status()).thenReturn(new ConnectionStatusDto(
                new ConnectorStatus(false, "Non configuré"), new ConnectorStatus(true, "woob trouvé")));

        mvc.perform(get("/api/connections/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enableBanking.ready").value(false))
                .andExpect(jsonPath("$.enableBanking.message").value("Non configuré"))
                .andExpect(jsonPath("$.woob.ready").value(true));
    }

    @Test
    void listsAspspsSortedByNameWithFranceByDefault() throws Exception {
        when(enableBankingConnector.listAspsps("FR")).thenReturn(List.of(
                new Aspsp("revolut", "FR", null), new Aspsp("Boursorama", "FR", 90), new Aspsp("N26", "FR", 180)));

        mvc.perform(get("/api/enable-banking/aspsps"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Boursorama"))
                .andExpect(jsonPath("$[0].maxConsentDays").value(90))
                .andExpect(jsonPath("$[1].name").value("N26"))
                .andExpect(jsonPath("$[2].name").value("revolut"));
    }

    @Test
    void rejectsInvalidCountry() throws Exception {
        mvc.perform(get("/api/enable-banking/aspsps").param("country", "france"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(enableBankingConnector);
    }

    @Test
    void mapsEnableBankingErrorsToBadGateway() throws Exception {
        when(enableBankingConnector.listAspsps("DE")).thenThrow(new EnableBankingException("Enable Banking API error 401"));

        mvc.perform(get("/api/enable-banking/aspsps").param("country", "DE"))
                .andExpect(status().isBadGateway())
                .andExpect(content().string("Enable Banking API error 401"));
    }
}
