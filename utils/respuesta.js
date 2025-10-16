// utils/respuesta.js

/**
 * ✅ Respuesta exitosa estándar (compatible con Flutter y otros clientes)
 * @param {object} res - Objeto response de Express
 * @param {string} mensaje - Mensaje de éxito
 * @param {object|null} data - Datos opcionales a devolver
 * @param {number} code - Código HTTP (por defecto 200)
 */
exports.ok = (res, mensaje, data = null, code = 200) => {
  const response = {
    success: true,
    message: mensaje, // 🔹 Inglés
    mensaje, // 🔹 Español (para logs o frontend)
  };

  if (data !== null && data !== undefined) {
    response.data = data;
  }

  return res.status(code).json(response);
};

/**
 * ❌ Respuesta de error estándar (compatible con Flutter y otros clientes)
 * @param {object} res - Objeto response de Express
 * @param {string} mensaje - Mensaje de error
 * @param {number} code - Código HTTP (por defecto 500)
 */
exports.error = (res, mensaje = "Error interno del servidor", code = 500) => {
  return res.status(code).json({
    success: false,
    message: mensaje,
    mensaje, // doble clave para compatibilidad
  });
};
