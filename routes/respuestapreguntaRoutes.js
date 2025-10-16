// routes/respuestaPreguntaRoutes.js
const express = require("express");
const respuestaPreguntaController = require("../controllers/respuestapreguntaController");
const authMiddleware = require("../middlewares/authMiddleware");
const permisos = require("../Config/rolesConfig");

const router = express.Router();

/* ---------------------------------------------------
   🚀 CRUD DE RESPUESTAS DE PREGUNTAS
--------------------------------------------------- */
// ✅ Crear
router.post(
  "/",
  authMiddleware(permisos.respuestas.create),
  respuestaPreguntaController.crearRespuestaPregunta
);

// ✅ Actualizar
router.patch(
  "/:id",
  authMiddleware(permisos.respuestas.update),
  respuestaPreguntaController.actualizarRespuestaPreguntaPorId
);

// ✅ Eliminar (Admin / SuperAdmin)
router.delete(
  "/:id",
  authMiddleware(permisos.respuestas.delete),
  respuestaPreguntaController.eliminarRespuestaPreguntaPorId
);

/* ---------------------------------------------------
   🔍 LECTURA
--------------------------------------------------- */
// ✅ Listar todas
router.get(
  "/",
  authMiddleware(permisos.respuestas.read),
  respuestaPreguntaController.obtenerRespuestasPreguntas
);

// ✅ Obtener por ID
router.get(
  "/:id",
  authMiddleware(permisos.respuestas.read),
  respuestaPreguntaController.obtenerRespuestaPreguntaPorId
);

// ✅ Obtener respuestas por formulario
router.get(
  "/formulario/:idFormulario",
  authMiddleware(permisos.respuestas.read),
  respuestaPreguntaController.obtenerRespuestasPorFormulario
);

// ✅ Alias para compatibilidad con Flutter
router.get(
  "/preguntas-respuestas/:idFormulario",
  authMiddleware(permisos.respuestas.read),
  respuestaPreguntaController.obtenerRespuestasPorFormulario
);

// ✅ Resumen evaluación por formulario
router.get(
  "/resumen-evaluacion/:idFormulario",
  authMiddleware(permisos.respuestas.read),
  respuestaPreguntaController.obtenerResumenEvaluacion
);

/* ---------------------------------------------------
   📊 INFORMES Y ESTADÍSTICAS
--------------------------------------------------- */
// ✅ Totales globales por opción
router.get(
  "/info/total-opciones",
  authMiddleware(permisos.respuestas.read),
  respuestaPreguntaController.obtenerTotalPorOpciones
);

module.exports = router;
