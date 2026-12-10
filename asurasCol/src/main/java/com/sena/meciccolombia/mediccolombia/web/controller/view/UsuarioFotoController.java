package com.sena.meciccolombia.mediccolombia.web.controller.view;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.sena.meciccolombia.mediccolombia.dao.UsuarioDAO;
import com.sena.meciccolombia.mediccolombia.domain.Usuario;
import com.sena.meciccolombia.mediccolombia.security.MyUserDetails;
import com.sena.meciccolombia.mediccolombia.service.UsuarioService;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/usuario")
public class UsuarioFotoController {

    private final UsuarioService usuarioService;
    private final UsuarioDAO usuarioDAO;

    @Value("${app.upload.dir}")
    private String uploadDir;


    @PostMapping("/{id}/foto")
    public ResponseEntity<?> subirFoto(
            @PathVariable Long id,
            @RequestParam("foto") MultipartFile archivo,
            Authentication auth) {

        try {
            // Validaciones de seguridad
            if(auth==null || !(auth.getPrincipal() instanceof MyUserDetails userDetails))
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
            Long userId = userDetails.getId();
            String rol = userDetails.getRol();

            if (!userId.equals(id) && !"ADMIN".equals(rol)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body("No tienes permiso para modificar este usuario");
            }

            Usuario usuario = usuarioDAO.findById(id).orElse(null);
            if(usuario==null)return ResponseEntity.notFound().build();

            // Validar archivo
            if (archivo.isEmpty()) {
                return ResponseEntity.badRequest().body("El archivo está vacío");
            }

            // Validar tipo de archivo
            String contentType = archivo.getContentType();
            if (!"image/png".equals(contentType) && !"image/jpeg".equals(contentType)) {
                return ResponseEntity.badRequest().body("Solo se permiten imágenes PNG o JPEG");
            }

            // Validar tamaño (máximo 2MB)
            if (archivo.getSize() > 2 * 1024 * 1024) {
                return ResponseEntity.badRequest().body("La imagen no debe superar los 2MB");
            }

            // Validate decoded format and dimensions. Re-encode to discard uploaded metadata and active content.
            var imagen = com.sena.meciccolombia.mediccolombia.security.FotoPerfilSegura.leer(archivo.getInputStream(), contentType);
            String nombreArchivo = "perfil_" + id + "_" + java.util.UUID.randomUUID() + imagen.extension();
            java.nio.file.Path directorio = java.nio.file.Path.of(uploadDir).resolve("perfil");
            java.nio.file.Files.createDirectories(directorio);
            java.nio.file.Path destino = directorio.resolve(nombreArchivo);
            try {
                if (!javax.imageio.ImageIO.write(imagen.imagen(), imagen.formato(), destino.toFile())) {
                    throw new java.io.IOException("Formato no disponible");
                }
            } catch (java.io.IOException e) {
                java.nio.file.Files.deleteIfExists(destino);
                throw e;
            }

            // Guardar ruta en la base de datos
            String rutaRelativa = "/uploads/perfil/" + nombreArchivo;
            usuario.setFotoPerfil(rutaRelativa);
            usuarioDAO.save(usuario);

            return ResponseEntity.ok(Map.of(
                    "mensaje", "Foto actualizada correctamente",
                    "url", rutaRelativa));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body("Imagen PNG o JPEG inválida o dimensiones no permitidas.");
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("No se pudo guardar la foto.");
        }
    }

    @DeleteMapping("/{id}/foto")
    public ResponseEntity<?> eliminarFoto(@PathVariable Long id, Authentication auth) {
        if(auth==null || !(auth.getPrincipal() instanceof MyUserDetails user))
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if(!user.getId().equals(id) && !"ADMIN".equals(user.getRol()))
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("No tienes permiso para modificar este usuario");
        Usuario usuario = usuarioDAO.findById(id).orElse(null);
        if(usuario==null)return ResponseEntity.notFound().build();
        usuario.setFotoPerfil(null);
        usuarioDAO.save(usuario);
        return ResponseEntity.ok(Map.of("mensaje", "Foto eliminada correctamente"));
    }
}