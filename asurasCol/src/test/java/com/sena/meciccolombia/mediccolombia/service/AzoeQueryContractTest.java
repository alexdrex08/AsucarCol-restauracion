package com.sena.meciccolombia.mediccolombia.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AzoeQueryContractTest {
    @Test void temporalFiltersAndScopedSelectionContract() {
        assertTrue(AzoeQueryContractChecks.run() > 10_000);
    }
}
