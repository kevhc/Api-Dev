// routes/formularioRoutes.js
const express = require("express");
const formularioController = require("../controllers/formularioController");
const authMiddleware = require("../middlewares/authMiddleware");
const permisos = require("../config/rolesConfig");

const router = express.Router();

/* ---------------------------------------------------
   🚀 CRUD DE FORMULARIOS
--------------------------------------------------- */
// ✅ Crear
router.post(
  "/",
  authMiddleware(permisos.formularios.create),
  formularioController.crearFormulario
);

// ✅ Actualizar (PATCH → coherente con el resto)
router.patch(
  "/:id",
  authMiddleware(permisos.formularios.update),
  formularioController.actualizarFormulario
);

// ✅ Eliminar
router.delete(
  "/:id",
  authMiddleware(permisos.formularios.delete),
  formularioController.eliminarFormulario
);

/* ---------------------------------------------------
   🔍 LECTURA
--------------------------------------------------- */
// ✅ Listar todos
router.get(
  "/",
  authMiddleware(permisos.formularios.read),
  formularioController.obtenerFormularios
);

// ✅ Obtener por ID
router.get(
  "/:id",
  authMiddleware(permisos.formularios.read),
  formularioController.obtenerFormularioPorId
);

/* ---------------------------------------------------
   📊 INFORMES Y ESTADÍSTICAS
--------------------------------------------------- */
// ✅ Total de formularios
router.get(
  "/info/total",
  authMiddleware(permisos.formularios.read),
  formularioController.obtenerTotalFormularios
);

module.exports = router;
