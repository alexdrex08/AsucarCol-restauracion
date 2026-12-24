package com.sena.meciccolombia.mediccolombia.service;

import java.util.List;
import org.springframework.web.multipart.MultipartFile;
import com.sena.meciccolombia.mediccolombia.web.dto.request.CambiarEstadoRequestDTO;
import com.sena.meciccolombia.mediccolombia.web.dto.request.RestauracionRequestDTO;
import com.sena.meciccolombia.mediccolombia.web.dto.response.EventoRestauracionDTO;
import com.sena.meciccolombia.mediccolombia.web.dto.response.RestauracionDetalleDTO;
import com.sena.meciccolombia.mediccolombia.web.dto.response.RestauracionResumenDTO;
import com.sena.meciccolombia.mediccolombia.web.dto.response.UltimaRestauracionDTO;

public interface IRestauracionService {

        RestauracionResumenDTO crear(RestauracionRequestDTO dto, Long idUsuario, List<MultipartFile> fotos);

        RestauracionDetalleDTO obtenerDetalle(Long id);

        List<RestauracionResumenDTO> listar();

        java.util.Optional<RestauracionResumenDTO> buscarPorSpv(String spv);
        List<RestauracionResumenDTO> buscarPorSufijoSpv(String sufijo);
        List<AzoeRecuento.Estado> estadosAzoe();
        AzoeRecuento.Pagina consultarAzoe(AzoeRecuento.Filtro filtro,int pagina);
        long contarAzoe(AzoeRecuento.Filtro filtro);
        List<AzoeResultSelection.Ref> referenciasAzoe(AzoeRecuento.Filtro filtro);
        List<AzoeRecuento.Dia> diasAzoe(AzoeRecuento.Filtro filtro);
        List<AzoeRecuento.GrupoEstado> gruposEstadoAzoe(AzoeRecuento.Filtro filtro);
        List<AzoeRecuento.EstadoReferencia> estadosReferenciasAzoe(List<Long> ids);

        AzoeRecuento.Pagina observacionesAzoe(int pagina);

        List<RestauracionResumenDTO> listarPorCliente(Long idCliente);

        RestauracionDetalleDTO cambiarEstado(Long idRestauracion, CambiarEstadoRequestDTO dto, Long idUsuario,
                        List<MultipartFile> fotos);

        RestauracionDetalleDTO agregarComentario(Long idRestauracion, String comentario, Long idUsuario,
                        List<MultipartFile> fotos);

        void asignarGuia(List<Long> idsRestauraciones, String numeroGuia, String transportadora, Long idUsuario);

        UltimaRestauracionDTO obtenerUltimaPorCliente(Long idCliente);

        long contarRegistradasPorUsuario(Long idUsuario);

        long contarEntregadasPorUsuario(Long idUsuario);

        long contarActivasPorUsuario(Long idUsuario);

        List<EventoRestauracionDTO> ultimosEventosPorUsuario(Long idUsuario, int limite);

        void finalizarAutomaticamente();

        void marcarAbandonadas();

}
