package com.wowcompanion.armory;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Lit l'armurerie officielle WoW Forever (worldofwarcraft.blizzard.com/…/forever/…/armory).
 * Les pages embarquent leurs données en JSON dans un script ({@code model = …} pour la recherche,
 * {@code var characterProfileInitialState = …} pour une fiche) : pas besoin de clé API.
 */
@Component
public class ArmoryClient {

    static final String BASE = "https://worldofwarcraft.blizzard.com";
    private static final Pattern SEARCH_MODEL = Pattern.compile("model = (\\{.*?\\});</script>", Pattern.DOTALL);
    private static final Pattern PROFILE_STATE =
            Pattern.compile("var characterProfileInitialState = (\\{.*?\\});\\s*</script>", Pattern.DOTALL);

    private final RestClient http;
    private final ObjectMapper json;

    public ArmoryClient(ObjectMapper json) {
        this.json = json;
        // HttpURLConnection : respecte les propriétés système de proxy (https.proxyHost…).
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10_000);
        factory.setReadTimeout(20_000);
        this.http = RestClient.builder()
                .requestFactory(factory)
                .defaultHeader("User-Agent", "Mozilla/5.0 (compatible; wow-companion)")
                .defaultHeader("Accept-Language", "fr-FR,fr;q=0.9")
                .build();
    }

    /** Résultats de la recherche (nœud {@code model}). */
    public JsonNode search(String region, String query) {
        String url = "%s/fr-fr/forever/%s/armory?q=%s".formatted(BASE, region, URLEncoder.encode(query, StandardCharsets.UTF_8));
        return parseSearch(fetch(url));
    }

    /** Fiche complète (nœud {@code characterProfileInitialState}), ou null si le personnage n'existe pas. */
    public JsonNode character(String region, String slug) {
        String url = "%s/fr-fr/forever/%s/armory/character/%s".formatted(BASE, region, slug);
        return parseCharacter(fetch(url));
    }

    /** Extrait le JSON de la page de recherche. */
    JsonNode parseSearch(String html) {
        return extract(html, SEARCH_MODEL);
    }

    /** Extrait le JSON d'une fiche ; null si la page est absente. */
    JsonNode parseCharacter(String html) {
        return html == null ? null : extract(html, PROFILE_STATE);
    }

    private String fetch(String url) {
        return http.get().uri(URI.create(url))
                .exchange((req, res) -> {
                    HttpStatusCode status = res.getStatusCode();
                    if (status.value() == 404 || status.value() == 500) return null; // personnage inconnu : 500 côté Blizzard
                    if (status.isError()) throw new ArmoryException("Armurerie indisponible (" + status.value() + ")");
                    return new String(res.getBody().readAllBytes(), StandardCharsets.UTF_8);
                });
    }

    private JsonNode extract(String html, Pattern pattern) {
        if (html == null) return null;
        Matcher m = pattern.matcher(html);
        if (!m.find()) throw new ArmoryException("Format de page de l'armurerie inattendu");
        try {
            return json.readTree(m.group(1));
        } catch (Exception e) {
            throw new ArmoryException("JSON de l'armurerie illisible", e);
        }
    }

    public static class ArmoryException extends RuntimeException {
        public ArmoryException(String message) { super(message); }
        public ArmoryException(String message, Throwable cause) { super(message, cause); }
    }
}
