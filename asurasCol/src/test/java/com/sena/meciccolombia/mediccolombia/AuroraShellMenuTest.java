package com.sena.meciccolombia.mediccolombia;

import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.web.controller.advice.GlobalModelAttributes;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AuroraShellMenuTest {
    private final GlobalModelAttributes model = new GlobalModelAttributes();

    @AfterEach void clear() { SecurityContextHolder.clearContext(); }

    private void account(String role, boolean authenticated) {
        MyUserDetails user=mock(MyUserDetails.class);
        when(user.getRol()).thenReturn(role);
        var auth=authenticated
            ? new UsernamePasswordAuthenticationToken(user,null,List.of())
            : new UsernamePasswordAuthenticationToken(user,null);
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test void adminIndependentOfViewModel() {
        account("ADMIN",true);
        assertTrue(model.auroraShellAdmin());
    }

    @Test void ordinaryUserCannotReceiveAdminMenu() {
        account("USER",true);
        assertFalse(model.auroraShellAdmin());
    }

    @Test void unauthenticatedAdminDoesNotReceiveAdminMenu() {
        account("ADMIN",false);
        assertFalse(model.auroraShellAdmin());
    }

    @Test void missingOrAnonymousAccountDoesNotReceiveAdminMenu() {
        SecurityContextHolder.clearContext();
        assertFalse(model.auroraShellAdmin());
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("anonymousUser",null,List.of()));
        assertFalse(model.auroraShellAdmin());
    }
}
