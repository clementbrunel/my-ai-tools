package com.wowcompanion.armory;

import java.util.List;

/** Données normalisées renvoyées au front (indépendantes du format de l'armurerie Blizzard). */
public final class ArmoryModels {

    private ArmoryModels() {}

    public record Ref(int id, String name, String slug) {}

    public record CharacterSummary(
            String region, String slug, String name, String surname, int level,
            Ref characterClass, Ref race, String faction, String ruleset,
            String avatar, String lastUpdated) {}

    public record GearItem(
            String slot, String slotName, int itemId, String name, String quality, String icon,
            String itemClass, String itemSubclass, String inventoryType, String binding,
            Integer armor, List<String> stats, List<String> effects,
            String weaponDamage, String weaponSpeed, String weaponDps,
            String set, String requirements, String description) {}

    public record SpecTalent(int id, String name, String icon, int rank, String description) {}

    public record Spec(String id, String name, String icon, int spentPoints, boolean active, List<SpecTalent> talents) {}

    public record Stat(String key, String type, Double value) {}

    public record StatGroup(String name, List<Stat> stats) {}

    public record Profession(String name, String icon, int skill, int max, boolean primary) {}

    public record Pvp(int honorableKills, int rank) {}

    public record CharacterProfile(
            CharacterSummary summary, String render, String background,
            List<GearItem> gear, List<Spec> specs, List<StatGroup> stats,
            List<Profession> professions, Pvp pvp, String armoryUrl) {}
}
