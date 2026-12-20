package com.mymoneyhub.service;

import com.mymoneyhub.config.EnableBankingProperties;
import com.mymoneyhub.config.WoobProperties;
import com.mymoneyhub.connector.EnableBankingJwtSigner;
import com.mymoneyhub.dto.ConnectionStatusDto.ConnectorStatus;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermissions;
import java.security.KeyPairGenerator;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;

class ConnectionStatusServiceTest {

    @TempDir
    Path tempDir;

    private static ConnectionStatusService service(String appId, String keyPath, String woobBinary) {
        EnableBankingProperties props = new EnableBankingProperties("https://api.enablebanking.com", appId, keyPath,
                "http://localhost:3001/api/enable-banking/callback", "http://localhost:3001/", 90);
        return new ConnectionStatusService(new EnableBankingJwtSigner(props), props,
                new WoobProperties(woobBinary, null));
    }

    @Test
    void enableBankingNotConfigured() {
        ConnectorStatus status = service("", "", "woob").enableBankingStatus();
        assertThat(status.ready()).isFalse();
        assertThat(status.message()).contains("ENABLE_BANKING_APPLICATION_ID");
    }

    @Test
    void enableBankingRejectsPkcs1Key() throws Exception {
        Path key = tempDir.resolve("key.pem");
        Files.writeString(key, "-----BEGIN RSA PRIVATE KEY-----\nAAAA\n-----END RSA PRIVATE KEY-----\n");
        ConnectorStatus status = service("app-1", key.toString(), "woob").enableBankingStatus();
        assertThat(status.ready()).isFalse();
        assertThat(status.message()).contains("PKCS#8");
    }

    @Test
    void enableBankingMissingKeyFile() {
        ConnectorStatus status = service("app-1", tempDir.resolve("absent.pem").toString(), "woob").enableBankingStatus();
        assertThat(status.ready()).isFalse();
        assertThat(status.message()).contains("Clé privée inutilisable");
    }

    @Test
    void enableBankingReadyWithPkcs8Key() throws Exception {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        Path key = tempDir.resolve("key.pem");
        Files.writeString(key, "-----BEGIN PRIVATE KEY-----\n"
                + Base64.getMimeEncoder().encodeToString(generator.generateKeyPair().getPrivate().getEncoded())
                + "\n-----END PRIVATE KEY-----\n");
        ConnectorStatus status = service("app-1", key.toString(), "woob").enableBankingStatus();
        assertThat(status.ready()).isTrue();
        assertThat(status.message()).contains("http://localhost:3001/api/enable-banking/callback");
    }

    @Test
    void resolvesWoobOnPathOrAsExplicitPath() throws Exception {
        Path bin = Files.createDirectory(tempDir.resolve("bin"));
        Path woob = Files.createFile(bin.resolve("woob"), PosixFilePermissions.asFileAttribute(
                PosixFilePermissions.fromString("rwxr-xr-x")));

        assertThat(ConnectionStatusService.resolveExecutable("woob", "/nowhere:" + bin)).contains(woob);
        assertThat(ConnectionStatusService.resolveExecutable(woob.toString(), null)).contains(woob);
        assertThat(ConnectionStatusService.resolveExecutable("woob", "/nowhere")).isEmpty();
        assertThat(ConnectionStatusService.resolveExecutable("woob", null)).isEmpty();
    }

    @Test
    void woobMissing() {
        ConnectorStatus status = service("", "", "/nowhere/woob").woobStatus();
        assertThat(status.ready()).isFalse();
        assertThat(status.message()).contains("pip install woob");
    }
}
