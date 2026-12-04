
package com.helpdeskpro.helpdeskpro_backend.evento;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/eventos")
public class EventoController {

    @Autowired
    private EventoService eventoService;


    @PostMapping
    public Evento crearEvento(@RequestBody Evento evento) {

        return eventoService.guardarEvento(evento);

    }


    @GetMapping
    public List<Evento> obtenerEventos() {

        return eventoService.listarEventos();

    }
}