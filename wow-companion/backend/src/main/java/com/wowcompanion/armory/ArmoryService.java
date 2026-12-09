package com.wowcompanion.armory;

import com.fasterxml.jackson.databind.JsonNode;
import com.wowcompanion.armory.ArmoryModels.*;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;
import org.springframework.stereotype.Service;

/** Transforme les données brutes de l'armurerie en modèles simples, avec un petit cache mémoire. */
@Service
public class ArmoryService {

    public static final Set<String> REGIONS = Set.of("eu", "us", "kr", "tw");
    private static final Duration TTL = Duration.ofMinutes(10);
    /** Ordre d'affichage des emplacements, façon fenêtre de personnage. */
    private static final List<String> SLOT_ORDER = List.of(
            "head", "neck", "shoulder", "back", "chest", "shirt", "tabard", "wrist",
            "hand", "waist", "leg", "foot", "leftFinger", "rightFinger", "leftTrinket", "rightTrinket",
            "weapon", "offhand", "ranged");

    private final ArmoryClient client;
    private final Map<String, Cached<?>> cache = new ConcurrentHashMap<>();

    public ArmoryService(ArmoryClient client) {
        this.client = client;
    }

    public List<CharacterSummary> search(String region, String query) {
        return cached("s:" + region + ":" + query.toLowerCase(), () -> {
            JsonNode model = client.search(region, query);
            List<CharacterSummary> out = new ArrayList<>();
            for (JsonNode cat : model.path("categories")) {
                if (!"CHARACTER".equals(cat.path("enum").asText())) continue;
                for (JsonNode r : cat.path("results")) out.add(summary(r));
            }
            return out;
        });
    }

    /** null si le personnage n'existe pas. */
    public CharacterProfile character(String region, String slug) {
        return cached("c:" + region + ":" + slug.toLowerCase(), () -> {
            JsonNode state = client.character(region, slug);
            if (state == null || state.path("character").isMissingNode()) return null;
            JsonNode c = state.path("character");
            return new CharacterProfile(
                    summary(c),
                    text(c.path("render").path("foreground").path("url")),
                    text(c.path("render").path("background").path("url")),
                    gear(c.path("gear")),
                    specs(c.path("specs")),
                    stats(c.path("stats").path("groups")),
                    professions(c.path("professions")),
                    new Pvp(c.path("pvp").path("honorableKills").path("value").asInt(), c.path("pvp").path("rank").path("value").asInt()),
                    ArmoryClient.BASE + "/fr-fr" + text(c.path("url")));
        });
    }

    // --- normalisation ---

    private static CharacterSummary summary(JsonNode c) {
        return new CharacterSummary(
                text(c.path("region")), text(c.path("slug")), text(c.path("name")), text(c.path("surname")),
                c.path("level").asInt(), ref(c.path("class")), ref(c.path("race")),
                text(c.path("faction").path("enum")), text(c.path("ruleset").path("name")),
                text(c.path("avatar").path("url")), text(c.path("lastUpdatedTimestamp").path("iso8601")));
    }

    private static List<GearItem> gear(JsonNode gear) {
        List<GearItem> out = new ArrayList<>();
        List<String> slots = new ArrayList<>(SLOT_ORDER);
        gear.fieldNames().forEachRemaining(f -> { if (!slots.contains(f)) slots.add(f); });
        for (String slot : slots) {
            JsonNode g = gear.path(slot);
            if (g.isMissingNode()) continue;
            List<String> stats = new ArrayList<>();
            g.path("stats").forEach(s -> stats.add(text(s.path("display").path("display_string"))));
            List<String> effects = new ArrayList<>();
            g.path("spells").forEach(s -> effects.add(text(s.path("description"))));
            JsonNode w = g.path("weapon");
            String icon = null;
            for (JsonNode a : g.path("media").path("content").path("assets")) {
                if ("icon".equals(a.path("key").asText())) icon = a.path("value").asText();
            }
            out.add(new GearItem(
                    slot, text(g.path("slot").path("name")), g.path("item").path("id").asInt(), text(g.path("name")),
                    text(g.path("quality").path("type")), icon,
                    text(g.path("item_class").path("name")), text(g.path("item_subclass").path("name")),
                    text(g.path("inventory_type").path("name")), text(g.path("binding").path("name")),
                    g.path("armor").has("value") ? g.path("armor").path("value").asInt() : null,
                    stats, effects,
                    text(w.path("damage").path("display_string")), text(w.path("attack_speed").path("display_string")),
                    text(w.path("dps").path("display_string")),
                    text(g.path("set").path("item_set").path("name")),
                    text(g.path("requirements").path("level").path("display_string")),
                    text(g.path("description"))));
        }
        return out;
    }

    private static List<Spec> specs(JsonNode specs) {
        List<Spec> out = new ArrayList<>();
        for (JsonNode s : specs) {
            List<SpecTalent> talents = new ArrayList<>();
            for (JsonNode t : s.path("talents")) {
                talents.add(new SpecTalent(t.path("id").asInt(), text(t.path("name")), text(t.path("icon").path("url")),
                        t.path("rank").asInt(), text(t.path("description"))));
            }
            out.add(new Spec(text(s.path("id")), text(s.path("name")), text(s.path("icon").path("url")),
                    s.path("spentPoints").asInt(), s.path("active").asBoolean(), talents));
        }
        return out;
    }

    private static List<StatGroup> stats(JsonNode groups) {
        List<StatGroup> out = new ArrayList<>();
        for (JsonNode g : groups) {
            List<Stat> stats = new ArrayList<>();
            for (JsonNode s : g.path("stats")) {
                JsonNode v = s.path("value");
                stats.add(new Stat(text(s.path("slug")), text(v.path("type")), v.has("value") ? v.path("value").asDouble() : null));
            }
            out.add(new StatGroup(text(g.path("name")), stats));
        }
        return out;
    }

    private static List<Profession> professions(JsonNode p) {
        List<Profession> out = new ArrayList<>();
        for (String kind : List.of("primaries", "secondaries")) {
            for (JsonNode prof : p.path(kind)) {
                JsonNode tier = prof.path("tiers").path(0);
                out.add(new Profession(text(prof.path("name")), text(prof.path("icon").path("url")),
                        tier.path("skillPoints").asInt(), tier.path("maxSkillPoints").asInt(), kind.equals("primaries")));
            }
        }
        return out;
    }

    private static Ref ref(JsonNode n) {
        return new Ref(n.path("id").asInt(), text(n.path("name")), text(n.path("slug")));
    }

    private static String text(JsonNode n) {
        return n.isMissingNode() || n.isNull() ? null : n.asText();
    }

    // --- cache ---

    private record Cached<T>(T value, Instant at) {}

    @SuppressWarnings("unchecked")
    private <T> T cached(String key, Supplier<T> loader) {
        Cached<?> hit = cache.get(key);
        if (hit != null && hit.at().plus(TTL).isAfter(Instant.now())) return (T) hit.value();
        T value = loader.get();
        cache.put(key, new Cached<>(value, Instant.now()));
        if (cache.size() > 500) cache.clear(); // usage perso : on évite juste de grossir sans fin
        return value;
    }
}
