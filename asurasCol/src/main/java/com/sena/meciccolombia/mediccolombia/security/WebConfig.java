package com.sena.meciccolombia.mediccolombia.security;

import java.nio.file.Path;
import java.nio.file.Files;
import java.io.IOException;
import java.util.regex.Pattern;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.resource.PathResourceResolver;
import com.sena.meciccolombia.mediccolombia.dao.UsuarioDAO;
import com.sena.meciccolombia.mediccolombia.dao.FotoRestauracionDAO;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;


@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    private final UsuarioDAO usuarios;
    private final FotoRestauracionDAO fotos;
    private static final Pattern FOTO = Pattern.compile("(perfil|restauracion)/[A-Za-z0-9_-]+\\.(?:jpg|jpeg|png)", Pattern.CASE_INSENSITIVE);

    @Value("${app.upload.dir}")
    private String uploadDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Authenticated photos must not be cached by a shared proxy or browser.
        String location = Path.of(uploadDir).toAbsolutePath().normalize().toUri().toString();
        if (!location.endsWith("/")) location += "/";
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(location)
                .setCacheControl(CacheControl.noStore().cachePrivate())
                // Do not cache resolution: removing a DB reference must revoke subsequent reads.
                .resourceChain(false)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String resourcePath, Resource base) throws IOException {
                        if (!FOTO.matcher(resourcePath).matches()) return null;
                        String url = "/uploads/" + resourcePath;
                        boolean referenciada = resourcePath.startsWith("perfil/")
                                ? usuarios.existsByFotoPerfil(url)
                                : resourcePath.startsWith("restauracion/") && fotos.existsByUrlFoto(url);
                        if (!referenciada) return null;
                        Resource archivo = super.getResource(resourcePath, base);
                        if (archivo == null) return null;
                        // Reject symbolic aliases and paths that resolve outside the configured root.
                        Path raiz = base.getFile().toPath().toRealPath();
                        Path real = archivo.getFile().toPath().toRealPath();
                        if (!real.equals(raiz.resolve(resourcePath).normalize())
                                || !real.startsWith(raiz) || !Files.isRegularFile(real)) return null;
                        return archivo;
                    }
                });

    }
}
