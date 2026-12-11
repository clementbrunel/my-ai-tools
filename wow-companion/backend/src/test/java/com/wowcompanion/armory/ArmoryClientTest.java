package com.wowcompanion.armory;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wowcompanion.armory.ArmoryClient.ArmoryException;
import org.junit.jupiter.api.Test;

class ArmoryClientTest {

    private final ArmoryClient client = new ArmoryClient(new ObjectMapper());

    @Test
    void extraitLaFicheDuScriptCharacterProfileInitialState() {
        JsonNode state = client.parseCharacter(Fixtures.html("character-hasto-forever.html"));

        assertThat(state.path("character").path("name").asText()).isEqualTo("Hasto");
        assertThat(state.path("character").path("surname").asText()).isEqualTo("Forever");
        assertThat(state.path("character").path("gear").size()).isEqualTo(4);
    }

    @Test
    void extraitLesResultatsDuScriptModel() {
        JsonNode model = client.parseSearch(Fixtures.html("search-hasto.html"));

        assertThat(model.path("categories").size()).isEqualTo(2);
        assertThat(model.path("categories").path(0).path("enum").asText()).isEqualTo("CHARACTER");
    }

    @Test
    void renvoieNullQuandLaPageEstAbsente() {
        assertThat(client.parseCharacter(null)).isNull();
    }

    @Test
    void signaleUnFormatDePageInattendu() {
        assertThatThrownBy(() -> client.parseCharacter("<html>maintenance</html>"))
                .isInstanceOf(ArmoryException.class)
                .hasMessageContaining("Format");
        assertThatThrownBy(() -> client.parseSearch("<script>model = {pas du json};</script>"))
                .isInstanceOf(ArmoryException.class)
                .hasMessageContaining("JSON");
    }
}
