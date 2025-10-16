// utils/sanitize.js
exports.sanitize = (data, ocultar = []) => {
  try {
    if (!Array.isArray(ocultar)) ocultar = [];

    // 🔹 Función auxiliar que convierte a objeto plano
    const toPlainObject = (obj) => {
      if (!obj) return obj;

      // Si es un documento de Mongoose
      if (obj.toObject) obj = obj.toObject();
      if (obj.toJSON) obj = obj.toJSON();

      // Quitar campos internos innecesarios
      const copia = { ...obj };
      delete copia.__v;

      // Quitar campos sensibles opcionales
      ocultar.forEach((campo) => delete copia[campo]);

      return copia;
    };

    // Si es arreglo
    if (Array.isArray(data)) {
      return data.map((item) => toPlainObject(item));
    }

    // Si es objeto individual
    if (data && typeof data === "object") {
      return toPlainObject(data);
    }

    // Cualquier otro tipo (string, null, undefined)
    return data;
  } catch (err) {
    console.error("❌ Error en sanitize:", err.message);
    return data;
  }
};
