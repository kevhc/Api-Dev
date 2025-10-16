const { isValidObjectId } = require("mongoose");
const Certificado = require("../models/Certificado");
const Formulario = require("../models/Formulario");
const {
  procesarPDFBuffer,
  eliminarArchivo,
} = require("../utils/manejoArchivos");
const { ok, error } = require("../utils/respuesta");
const { sanitize } = require("../utils/sanitize");
const { isSuperAdmin, isAdmin, isUser } = require("../utils/roles");

/* ============================================================
   🚀 CREAR CERTIFICADO
============================================================ */
exports.crearCertificado = async (req, res) => {
  if (isUser(req.usuarioRol))
    return error(res, "⛔ No autorizado para crear certificados", 403);

  try {
    const { uuid, certificado, estado, sincronizado = true } = req.body;

    // 🔹 Asignación empresa
    let id_empresa = req.id_empresa;
    if (isSuperAdmin(req.usuarioRol) && req.body.id_empresa) {
      id_empresa = req.body.id_empresa;
    }

    // 🔹 Validar campos obligatorios
    if (!uuid || !certificado || !id_empresa)
      return error(res, "⚠️ Campos obligatorios incompletos", 400);

    // 🔍 Validar duplicados (uuid o nombre dentro de la empresa)
    const duplicado = await Certificado.findOne({
      $or: [{ uuid }, { certificado }],
      id_empresa,
    }).lean();
    if (duplicado)
      return error(res, "⚠️ UUID o nombre de certificado duplicado", 409);

    // 📄 Procesar PDF si existe
    let pdfRuta = null;
    if (req.file)
      pdfRuta = await procesarPDFBuffer(
        req.file,
        "uploads/certificados/",
        "certificado"
      );

    // 🧩 Crear registro
    const nuevo = await Certificado.create({
      uuid,
      certificado,
      estado: estado !== undefined ? estado : 1,
      pdfUrl: pdfRuta,
      id_empresa,
      sincronizado,
      syncStatus: sincronizado ? 1 : 0,
      fecha_sync: sincronizado ? new Date() : null,
    });

    return ok(res, "✅ Certificado creado correctamente", sanitize(nuevo), 201);
  } catch (err) {
    console.error("❌ [CertificadoController] Error en crearCertificado:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   ✏️ ACTUALIZAR CERTIFICADO
============================================================ */
exports.actualizarCertificado = async (req, res) => {
  if (isUser(req.usuarioRol))
    return error(res, "⛔ No autorizado para actualizar certificados", 403);

  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const cert = await Certificado.findOne(filtro);
    if (!cert) return error(res, "⚠️ Certificado no encontrado", 404);

    const { certificado, estado, sincronizado = true } = req.body;

    // 🔍 Validar duplicado al actualizar
    if (certificado && certificado !== cert.certificado) {
      const duplicado = await Certificado.findOne({
        certificado,
        id_empresa: cert.id_empresa,
        _id: { $ne: id },
      }).lean();
      if (duplicado)
        return error(res, "⚠️ Nombre de certificado duplicado", 409);
      cert.certificado = certificado;
    }

    // 📄 Actualizar PDF
    if (req.file) {
      if (cert.pdfUrl) await eliminarArchivo(cert.pdfUrl).catch(() => {});
      cert.pdfUrl = await procesarPDFBuffer(
        req.file,
        "uploads/certificados/",
        "certificado"
      );
    }

    if (estado !== undefined) cert.estado = estado;

    // 🔁 Sincronización
    cert.sincronizado = sincronizado;
    cert.syncStatus = sincronizado ? 1 : 0;
    cert.fecha_sync = sincronizado ? new Date() : null;

    const actualizado = await cert.save();
    return ok(
      res,
      "✏️ Certificado actualizado correctamente",
      sanitize(actualizado)
    );
  } catch (err) {
    console.error(
      "❌ [CertificadoController] Error en actualizarCertificado:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🗑️ ELIMINAR CERTIFICADO
   - SuperAdmin → Hard delete
   - Admin → Soft delete
============================================================ */
exports.eliminarCertificado = async (req, res) => {
  if (isUser(req.usuarioRol))
    return error(res, "⛔ No autorizado para eliminar certificados", 403);

  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const cert = await Certificado.findOne(filtro);
    if (!cert) return error(res, "⚠️ Certificado no encontrado", 404);

    if (isSuperAdmin(req.usuarioRol)) {
      // 🔥 Hard delete
      if (cert.pdfUrl) await eliminarArchivo(cert.pdfUrl).catch(() => {});
      await Certificado.deleteOne({ _id: id });

      // 🧩 Quitar referencia en formularios
      await Formulario.updateMany(
        { id_empresa: cert.id_empresa, id_certificados: cert._id },
        { $pull: { id_certificados: cert._id } }
      );

      return ok(res, "✅ Certificado eliminado permanentemente");
    } else {
      // 🟠 Soft delete
      cert.estado = 0;
      cert.syncStatus = 0;
      cert.sincronizado = false;
      cert.fecha_sync = null;
      cert.deletedAt = new Date();
      cert.deletedBy = req.usuarioId || null;
      await cert.save();

      return ok(
        res,
        "📌 Certificado desactivado correctamente (pendiente de sincronizar)"
      );
    }
  } catch (err) {
    console.error(
      "❌ [CertificadoController] Error en eliminarCertificado:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📋 LISTAR CERTIFICADOS
============================================================ */
exports.obtenerCertificados = async (req, res) => {
  try {
    const { page = 1, limit = 50, q = "" } = req.query;

    const filtro = {};
    if (!isSuperAdmin(req.usuarioRol)) {
      filtro.id_empresa = req.id_empresa;
      filtro.estado = 1;
    }

    if (q) filtro.certificado = { $regex: q, $options: "i" };

    const items = await Certificado.find(filtro)
      .sort({ createdAt: -1 })
      .skip((+page - 1) * +limit)
      .limit(+limit)
      .lean();

    const total = await Certificado.countDocuments(filtro);
    return ok(res, "📋 Lista de certificados obtenida", {
      total,
      items: items.map(sanitize),
    });
  } catch (err) {
    console.error(
      "❌ [CertificadoController] Error en obtenerCertificados:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🔍 OBTENER CERTIFICADO POR ID
============================================================ */
exports.obtenerCertificadoPorId = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const cert = await Certificado.findOne(filtro).lean();
    if (!cert) return error(res, "⚠️ Certificado no encontrado", 404);

    return ok(res, "🏆 Certificado encontrado", sanitize(cert));
  } catch (err) {
    console.error(
      "❌ [CertificadoController] Error en obtenerCertificadoPorId:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📊 TOTAL CERTIFICADOS
============================================================ */
exports.obtenerTotalCertificados = async (req, res) => {
  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? {}
      : { id_empresa: req.id_empresa };
    const total = await Certificado.countDocuments(filtro);
    return ok(res, "📊 Total de certificados", { total });
  } catch (err) {
    console.error(
      "❌ [CertificadoController] Error en obtenerTotalCertificados:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📈 RESUMEN CERTIFICADOS (activos/inactivos)
============================================================ */
exports.obtenerResumenCertificados = async (req, res) => {
  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? {}
      : { id_empresa: req.id_empresa };

    const [activos, inactivos] = await Promise.all([
      Certificado.countDocuments({ ...filtro, estado: 1 }),
      Certificado.countDocuments({ ...filtro, estado: 0 }),
    ]);

    return ok(res, "📈 Resumen de certificados", { activos, inactivos });
  } catch (err) {
    console.error(
      "❌ [CertificadoController] Error en obtenerResumenCertificados:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};
