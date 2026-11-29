package com.helpdeskpro.helpdeskpro_backend.contexto;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DeudorService {

    private final DeudorRepository repository;

    public DeudorService(DeudorRepository repository) {
        this.repository = repository;
    }

    public List<Deudor> listar() {
        return repository.findAll();
    }

    public Deudor guardar(Deudor deudor) {
        return repository.save(deudor);
    }

    public void eliminar(Long id) {
        repository.deleteById(id);
    }
}