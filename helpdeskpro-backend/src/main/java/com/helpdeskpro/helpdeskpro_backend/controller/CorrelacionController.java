package com.helpdeskpro.helpdeskpro_backend.controller;

import com.helpdeskpro.helpdeskpro_backend.dto.CorrelacionResponse;
import com.helpdeskpro.helpdeskpro_backend.service.CorrelacionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/correlaciones")
public class CorrelacionController {

    private final CorrelacionService correlacionService;

    public CorrelacionController(CorrelacionService correlacionService) {
        this.correlacionService = correlacionService;
    }

    @GetMapping("/eventos/{eventoId}")
    public ResponseEntity<CorrelacionResponse> consultarPorEvento(@PathVariable Long eventoId) {
        return ResponseEntity.of(correlacionService.consultarPorEvento(eventoId));
    }
}