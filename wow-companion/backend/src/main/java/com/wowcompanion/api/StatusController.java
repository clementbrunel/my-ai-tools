package com.wowcompanion.api;

import com.wowcompanion.blizzard.BlizzardProperties;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class StatusController {

    private final BlizzardProperties blizzard;

    public StatusController(BlizzardProperties blizzard) {
        this.blizzard = blizzard;
    }

    /** Permet au front de savoir si la partie « Persos » est utilisable. */
    @GetMapping("/status")
    public Map<String, Object> status() {
        return Map.of(
                "app", "wow-companion",
                "region", blizzard.region(),
                "blizzardConfigured", blizzard.configured());
    }
}
