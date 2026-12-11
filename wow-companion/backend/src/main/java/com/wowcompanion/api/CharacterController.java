package com.wowcompanion.api;

import com.wowcompanion.armory.ArmoryClient.ArmoryException;
import com.wowcompanion.armory.ArmoryModels.CharacterProfile;
import com.wowcompanion.armory.ArmoryModels.CharacterSummary;
import com.wowcompanion.armory.ArmoryService;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/characters")
public class CharacterController {

    // prénom-nom, lettres accentuées comprises (ex. hasto-forever, hasto-grandé)
    private static final Pattern SLUG = Pattern.compile("[\\p{L}\\p{M}'’]{2,24}-[\\p{L}\\p{M}'’]{2,24}");

    private final ArmoryService armory;

    public CharacterController(ArmoryService armory) {
        this.armory = armory;
    }

    @GetMapping("/search")
    public List<CharacterSummary> search(@RequestParam String q, @RequestParam(defaultValue = "eu") String region) {
        checkRegion(region);
        String query = q.trim();
        if (query.length() < 2 || query.length() > 50) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Recherche : 2 à 50 caractères");
        return armory.search(region, query);
    }

    @GetMapping("/{region}/{slug}")
    public CharacterProfile character(@PathVariable String region, @PathVariable String slug) {
        checkRegion(region);
        if (!SLUG.matcher(slug).matches()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Format attendu : prénom-nom");
        CharacterProfile p = armory.character(region, slug.toLowerCase());
        if (p == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Personnage introuvable (visible dès le niveau 10, après une déconnexion)");
        return p;
    }

    private static void checkRegion(String region) {
        if (!ArmoryService.REGIONS.contains(region)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Région inconnue");
    }

    @ExceptionHandler(ArmoryException.class)
    public ResponseEntity<Map<String, String>> armoryDown(ArmoryException e) {
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(Map.of("error", e.getMessage()));
    }
}
