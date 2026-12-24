package com.sena.meciccolombia.mediccolombia.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertTrue;
class AzoeAdvancedRestorationTest {
    @Test void grammarAndSafety(){assertTrue(AzoeAdvancedRestorationChecks.run()>=50);}
}
