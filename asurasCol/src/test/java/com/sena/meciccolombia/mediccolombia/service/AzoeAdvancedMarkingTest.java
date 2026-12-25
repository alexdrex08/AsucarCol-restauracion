package com.sena.meciccolombia.mediccolombia.service;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertTrue;
class AzoeAdvancedMarkingTest {
    @Test void commercialQueries(){assertTrue(AzoeAdvancedMarkingChecks.run()>=100);}
}
