package com.sena.meciccolombia.mediccolombia.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AzoeCapabilityCatalogTest {
    @Test
    void catalogAndPlanningContract() {
        assertTrue(new AzoeCapabilityContractChecks().run() > 150);
    }
}
