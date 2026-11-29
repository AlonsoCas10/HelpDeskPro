package com.helpdeskpro.helpdeskpro_backend.contexto;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/facturas")
public class FacturaSimuladaController {

    private final FacturaSimuladaService service;

    public FacturaSimuladaController(FacturaSimuladaService service) {
        this.service = service;
    }

    @GetMapping
    public List<FacturaSimulada> listar() {
        return service.listar();
    }

    @PostMapping
    public FacturaSimulada guardar(@RequestBody FacturaSimulada factura) {
        return service.guardar(factura);
    }

    @DeleteMapping("/{id}")
    public void eliminar(@PathVariable Long id) {
        service.eliminar(id);
    }
}