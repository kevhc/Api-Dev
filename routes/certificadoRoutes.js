// routes/certificadoRoutes.js
const express = require("express");
const multer = require("multer");
const certificadoController = require("../controllers/certificadoController");
const authMiddleware = require("../middlewares/authMiddleware");
const permisos = require("../Config/rolesConfig");

const router = express.Router();

/* ---------------------------------------------------
   ⚙️ CONFIGURACIÓN DE MULTER (solo PDFs)
--------------------------------------------------- */
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const validMime = ["application/pdf", "application/octet-stream"];
    if (validMime.includes(file.mimetype)) cb(null, true);
    else cb(new Error("❌ Solo se permiten archivos PDF"), false);
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

/* ---------------------------------------------------
   🚀 CRUD DE CERTIFICADOS
--------------------------------------------------- */
// ✅ Crear
router.post(
  "/",
  authMiddleware(permisos.certificados.create),
  upload.single("pdfUrl"),
  certificadoController.crearCertificado
);

// ✅ Actualizar
router.patch(
  "/:id",
  authMiddleware(permisos.certificados.update),
  upload.single("pdfUrl"),
  certificadoController.actualizarCertificado
);

// ✅ Eliminar
router.delete(
  "/:id",
  authMiddleware(permisos.certificados.delete),
  certificadoController.eliminarCertificado
);

/* ---------------------------------------------------
   🔍 LECTURA
--------------------------------------------------- */
// ✅ Listar todos
router.get(
  "/",
  authMiddleware(permisos.certificados.read),
  certificadoController.obtenerCertificados
);

// ✅ Obtener por ID
router.get(
  "/:id",
  authMiddleware(permisos.certificados.read),
  certificadoController.obtenerCertificadoPorId
);

/* ---------------------------------------------------
   📊 INFORMES Y ESTADÍSTICAS
--------------------------------------------------- */
router.get(
  "/info/total",
  authMiddleware(permisos.certificados.read),
  certificadoController.obtenerTotalCertificados
);

router.get(
  "/info/resumen",
  authMiddleware(permisos.certificados.read),
  certificadoController.obtenerResumenCertificados
);

module.exports = router;
