package com.wowcompanion.api;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.wowcompanion.armory.ArmoryClient.ArmoryException;
import com.wowcompanion.armory.ArmoryModels.CharacterProfile;
import com.wowcompanion.armory.ArmoryModels.CharacterSummary;
import com.wowcompanion.armory.ArmoryModels.Pvp;
import com.wowcompanion.armory.ArmoryModels.Ref;
import com.wowcompanion.armory.ArmoryService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(CharacterController.class)
class CharacterControllerTest {

    private static final CharacterSummary HASTO = new CharacterSummary("eu", "hasto-forever", "Hasto", "Forever", 37,
            new Ref(1, "Guerrier", "warrior"), new Ref(1, "Humain", "human"), "ALLIANCE", "Normal", null, null);

    @Autowired MockMvc mvc;
    @MockitoBean ArmoryService armory;

    @Test
    void recherche() throws Exception {
        when(armory.search("eu", "hasto")).thenReturn(List.of(HASTO));

        mvc.perform(get("/api/characters/search").param("q", " hasto "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("hasto-forever"))
                .andExpect(jsonPath("$[0].characterClass.name").value("Guerrier"));
    }

    @Test
    void refuseUneRechercheTropCourteOuUneRegionInconnue() throws Exception {
        mvc.perform(get("/api/characters/search").param("q", "h")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/characters/search").param("q", "hasto").param("region", "cn")).andExpect(status().isBadRequest());
        verifyNoInteractions(armory);
    }

    @Test
    void ficheEnMinuscules() throws Exception {
        when(armory.character("eu", "hasto-forever")).thenReturn(
                new CharacterProfile(HASTO, null, null, List.of(), List.of(), List.of(), List.of(), new Pvp(0, 0), "url"));

        mvc.perform(get("/api/characters/eu/Hasto-Forever"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.level").value(37));
    }

    @Test
    void accepteLesNomsAccentues() throws Exception {
        when(armory.character("eu", "hasto-grandé")).thenReturn(null);

        mvc.perform(get("/api/characters/eu/hasto-grandé")).andExpect(status().isNotFound());
    }

    @Test
    void refuseUnNomMalForme() throws Exception {
        mvc.perform(get("/api/characters/eu/hasto_forever"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/characters/eu/hasto"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(armory);
    }

    @Test
    void personnageInconnu() throws Exception {
        when(armory.character(anyString(), anyString())).thenReturn(null);

        mvc.perform(get("/api/characters/eu/inconnu-personne"))
                .andExpect(status().isNotFound());
    }

    @Test
    void armurerieIndisponible() throws Exception {
        when(armory.character(anyString(), anyString())).thenThrow(new ArmoryException("Armurerie indisponible (503)"));

        mvc.perform(get("/api/characters/eu/hasto-forever"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.error").value("Armurerie indisponible (503)"));
    }
}
