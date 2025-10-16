// routes/parcelaRoutes.js
const express = require("express");
const multer = require("multer");
const parcelaController = require("../controllers/parcelaController");
const authMiddleware = require("../middlewares/authMiddleware");
const permisos = require("../config/rolesConfig");

const router = express.Router();

/* ---------------------------------------------------
   ⚙️ CONFIGURACIÓN DE MULTER (imagen única "foto")
--------------------------------------------------- */
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("❌ Solo se permiten imágenes (jpg, png, webp)"), false);
  },
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

/* ---------------------------------------------------
   🚀 CRUD DE PARCELAS
--------------------------------------------------- */
// ✅ Crear
router.post(
  "/",
  authMiddleware(permisos.parcelas.create),
  upload.single("foto"),
  parcelaController.crearParcela
);

// ✅ Actualizar
router.patch(
  "/:id",
  authMiddleware(permisos.parcelas.update),
  upload.single("foto"),
  parcelaController.actualizarParcela
);

// ✅ Eliminar (Soft / Hard según rol)
router.delete(
  "/:id",
  authMiddleware(permisos.parcelas.delete),
  parcelaController.eliminarParcela
);

/* ---------------------------------------------------
   🔍 LECTURA
--------------------------------------------------- */
// ✅ Listar todas
router.get(
  "/",
  authMiddleware(permisos.parcelas.read),
  parcelaController.obtenerParcelas
);

// ✅ Obtener parcelas por DNI del productor (👈 debe ir antes de /:id)
router.get(
  "/por-productor",
  authMiddleware(permisos.parcelas.read),
  parcelaController.obtenerParcelasPorDni
);

// ✅ Obtener por ID
router.get(
  "/:id",
  authMiddleware(permisos.parcelas.read),
  parcelaController.obtenerParcelaPorId
);

/* ---------------------------------------------------
   📊 INFORMES Y ESTADÍSTICAS
--------------------------------------------------- */
// ✅ Total de parcelas activas
router.get(
  "/info/total",
  authMiddleware(permisos.parcelas.read),
  parcelaController.obtenerTotalParcelas
);

module.exports = router;
