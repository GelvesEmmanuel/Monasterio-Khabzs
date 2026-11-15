Actúa como desarrollador de software y realiza los siguientes ajustes en el sistema de recomendación de planes espirituales del Monasterio Khabsz, respetando la arquitectura y los componentes existentes.

**1. Pantalla informativa antes de iniciar el chat**
- Crear una pantalla previa al chat que presente la información sobre el tratamiento de datos personales, privacidad, confidencialidad y participación voluntaria.
- Explicar de forma clara que el sistema recopila respuestas relacionadas con la espiritualidad para generar recomendaciones personalizadas.
- Indicar que las respuestas a preguntas relacionadas con datos sensibles son voluntarias.
- Incluir una opción para que el usuario manifieste su autorización antes de continuar, según el flujo de tratamiento de datos definido en el proyecto.
- Mantener un diseño visual coherente con la interfaz actual.

**2. Instrucciones éticas para la IA**
Ajustar el prompt o las instrucciones del modelo de IA que genera los mensajes para que cumpla con estas consideraciones:
- Mantener un lenguaje respetuoso, empático, neutral y libre de juicios.
- No realizar diagnósticos psicológicos, médicos ni espirituales.
- No calificar a las personas como espiritualmente avanzadas, deficientes o inferiores.
- No generar sentimientos de culpa, miedo, dependencia o presión para seguir un plan.
- Respetar las creencias, experiencias y autonomía de cada usuario.
- No solicitar información personal o íntima que no sea necesaria para el proceso.
- Presentar las recomendaciones como orientaciones basadas en las respuestas proporcionadas y en las categorías definidas por el sistema, no como verdades absolutas.
- Aclarar que el usuario es libre de aceptar, rechazar o no seguir las recomendaciones.

**3. Mensaje inicial del chat**
Antes de comenzar a realizar las preguntas, mostrar un mensaje breve que explique:
- Que el sistema realizará algunas preguntas para identificar intereses y necesidades de orientación espiritual.
- Que, según las respuestas, el motor de inferencia analizará las categorías asociadas y generará una recomendación de plan espiritual.
- Que las recomendaciones son orientativas y no representan un diagnóstico ni una evaluación definitiva de la persona.
- Que proporcionar el nombre real no es obligatorio: el usuario puede utilizar un seudónimo o nombre de preferencia.

**Consideraciones de implementación:**
- Revisar primero cómo están organizados actualmente el frontend, backend y el servicio de IA.
- Reutilizar los componentes y estilos existentes siempre que sea posible.
- No modificar la lógica de ponderación ni el funcionamiento del motor de inferencia.
- No almacenar información adicional innecesaria.
- Mantener separados el texto informativo mostrado al usuario y las instrucciones internas del modelo de IA.
- Implementar los cambios de forma coherente con el código actual y explicar brevemente qué archivos fueron modificados.