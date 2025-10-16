// routes/empresaRoutes.js
const express = require("express");
const multer = require("multer");
const empresaController = require("../controllers/empresaController");
const authMiddleware = require("../middlewares/authMiddleware");
const permisos = require("../Config/rolesConfig");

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
   🚀 CRUD DE EMPRESAS (solo SuperAdmin)
--------------------------------------------------- */
// ✅ Crear
router.post(
  "/",
  authMiddleware(permisos.empresas.create),
  upload.single("logo"),
  empresaController.crearEmpresa
);

// ✅ Actualizar
router.patch(
  "/:id",
  authMiddleware(permisos.empresas.update),
  upload.single("logo"),
  empresaController.actualizarEmpresa
);

// ✅ Eliminar
router.delete(
  "/:id",
  authMiddleware(permisos.empresas.delete),
  empresaController.eliminarEmpresa
);

// ✅ Reactivar
router.patch(
  "/:id/reactivar",
  authMiddleware(permisos.empresas.update),
  empresaController.reactivarEmpresa
);

/* ---------------------------------------------------
   🔍 LECTURA
--------------------------------------------------- */
// ✅ Listar todas
router.get(
  "/",
  authMiddleware(permisos.empresas.read),
  empresaController.obtenerEmpresas
);

// ✅ Obtener mi empresa (Admin / Usuario)
router.get(
  "/me",
  authMiddleware(permisos.empresas.read),
  empresaController.obtenerMiEmpresa
);

// ✅ Obtener por ID (solo SuperAdmin)
router.get(
  "/:id",
  authMiddleware(permisos.empresas.read),
  empresaController.obtenerEmpresaPorId
);

module.exports = router;
