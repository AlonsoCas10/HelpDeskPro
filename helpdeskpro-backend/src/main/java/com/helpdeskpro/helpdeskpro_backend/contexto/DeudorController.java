package com.helpdeskpro.helpdeskpro_backend.contexto;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/deudores")
public class DeudorController {

    private final DeudorService service;

    public DeudorController(DeudorService service) {
        this.service = service;
    }

    @GetMapping
    public List<Deudor> listar() {
        return service.listar();
    }

    @PostMapping
    public Deudor guardar(@RequestBody Deudor deudor) {
        return service.guardar(deudor);
    }

    @DeleteMapping("/{id}")
    public void eliminar(@PathVariable Long id) {
        service.eliminar(id);
    }
}