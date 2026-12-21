package com.sena.meciccolombia.mediccolombia.service;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertTrue;
class AzoeIntentTest {
    @Test void boundedReadGrammar() { assertTrue(new AzoeIntentChecks().run()>70); }
}
