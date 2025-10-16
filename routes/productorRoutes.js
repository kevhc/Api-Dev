// routes/productorRoutes.js
const express = require("express");
const multer = require("multer");
const productorController = require("../controllers/productorController");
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
   🚀 CRUD DE PRODUCTORES
--------------------------------------------------- */
// ✅ Crear
router.post(
  "/",
  authMiddleware(permisos.productores.create),
  upload.fields([
    { name: "foto", maxCount: 1 },
    { name: "fotodni", maxCount: 1 },
    { name: "fotofirma", maxCount: 1 },
  ]),
  productorController.crearProductor
);

// ✅ Actualizar
router.patch(
  "/:id",
  authMiddleware(permisos.productores.update),
  upload.fields([
    { name: "foto", maxCount: 1 },
    { name: "fotodni", maxCount: 1 },
    { name: "fotofirma", maxCount: 1 },
  ]),
  productorController.actualizarProductor
);

// ✅ Eliminar
router.delete(
  "/:id",
  authMiddleware(permisos.productores.delete),
  productorController.eliminarProductor
);

/* ---------------------------------------------------
   🔍 LECTURA
--------------------------------------------------- */
// ✅ Listar todos
router.get(
  "/",
  authMiddleware(permisos.productores.read),
  productorController.obtenerProductores
);
router.get(
  "/dni/:dni",
  authMiddleware,
  productorController.obtenerProductorPorDni
);

// ✅ Obtener por ID
router.get(
  "/:id",
  authMiddleware(permisos.productores.read),
  productorController.obtenerProductorPorId
);

/* ---------------------------------------------------
   📊 INFORMES Y ESTADÍSTICAS
--------------------------------------------------- */
router.get(
  "/info/total",
  authMiddleware(permisos.productores.read),
  productorController.obtenerTotalProductores
);

module.exports = router;
