// routes/preguntaRoutes.js
const express = require("express");
const preguntaController = require("../controllers/preguntaController");
const authMiddleware = require("../middlewares/authMiddleware");
const permisos = require("../Config/rolesConfig");

const router = express.Router();

/* ---------------------------------------------------
   🚀 CRUD DE PREGUNTAS
--------------------------------------------------- */
// ✅ Crear
router.post(
  "/",
  authMiddleware(permisos.preguntas.create),
  preguntaController.crearPregunta
);

// ✅ Actualizar
router.patch(
  "/:id",
  authMiddleware(permisos.preguntas.update),
  preguntaController.actualizarPregunta
);

// ✅ Eliminar
router.delete(
  "/:id",
  authMiddleware(permisos.preguntas.delete),
  preguntaController.eliminarPregunta
);

/* ---------------------------------------------------
   🔍 LECTURA
--------------------------------------------------- */
// ✅ Listar todas
router.get(
  "/",
  authMiddleware(permisos.preguntas.read),
  preguntaController.obtenerPreguntas
);

// ✅ Obtener por ID
router.get(
  "/:id",
  authMiddleware(permisos.preguntas.read),
  preguntaController.obtenerPreguntaPorId
);

// ✅ Obtener preguntas con respuestas (para formularios)
router.get(
  "/formulario/:formularioId",
  authMiddleware(permisos.preguntas.read),
  preguntaController.obtenerPreguntasConRespuestas
);

/* ---------------------------------------------------
   📊 INFORMES Y ESTADÍSTICAS
--------------------------------------------------- */
// ✅ Total de preguntas
router.get(
  "/info/total",
  authMiddleware(permisos.preguntas.read),
  preguntaController.obtenerTotalPreguntas
);

module.exports = router;
