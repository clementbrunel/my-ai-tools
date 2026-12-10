package com.wowcompanion.armory;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Objects;

/** Pages d'armurerie réduites (src/test/resources/armory), capturées sur l'armurerie Forever. */
final class Fixtures {

    private Fixtures() {}

    static String html(String name) {
        try (var in = Objects.requireNonNull(Fixtures.class.getResourceAsStream("/armory/" + name), name)) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
