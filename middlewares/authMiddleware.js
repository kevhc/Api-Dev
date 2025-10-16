const jwt = require("jsonwebtoken");
const { jwtSecret } = require("../config/jwt");
const User = require("../models/Usuario");
const Empresa = require("../models/Empresa");

const authMiddleware = (roles = []) => {
  return async (req, res, next) => {
    try {
      // 1) Leer token
      const authHeader =
        req.header("authorization") || req.header("Authorization");
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res
          .status(401)
          .json({ message: "No autorizado: token faltante" });
      }
      const token = authHeader.split(" ")[1];

      // 2) Verificar JWT
      const decoded = jwt.verify(token, jwtSecret);

      // 3) Validar payload
      if (!decoded.id || !decoded.uuid || decoded.rol === undefined) {
        return res.status(401).json({ message: "Token incompleto o inválido" });
      }

      // ⚡ Empresa por defecto del token
      let empresaId = decoded.id_empresa || null;

      // 4) Solo Super Admin puede cambiar empresa con X-Empresa-Id
      const headerEmpresa = req.header("x-empresa-id");
      if (headerEmpresa) {
        if (decoded.rol !== 2) {
          return res
            .status(403)
            .json({ message: "Solo el Super Admin puede cambiar de empresa" });
        }
        const empresaHeader = await Empresa.findById(headerEmpresa).lean();
        if (!empresaHeader) {
          return res.status(400).json({ message: "Empresa no válida" });
        }
        if (!empresaHeader.estado) {
          return res
            .status(403)
            .json({ message: "La empresa seleccionada está inactiva" });
        }
        empresaId = headerEmpresa;
      }

      // 5) Validar empresa (excepto si es Super Admin)
      if (decoded.rol !== 2) {
        const empresa = await Empresa.findById(empresaId)
          .select("_id estado")
          .lean();
        if (!empresa || !empresa.estado) {
          return res
            .status(403)
            .json({ message: "La empresa asociada no existe o está inactiva" });
        }
      }

      // 6) Verificar rol si la ruta lo requiere
      if (roles.length && !roles.includes(decoded.rol)) {
        return res
          .status(403)
          .json({ message: "Permiso denegado: rol insuficiente" });
      }

      // 7) Adjuntar datos al request
      req.usuarioId = decoded.id;
      req.usuarioRol = decoded.rol;
      req.id_empresa = empresaId;
      req.usuarioUUID = decoded.uuid;
      req.usuario = decoded;

      // 8) Actualizar última conexión en background
      User.findByIdAndUpdate(decoded.id, { ultima_conexion: new Date() }).catch(
        () => {}
      );

      next();
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return res
          .status(401)
          .json({ message: "Token expirado. Inicia sesión nuevamente." });
      }
      return res.status(401).json({ message: "Token no válido" });
    }
  };
};

module.exports = authMiddleware;
