package com.wowcompanion.blizzard;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Identifiants de l'application Battle.net (https://develop.battle.net/access/clients).
 * Le secret reste côté serveur : jamais exposé au front.
 */
@ConfigurationProperties(prefix = "blizzard")
public record BlizzardProperties(String region, String clientId, String clientSecret) {

    public boolean configured() {
        return clientId != null && !clientId.isBlank() && clientSecret != null && !clientSecret.isBlank();
    }
}
