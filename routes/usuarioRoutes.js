// routes/usuarioRoutes.js
const express = require("express");
const multer = require("multer");
const usuarioController = require("../controllers/usuarioController");
const authMiddleware = require("../middlewares/authMiddleware");
const permisos = require("../config/rolesConfig");

const router = express.Router();

/* ---------------------------------------------------
   ⚙️ CONFIGURACIÓN DE MULTER (memoryStorage)
--------------------------------------------------- */
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("❌ Solo se permiten imágenes válidas"), false);
  },
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
});

/* ---------------------------------------------------
   🚀 PERFIL DEL USUARIO LOGUEADO
--------------------------------------------------- */
router.get(
  "/me",
  authMiddleware(permisos.usuarios.read),
  usuarioController.obtenerMiPerfil
);

/* ---------------------------------------------------
   🚀 CRUD DE USUARIOS
--------------------------------------------------- */
// ✅ Crear usuario
router.post(
  "/",
  authMiddleware(permisos.usuarios.create),
  upload.fields([
    { name: "foto", maxCount: 1 },
    { name: "foto_firma", maxCount: 1 },
  ]),
  usuarioController.crearUsuario
);

// ✅ Listar todos
router.get(
  "/",
  authMiddleware(permisos.usuarios.read),
  usuarioController.obtenerUsuarios
);

// ✅ Obtener por ID
router.get(
  "/:id",
  authMiddleware(permisos.usuarios.read),
  usuarioController.obtenerUsuarioPorId
);

// ✅ Actualizar usuario (PATCH → actualización parcial)
router.patch(
  "/:id",
  authMiddleware(permisos.usuarios.update),
  upload.fields([
    { name: "foto", maxCount: 1 },
    { name: "foto_firma", maxCount: 1 },
  ]),
  usuarioController.actualizarUsuario
);

// ✅ Eliminar usuario
router.delete(
  "/:id",
  authMiddleware(permisos.usuarios.delete),
  usuarioController.eliminarUsuario
);

/* ---------------------------------------------------
   📊 REPORTES Y ESTADÍSTICAS
--------------------------------------------------- */
router.get(
  "/info/total",
  authMiddleware(permisos.usuarios.read),
  usuarioController.obtenerTotalUsuarios
);

router.get(
  "/info/ultimos",
  authMiddleware(permisos.usuarios.read),
  usuarioController.obtenerUltimosUsuarios
);

router.get(
  "/info/roles",
  authMiddleware(permisos.usuarios.read),
  usuarioController.obtenerResumenRoles
);

module.exports = router;
