# Fase de premios

1. En la interfaz de organizador, abre **Catálogo y reservas → Configurar premios**.
2. Añade cada copia de un juego o regalo gratuito en su categoría de eliminación. Catafixia es una única categoría compartida por todo el torneo.
3. Activa **Fase de premios** antes de que comience la primera eliminación. Se deja desactivada hasta que el organizador la configure para no bloquear torneos existentes.
4. Después de la ceremonia, cada eliminado recibe un turno. Solo ese participante autenticado con Discord o el organizador puede accionar su turno.
5. La ruleta revela el regalo a los 5.5 segundos. Los regalos sin entregar no se publican en la sala de espectadores.
6. La Catafixia muestra una alternativa gratuita del inventario común; el jugador conoce ambas opciones y confirma una. El regalo no elegido permanece disponible. Cada regalo confirmado descuenta una copia y cada participante recibe una sola entrega.
7. Tras confirmar y avanzar todos los turnos, se habilita la fase siguiente. Si falta inventario, el organizador puede añadir regalos desde la misma pantalla.
8. Las entregas y el turno se persisten en el estado del servidor. Al reiniciar el torneo se limpian los turnos y el historial de entregas, conservando los regalos todavía disponibles y la configuración.

La fase se activa por eliminación en Grupos, Supervivencia, Salvación, Muerte súbita, Alianzas, Top 4 y Gran Final. Las cinemáticas posteriores a la eliminación se reanudan después de entregar todos los regalos.

Pruebas: `node --test parallel-groups.test.js salvation.test.js test/*.test.js`.
