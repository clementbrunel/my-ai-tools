package com.wowcompanion.armory;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wowcompanion.armory.ArmoryModels.CharacterProfile;
import com.wowcompanion.armory.ArmoryModels.CharacterSummary;
import com.wowcompanion.armory.ArmoryModels.GearItem;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ArmoryServiceTest {

    private final ArmoryClient parser = new ArmoryClient(new ObjectMapper());
    private ArmoryClient client;
    private ArmoryService service;

    @BeforeEach
    void setUp() {
        client = mock(ArmoryClient.class);
        service = new ArmoryService(client);
        when(client.search("eu", "hasto")).thenReturn(parser.parseSearch(Fixtures.html("search-hasto.html")));
        when(client.character("eu", "hasto-forever")).thenReturn(parser.parseCharacter(Fixtures.html("character-hasto-forever.html")));
    }

    @Test
    void rechercheNeGardeQueLesPersonnages() {
        List<CharacterSummary> results = service.search("eu", "hasto");

        assertThat(results).extracting(CharacterSummary::surname).containsExactly("Alpha", "Beta"); // pas la guilde
        assertThat(results.get(0).characterClass().slug()).isNotBlank();
    }

    @Test
    void normaliseLEnTeteDeLaFiche() {
        CharacterSummary c = service.character("eu", "hasto-forever").summary();

        assertThat(c.name()).isEqualTo("Hasto");
        assertThat(c.level()).isEqualTo(37);
        assertThat(c.characterClass().slug()).isEqualTo("warrior");
        assertThat(c.race().name()).isEqualTo("Humain");
        assertThat(c.faction()).isEqualTo("ALLIANCE");
        assertThat(c.ruleset()).isEqualTo("Normal");
        assertThat(c.avatar()).startsWith("https://render.worldofwarcraft.com/");
    }

    @Test
    void ordonneLEquipementCommeLaFenetreDePersonnage() {
        List<GearItem> gear = service.character("eu", "hasto-forever").gear();

        assertThat(gear).extracting(GearItem::slot).containsExactly("head", "waist", "leftTrinket", "weapon");
    }

    @Test
    void normaliseLesObjets() {
        List<GearItem> gear = service.character("eu", "hasto-forever").gear();
        GearItem head = gear.get(0);
        GearItem weapon = gear.get(3);

        assertThat(head.quality()).isEqualTo("RARE");
        assertThat(head.icon()).endsWith(".jpg");
        assertThat(head.armor()).isPositive();
        assertThat(head.stats()).contains("+10 Force");
        assertThat(head.requirements()).isEqualTo("Niveau 20 requis");
        assertThat(weapon.armor()).isNull();
        assertThat(weapon.weaponDamage()).startsWith("Dégâts");
        assertThat(weapon.weaponDps()).contains("dégâts par seconde");
        assertThat(gear.get(1).set()).isNotBlank(); // Ceinture écarlate : pièce d'ensemble
        assertThat(gear.get(2).effects()).anyMatch(e -> e.startsWith("Utiliser"));
    }

    @Test
    void normaliseTalentsStatsEtMetiers() {
        CharacterProfile p = service.character("eu", "hasto-forever");

        assertThat(p.specs()).singleElement().satisfies(s -> {
            assertThat(s.name()).isEqualTo("Armes");
            assertThat(s.spentPoints()).isEqualTo(28);
            assertThat(s.talents()).hasSize(3).allMatch(t -> t.id() > 0 && t.rank() > 0);
        });
        assertThat(p.stats()).extracting(ArmoryModels.StatGroup::name).contains("Attributes", "Defense");
        assertThat(p.professions()).filteredOn(ArmoryModels.Profession::primary).hasSize(2);
        assertThat(p.professions()).allMatch(pr -> pr.skill() <= pr.max());
        assertThat(p.armoryUrl()).isEqualTo("https://worldofwarcraft.blizzard.com/fr-fr/forever/eu/armory/character/hasto-forever/");
    }

    @Test
    void metEnCacheLesFiches() {
        service.character("eu", "hasto-forever");
        service.character("eu", "HASTO-FOREVER");

        verify(client, times(1)).character("eu", "hasto-forever");
    }

    @Test
    void renvoieNullPourUnPersonnageInconnu() {
        when(client.character("eu", "inconnu-personne")).thenReturn(null);

        assertThat(service.character("eu", "inconnu-personne")).isNull();
    }
}
