package com.sena.meciccolombia.mediccolombia.web.controller;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
/** Legacy subscription suspended until purpose and authorization are approved. */
@RestController
public class ContactoController {
    @PostMapping("/contacto") public ResponseEntity<Void> contacto(){return ResponseEntity.status(HttpStatus.GONE).build();}
}
