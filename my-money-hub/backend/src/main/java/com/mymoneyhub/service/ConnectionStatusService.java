package com.mymoneyhub.service;

import com.mymoneyhub.config.EnableBankingProperties;
import com.mymoneyhub.config.WoobProperties;
import com.mymoneyhub.connector.EnableBankingException;
import com.mymoneyhub.connector.EnableBankingJwtSigner;
import com.mymoneyhub.dto.ConnectionStatusDto;
import com.mymoneyhub.dto.ConnectionStatusDto.ConnectorStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;
import java.util.Optional;

/**
 * Tells the dashboard which connectors are ready before the user clicks « Connecter » or « Synchroniser ».
 * Only local checks: Enable Banking id + private key, woob executable. Whether the woob backend has valid
 * credentials, or the bank accepts the consent, is only known at the first sync.
 */
@Service
@RequiredArgsConstructor
public class ConnectionStatusService {

    private final EnableBankingJwtSigner jwtSigner;
    private final EnableBankingProperties enableBankingProperties;
    private final WoobProperties woobProperties;

    public ConnectionStatusDto status() {
        return new ConnectionStatusDto(enableBankingStatus(), woobStatus());
    }

    ConnectorStatus enableBankingStatus() {
        if (!jwtSigner.isConfigured()) {
            return new ConnectorStatus(false, "Non configuré : renseigner ENABLE_BANKING_APPLICATION_ID et "
                    + "ENABLE_BANKING_PRIVATE_KEY_PATH dans .env");
        }
        try {
            jwtSigner.verifyKey();
        } catch (EnableBankingException e) {
            String cause = e.getCause() != null ? " (" + e.getCause().getClass().getSimpleName() + ")" : "";
            return new ConnectorStatus(false, "Clé privée inutilisable : " + e.getMessage() + cause);
        }
        return new ConnectorStatus(true, "Prêt. URL de retour à déclarer sur l'application Enable Banking : "
                + enableBankingProperties.redirectUrl());
    }

    ConnectorStatus woobStatus() {
        String binary = woobProperties.binaryPath();
        return resolveExecutable(binary, System.getenv("PATH"))
                .map(path -> new ConnectorStatus(true, "woob trouvé (" + path
                        + "). Le backend de chaque banque se configure avec « woob config add <module> »."))
                .orElseGet(() -> new ConnectorStatus(false, "woob introuvable (" + binary
                        + ") : pip install woob, ou renseigner WOOB_BINARY_PATH"));
    }

    /** Finds {@code binary} as given when it is a path, otherwise in the {@code pathEnv} directories. */
    static Optional<Path> resolveExecutable(String binary, String pathEnv) {
        try {
            if (binary.contains("/") || binary.contains(File.separator)) {
                Path path = Path.of(binary);
                return Files.isRegularFile(path) && Files.isExecutable(path) ? Optional.of(path) : Optional.empty();
            }
            if (pathEnv == null) {
                return Optional.empty();
            }
            for (String dir : pathEnv.split(File.pathSeparator)) {
                if (dir.isBlank()) {
                    continue;
                }
                Path candidate = Path.of(dir, binary);
                if (Files.isRegularFile(candidate) && Files.isExecutable(candidate)) {
                    return Optional.of(candidate);
                }
            }
        } catch (InvalidPathException e) {
            return Optional.empty();
        }
        return Optional.empty();
    }
}
