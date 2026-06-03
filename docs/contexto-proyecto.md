# Contexto del proyecto - Monasterio KAHBSZ

Este documento resume el estado actual del proyecto para que cualquier IA (o nuevo desarrollador) entienda rapidamente la arquitectura, el dominio y el avance implementado.

## 1. Vision del producto

Monasterio KAHBSZ es una aplicacion web tipo chatbot para guiar a usuarios a traves de un cuestionario espiritual/emocional y recomendar planes espirituales personalizados.

El flujo funcional objetivo es:

1. El usuario responde preguntas.
2. Cada respuesta (opcion) aporta puntaje a una categoria.
3. El sistema determina categoria dominante.
4. Se recomienda un plan espiritual de esa categoria.
5. (Posterior) se genera mensaje personalizado con IA.

## 2. Stack y arquitectura

- Framework: Next.js (App Router)
- Lenguaje: TypeScript
- Estilos: Tailwind CSS
- ORM: Prisma
- Base de datos: MySQL
- Arquitectura: monolito modular por capas

Estructura principal:

- `app/`: rutas publicas, admin y API routes.
- `components/`: componentes compartidos.
- `features/`: organizacion por modulos funcionales.
- `domain/`: reglas de negocio (en crecimiento).
- `infrastructure/`: integraciones (incluye cliente Prisma).
- `prisma/`: schema y migraciones.
- `types/`: tipos compartidos para frontend/backend.
- `lib/`: utilidades comunes (ej. kit de APIs).

## 3. Dominio de datos (estado actual)

### Modelos principales

- `Category`
  - `id`, `name`, `description`
  - relaciones:
    - 1:N con `AnswerOption`
    - 1:N con `SpiritualPlan`

- `Question` (neutral)
  - `id`, `text`, `order`
  - relaciones:
    - 1:N con `AnswerOption`

- `AnswerOption`
  - `id`, `questionId`, `categoryId`, `text`, `weight`
  - relaciones:
    - N:1 con `Question`
    - N:1 con `Category`

- `SpiritualPlan`
  - `id`, `categoryId`, `title`, `description`, `pdfUrl`, `coverImage`, `createdAt`, `updatedAt`
  - relacion:
    - N:1 con `Category`

### Nota clave de negocio

Se hizo una refactorizacion importante:

- Antes: `Question` estaba ligada a `Category`.
- Ahora: `Question` es neutral, y `AnswerOption` define `categoryId + weight`.

Esto deja listo el terreno para una inferencia correcta basada en respuestas.

## 4. Base de datos y Prisma

- Archivo central: `prisma/schema.prisma`
- Convencion DB: snake_case con `@map` y `@@map`.
- Migracion de refactor aplicada:
  - `prisma/migrations/20260514013817_question_neutral_options_category/migration.sql`
  - Incluyo backfill de `options.category_id` desde `questions.category_id` antes de eliminar la columna antigua.

## 5. Backend API (Admin)

Rutas implementadas en App Router:

- Categorias:
  - `app/api/admin/categorias/route.ts`
  - `app/api/admin/categorias/[id]/route.ts`

- Preguntas:
  - `app/api/admin/preguntas/route.ts`
  - `app/api/admin/preguntas/[id]/route.ts`

- Opciones:
  - `app/api/admin/opciones/route.ts`
  - `app/api/admin/opciones/[id]/route.ts`

- Planes:
  - `app/api/admin/planes/route.ts`
  - `app/api/admin/planes/[id]/route.ts`

### Kit comun de APIs

Archivo: `lib/api-kit.ts`

Funciones reutilizadas:

- `jsonError(error, status)`
- `parsePositiveInt(value)`
- `readJsonBody<T>(request)`
- `IdRouteContext`

## 6. Frontend Admin (estado actual)

Layout admin:

- `app/admin/layout.tsx`
- Navegacion basica entre modulos.

Pantallas:

- `app/admin/page.tsx` (dashboard)
- `app/admin/categorias/*`
- `app/admin/preguntas/*`
- `app/admin/opciones/*` (vista secundaria)
- `app/admin/planes/*`

### Punto importante: Preguntas + Opciones

La vista principal de preguntas se unifico con opciones en inline expandible:

- `app/admin/preguntas/page.tsx`
- `app/admin/preguntas/ui-preguntas-client.tsx`

Ahora permite:

- crear/editar/eliminar pregunta,
- expandir pregunta,
- crear/editar/eliminar opciones dentro de la misma pregunta,
- asignar categoria y peso a cada opcion.

## 7. Tipos compartidos

Archivos:

- `types/category.ts`
- `types/question.ts`
- `types/option.ts`
- `types/spiritualPlan.ts`

Estos tipos se usan en APIs y UI para mantener consistencia y evitar duplicacion.

## 8. Estado del modulo Chat

Existe estructura base de rutas/modulos, pero la experiencia final de chat y la inferencia completa aun estan en construccion.

## 9. Estado de la inferencia

La logica final de inferencia se dejo para una fase posterior.

Lo ya preparado:

- modelo de datos correcto para inferencia por opcion (`categoryId + weight`).

Pendiente:

- calculo de score por categoria usando respuestas de sesion,
- reglas de desempate,
- seleccion automatica de plan dominante,
- integracion de mensaje IA final.

## 10. Comandos utiles

```bash
pnpm dev
pnpm lint
pnpm prisma migrate dev
```

## 11. Convenciones y decisiones importantes

- Mantener TypeScript estricto.
- Mantener App Router con separacion Server/Client Components.
- No mezclar logica de negocio compleja en componentes UI.
- Reutilizar `types/` y `lib/api-kit.ts` en nuevos modulos.
- Mantener nomenclatura en espanol en textos de UI/API para coherencia del proyecto.

## 12. Proximos pasos recomendados

1. Consolidar estilo visual consistente del panel admin (design system ligero).
2. Completar modulo chat (layout + flujo real de preguntas).
3. Implementar motor de inferencia con el nuevo modelo.
4. Integrar generacion de mensaje con IA al final del flujo.
