const express = require("express");
const multer = require("multer");
const authController = require("../controllers/authController");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

// ⚡ Multer (reservado por si en el futuro quieres fotos en solicitudes)
// ⚡ Multer con memoryStorage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Solo se permiten imágenes válidas"), false);
  },
  limits: { fileSize: 20 * 1024 * 1024 },
});
/* ---------------------------------------------------
   🚀 REGISTRO DE SOLICITUDES (Público)
   --------------------------------------------------- */
// Un usuario cualquiera puede enviar su solicitud de registro
router.post("/solicitudes/crear", authController.crearSolicitud);

/* ---------------------------------------------------
   🚀 MANEJO DE SOLICITUDES (Solo Super Admin rol=2)
   --------------------------------------------------- */
router.get(
  "/solicitudes",
  authMiddleware([2]),
  authController.obtenerSolicitudes
);

router.post(
  "/solicitudes/aprobar",
  authMiddleware([2]),
  authController.aprobarSolicitud
);

router.post(
  "/solicitudes/rechazar",
  authMiddleware([2]),
  authController.rechazarSolicitud
);

/* ---------------------------------------------------
   🚀 LOGIN (Todos los usuarios activos)
   --------------------------------------------------- */
router.post("/login", authController.loginUsuario);

/* ---------------------------------------------------
   🚀 DEVICE TOKENS (Notificaciones push)
   --------------------------------------------------- */
router.post(
  "/device-token",
  authMiddleware(), // cualquier usuario autenticado
  authController.registrarDeviceToken
);

router.delete(
  "/device-token",
  authMiddleware(),
  authController.eliminarDeviceToken
);

module.exports = router;
