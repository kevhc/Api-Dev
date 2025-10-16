const { isValidObjectId } = require("mongoose");
const Empresa = require("../models/Empresa");
const {
  procesarImagenBuffer,
  eliminarArchivo,
} = require("../utils/manejoArchivos");
const { ok, error } = require("../utils/respuesta");
const { sanitize } = require("../utils/sanitize");
const { isSuperAdmin, isAdmin, isUser } = require("../utils/roles");

/* ============================================================
   🚀 CREAR EMPRESA (solo SuperAdmin)
============================================================ */
exports.crearEmpresa = async (req, res) => {
  if (!isSuperAdmin(req.usuarioRol))
    return error(res, "⛔ No autorizado para crear empresas", 403);

  try {
    const {
      uuid,
      ruc,
      razon_social,
      direccion,
      telefono,
      estado,
      sincronizado = true,
    } = req.body;

    if (!uuid || !ruc || !razon_social)
      return error(res, "⚠️ Campos obligatorios incompletos", 400);

    // 🔍 Validar duplicado (uuid, ruc o razón social)
    const duplicado = await Empresa.findOne({
      $or: [{ uuid }, { ruc }, { razon_social }],
    }).lean();
    if (duplicado)
      return error(res, "⚠️ UUID, RUC o razón social duplicada", 409);

    // 🖼️ Procesar logo
    let logo = null;
    if (req.file)
      logo = await procesarImagenBuffer(req.file, "uploads/empresa/", "logo");

    // 🧩 Crear empresa
    const nueva = await Empresa.create({
      uuid,
      ruc,
      razon_social,
      direccion,
      telefono,
      logo,
      estado: estado !== undefined ? estado : 1,
      sincronizado,
      syncStatus: sincronizado ? 1 : 0,
      fecha_sync: sincronizado ? new Date() : null,
    });

    return ok(res, "✅ Empresa creada correctamente", sanitize(nueva), 201);
  } catch (err) {
    console.error("❌ [EmpresaController] Error en crearEmpresa:", err);
    if (req.file) await eliminarArchivo(req.file.path).catch(() => {});
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   ✏️ ACTUALIZAR EMPRESA (solo SuperAdmin)
============================================================ */

exports.actualizarEmpresa = async (req, res) => {
  console.log("📩 PUT /empresas/:id recibido");
  console.log("🧩 ID recibido:", req.params.id);
  console.log("👤 Rol:", req.usuarioRol);

  if (!isSuperAdmin(req.usuarioRol))
    return error(res, "⛔ No autorizado para actualizar empresas", 403);

  const { id } = req.params;
  if (!isValidObjectId(id)) {
    console.log("⚠️ ID inválido de Mongo:", id);
    return error(res, "⚠️ ID inválido", 400);
  }

  try {
    const { sincronizado = true, ...otros } = req.body;

    const empresa = await Empresa.findById(id);
    if (!empresa) {
      console.log("❌ Empresa no encontrada con ID:", id);
      return error(res, "⚠️ Empresa no encontrada", 404);
    }

    console.log("✅ Empresa encontrada:", empresa.razon_social);

    // 🔍 Validar duplicados
    if (otros.ruc && otros.ruc !== empresa.ruc) {
      const duplicado = await Empresa.findOne({ ruc: otros.ruc }).lean();
      if (duplicado) return error(res, "⚠️ RUC ya registrado", 409);
      empresa.ruc = otros.ruc;
    }

    if (otros.razon_social && otros.razon_social !== empresa.razon_social) {
      const duplicado = await Empresa.findOne({
        razon_social: otros.razon_social,
      }).lean();
      if (duplicado) return error(res, "⚠️ Razón social ya registrada", 409);
      empresa.razon_social = otros.razon_social;
    }

    // 🖼️ Reemplazar logo si llega archivo
    if (req.file) {
      if (empresa.logo) await eliminarArchivo(empresa.logo).catch(() => {});
      empresa.logo = await procesarImagenBuffer(
        req.file,
        "uploads/empresa/",
        "logo"
      );
    }

    // 🧩 Actualizar campos
    Object.entries(otros).forEach(([key, value]) => {
      if (value !== undefined) empresa[key] = value;
    });

    // 🔁 Sincronización
    empresa.sincronizado = sincronizado;
    empresa.syncStatus = sincronizado ? 1 : 0;
    empresa.fecha_sync = sincronizado ? new Date() : null;

    const actualizado = await empresa.save();
    console.log("✅ Empresa actualizada correctamente:", actualizado._id);
    return ok(
      res,
      "✏️ Empresa actualizada correctamente",
      sanitize(actualizado)
    );
  } catch (err) {
    console.error("❌ [EmpresaController] Error en actualizarEmpresa:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🗑️ ELIMINAR EMPRESA
   - SuperAdmin → Hard delete
   - Admin → Soft delete
============================================================ */
exports.eliminarEmpresa = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const empresa = await Empresa.findById(id);
    if (!empresa) return error(res, "⚠️ Empresa no encontrada", 404);

    if (isSuperAdmin(req.usuarioRol)) {
      // 🔥 Hard delete
      if (empresa.logo) await eliminarArchivo(empresa.logo).catch(() => {});
      await Empresa.deleteOne({ _id: id });
      return ok(res, "✅ Empresa eliminada permanentemente");
    } else {
      // 🟠 Soft delete
      empresa.estado = 0;
      empresa.syncStatus = 0;
      empresa.sincronizado = false;
      empresa.fecha_sync = null;
      empresa.deletedAt = new Date();
      empresa.deletedBy = req.usuarioId || null;
      await empresa.save();
      return ok(
        res,
        "📌 Empresa desactivada correctamente (pendiente de sincronizar)"
      );
    }
  } catch (err) {
    console.error("❌ [EmpresaController] Error en eliminarEmpresa:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🔄 REACTIVAR EMPRESA
============================================================ */
exports.reactivarEmpresa = async (req, res) => {
  try {
    const empresa = await Empresa.findById(req.params.id);
    if (!empresa) return error(res, "⚠️ Empresa no encontrada", 404);

    empresa.estado = 1;
    empresa.syncStatus = 0;
    empresa.fecha_sync = null;
    await empresa.save();

    return ok(res, "🔄 Empresa reactivada correctamente", sanitize(empresa));
  } catch (err) {
    console.error("❌ [EmpresaController] Error en reactivarEmpresa:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📋 LISTAR EMPRESAS
============================================================ */
exports.obtenerEmpresas = async (req, res) => {
  try {
    const filtro = {};
    if (!isSuperAdmin(req.usuarioRol)) filtro._id = req.id_empresa;

    const empresas = await Empresa.find(filtro).sort({ createdAt: -1 }).lean();
    return ok(res, "📋 Lista de empresas obtenida", empresas.map(sanitize));
  } catch (err) {
    console.error("❌ [EmpresaController] Error en obtenerEmpresas:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🔍 OBTENER EMPRESA POR ID
============================================================ */
exports.obtenerEmpresaPorId = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const empresa = await Empresa.findById(id).lean();
    if (!empresa) return error(res, "⚠️ Empresa no encontrada", 404);

    if (
      !isSuperAdmin(req.usuarioRol) &&
      empresa._id.toString() !== req.id_empresa
    )
      return error(res, "⛔ No autorizado para acceder a esta empresa", 403);

    return ok(res, "🏢 Empresa encontrada", sanitize(empresa));
  } catch (err) {
    console.error("❌ [EmpresaController] Error en obtenerEmpresaPorId:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   👔 OBTENER MI EMPRESA (Admin / Usuario)
============================================================ */
exports.obtenerMiEmpresa = async (req, res) => {
  try {
    if (!req.id_empresa)
      return error(res, "El token no contiene una empresa válida", 400);

    const empresa = await Empresa.findById(req.id_empresa).lean();
    if (!empresa) return error(res, "Empresa no encontrada", 404);

    if (empresa.estado === 0)
      return error(res, "Esta empresa está desactivada o eliminada", 403);

    return ok(res, "✅ Empresa obtenida correctamente", sanitize(empresa));
  } catch (err) {
    console.error("❌ [EmpresaController] Error en obtenerMiEmpresa:", err);
    return error(res, "Error interno del servidor", 500);
  }
};
