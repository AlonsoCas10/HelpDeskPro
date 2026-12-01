package com.helpdeskpro.helpdeskpro_backend.contexto;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/facturas")
public class FacturaSimuladaController {

    private final FacturaSimuladaService service;
    private final FacturaImportacionService importacionService;

    public FacturaSimuladaController(
        FacturaSimuladaService service,
        FacturaImportacionService importacionService
    ) {
        this.service = service;
        this.importacionService = importacionService;
    }

    @GetMapping
    public List<FacturaSimulada> listar() {
        return service.listar();
    }

    @PostMapping
    public FacturaSimulada guardar(@RequestBody FacturaSimulada factura) {
        return service.guardar(factura);
    }

    @PostMapping(
        value = "/importar",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public Map<String, Object> importar(
        @RequestParam("archivo") MultipartFile archivo
    ) {
        return importacionService.importar(archivo);
    }

    @DeleteMapping("/{id}")
    public void eliminar(@PathVariable Long id) {
        service.eliminar(id);
    }
}