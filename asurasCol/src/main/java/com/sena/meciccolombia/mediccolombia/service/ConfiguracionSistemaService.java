package com.sena.meciccolombia.mediccolombia.service;

import java.util.List;
import java.util.Map;

import com.sena.meciccolombia.mediccolombia.web.dto.response.ConfiguracionSistemaResponseDTO;

public interface ConfiguracionSistemaService {
    List<ConfiguracionSistemaResponseDTO> listar();

    List<ConfiguracionSistemaResponseDTO> listarPorCategoria(String categoria);

    String obtenerValor(String clave);

    void actualizar(String clave, String valor);

    default void guardarNovedades(boolean activo) {
        actualizar("NOVEDADES_AL_INICIAR", Boolean.toString(activo));
    }

    void actualizarLote(Map<String, String> valores);
}
