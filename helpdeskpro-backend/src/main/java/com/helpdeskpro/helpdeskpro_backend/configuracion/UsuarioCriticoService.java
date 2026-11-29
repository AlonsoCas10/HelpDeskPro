package com.helpdeskpro.helpdeskpro_backend.configuracion;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UsuarioCriticoService {

    private final UsuarioCriticoRepository usuarioCriticoRepository;
    private final ConfiguracionEmpresaRepository configuracionEmpresaRepository;

    public UsuarioCriticoService(
            UsuarioCriticoRepository usuarioCriticoRepository,
            ConfiguracionEmpresaRepository configuracionEmpresaRepository) {

        this.usuarioCriticoRepository =
                usuarioCriticoRepository;
        this.configuracionEmpresaRepository = configuracionEmpresaRepository;
    }

    // ==========================================
    // OBTENER TODOS LOS USUARIOS CRÍTICOS
    // ==========================================

    public List<UsuarioCritico> obtenerTodos() {

        return usuarioCriticoRepository.findAll();
    }

    // ==========================================
    // GUARDAR UN USUARIO CRÍTICO
    // ==========================================

    public UsuarioCritico guardar(
            UsuarioCritico usuarioCritico) {

        return usuarioCriticoRepository.save(
                usuarioCritico
        );
    }

    @Transactional
    public List<UsuarioCritico> reemplazarPorConfiguracion(
            Long configuracionEmpresaId,
            List<UsuarioCritico> usuarios) {
        ConfiguracionEmpresa configuracion = configuracionEmpresaRepository
                .findById(configuracionEmpresaId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "No existe la configuración de empresa indicada."));

        usuarioCriticoRepository.deleteByConfiguracionEmpresa_Id(configuracionEmpresaId);
        usuarios.forEach(usuario -> {
            usuario.setId(null);
            usuario.setConfiguracionEmpresa(configuracion);
        });
        return usuarioCriticoRepository.saveAll(usuarios);
    }

    // ==========================================
    // ELIMINAR UN USUARIO CRÍTICO
    // ==========================================

    public void eliminar(Long id) {

        usuarioCriticoRepository.deleteById(id);
    }
}