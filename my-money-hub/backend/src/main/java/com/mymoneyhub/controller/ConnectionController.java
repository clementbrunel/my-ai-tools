package com.mymoneyhub.controller;

import com.mymoneyhub.connector.EnableBankingConnector;
import com.mymoneyhub.connector.EnableBankingException;
import com.mymoneyhub.dto.ConnectionStatusDto;
import com.mymoneyhub.service.ConnectionStatusService;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;

@RestController
@RequiredArgsConstructor
@Validated
public class ConnectionController {

    private final ConnectionStatusService connectionStatusService;
    private final EnableBankingConnector enableBankingConnector;

    /** Local readiness of Enable Banking and woob, shown in the dashboard's « Connexions » panel. */
    @GetMapping("/api/connections/status")
    public ConnectionStatusDto status() {
        return connectionStatusService.status();
    }

    /** Banks available on Enable Banking for a country, sorted by name — also a live test of the credentials. */
    @GetMapping("/api/enable-banking/aspsps")
    public List<EnableBankingConnector.Aspsp> aspsps(
            @RequestParam(defaultValue = "FR") @Pattern(regexp = "[A-Z]{2}") String country) {
        return enableBankingConnector.listAspsps(country).stream()
                .sorted(Comparator.comparing(EnableBankingConnector.Aspsp::name, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    @ExceptionHandler(EnableBankingException.class)
    ResponseEntity<String> handle(EnableBankingException e) {
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(e.getMessage());
    }
}
