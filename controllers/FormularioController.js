const { isValidObjectId } = require("mongoose");
const Formulario = require("../models/Formulario");
const Productor = require("../models/Productor");
const Certificado = require("../models/Certificado");
const Parcela = require("../models/Parcela");
const RespuestaPregunta = require("../models/RespuestaPregunta");

const { ok, error } = require("../utils/respuesta");
const { sanitize } = require("../utils/sanitize");
const { isSuperAdmin, isAdmin, isUser } = require("../utils/roles");

/* ============================================================
   🚀 CREAR FORMULARIO (todos los roles)
============================================================ */
exports.crearFormulario = async (req, res) => {
  try {
    const {
      uuid,
      codigo,
      id_productor,
      id_certificados = [],
      id_parcelas = [],
      syncStatus = 1,
    } = req.body;

    // 🔹 Determinar empresa
    let id_empresa = req.id_empresa;
    if (isSuperAdmin(req.usuarioRol) && req.body.id_empresa)
      id_empresa = req.body.id_empresa;

    // 🔹 Validación básica
    if (
      !uuid ||
      !codigo ||
      !id_productor ||
      !id_certificados.length ||
      !id_parcelas.length
    )
      return error(res, "⚠️ Campos obligatorios incompletos", 400);

    // 🔹 Validar duplicado
    const duplicado = await Formulario.findOne({ id_empresa, codigo }).lean();
    if (duplicado)
      return error(res, "⚠️ Código ya registrado para esta empresa", 409);

    // 🔹 Validar productor
    const productor = await Productor.findOne({
      _id: id_productor,
      id_empresa,
    }).lean();
    if (!productor) return error(res, "❌ Productor no válido", 404);

    // 🔹 Validar certificados
    const certCount = await Certificado.countDocuments({
      _id: { $in: id_certificados },
      id_empresa,
    });
    if (certCount !== id_certificados.length)
      return error(res, "❌ Certificados inválidos", 404);

    // 🔹 Validar parcelas
    const parcCount = await Parcela.countDocuments({
      _id: { $in: id_parcelas },
      id_empresa,
    });
    if (parcCount !== id_parcelas.length)
      return error(res, "❌ Parcelas inválidas", 404);

    // 🧱 Crear formulario
    const nuevo = await Formulario.create({
      uuid,
      id_empresa,
      codigo,
      id_productor,
      id_certificados,
      id_parcelas,
      fecha: new Date(),
      estado: 1,
      id_usuario: req.usuarioId,
      syncStatus,
      sincronizado: syncStatus === 1,
      fecha_sync: syncStatus === 1 ? new Date() : null,
    });

    return ok(res, "✅ Formulario creado correctamente", sanitize(nuevo), 201);
  } catch (err) {
    console.error("❌ [FormularioController] Error en crearFormulario:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   ✏️ ACTUALIZAR FORMULARIO (todos los roles)
============================================================ */
exports.actualizarFormulario = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const form = await Formulario.findOne(filtro);
    if (!form) return error(res, "⚠️ Formulario no encontrado", 404);

    const {
      codigo,
      id_productor,
      id_certificados,
      id_parcelas,
      fecha,
      estado,
      syncStatus = 1,
    } = req.body;

    // 🔹 Código duplicado
    if (codigo && codigo !== form.codigo) {
      const duplicado = await Formulario.findOne({
        id_empresa: form.id_empresa,
        codigo,
        _id: { $ne: id },
      }).lean();
      if (duplicado) return error(res, "⚠️ Código ya registrado", 409);
      form.codigo = codigo;
    }

    // 🔹 Productor válido
    if (id_productor) {
      const productor = await Productor.findOne({
        _id: id_productor,
        id_empresa: form.id_empresa,
      }).lean();
      if (!productor) return error(res, "❌ Productor no válido", 404);
      form.id_productor = id_productor;
    }

    // 🔹 Certificados válidos
    if (Array.isArray(id_certificados)) {
      const count = await Certificado.countDocuments({
        _id: { $in: id_certificados },
        id_empresa: form.id_empresa,
      });
      if (count !== id_certificados.length)
        return error(res, "❌ Certificados inválidos", 404);
      form.id_certificados = id_certificados;
    }

    // 🔹 Parcelas válidas
    if (Array.isArray(id_parcelas)) {
      const count = await Parcela.countDocuments({
        _id: { $in: id_parcelas },
        id_empresa: form.id_empresa,
      });
      if (count !== id_parcelas.length)
        return error(res, "❌ Parcelas inválidas", 404);
      form.id_parcelas = id_parcelas;
    }

    if (fecha) form.fecha = fecha;
    if (estado !== undefined) form.estado = estado;

    // 🔁 Sincronización
    form.syncStatus = syncStatus;
    form.sincronizado = syncStatus === 1;
    form.fecha_sync = syncStatus === 1 ? new Date() : null;

    const actualizado = await form.save();
    return ok(
      res,
      "✏️ Formulario actualizado correctamente",
      sanitize(actualizado)
    );
  } catch (err) {
    console.error(
      "❌ [FormularioController] Error en actualizarFormulario:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🗑️ ELIMINAR FORMULARIO (SuperAdmin → hard / Admin → soft)
============================================================ */
exports.eliminarFormulario = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const form = await Formulario.findOne(filtro);
    if (!form) return error(res, "⚠️ Formulario no encontrado", 404);

    if (isSuperAdmin(req.usuarioRol)) {
      await RespuestaPregunta.deleteMany({ id_formulario: form._id });
      await Formulario.deleteOne({ _id: form._id });
      return ok(
        res,
        "✅ Formulario eliminado permanentemente junto con sus respuestas"
      );
    }

    // 🟠 Soft delete
    form.estado = 0;
    form.syncStatus = 0;
    form.sincronizado = false;
    form.fecha_sync = null;
    form.deletedAt = new Date();
    form.deletedBy = req.usuarioId || null;
    await form.save();

    return ok(
      res,
      "📌 Formulario desactivado correctamente (respuestas mantenidas)"
    );
  } catch (err) {
    console.error(
      "❌ [FormularioController] Error en eliminarFormulario:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📋 LISTAR FORMULARIOS
============================================================ */
exports.obtenerFormularios = async (req, res) => {
  try {
    const { page = 1, limit = 50, q = "" } = req.query;
    const filtro = {};

    if (!isSuperAdmin(req.usuarioRol)) filtro.id_empresa = req.id_empresa;
    if (q) filtro.codigo = { $regex: q, $options: "i" };

    const items = await Formulario.find(filtro)
      .sort({ fecha: -1 })
      .skip((+page - 1) * +limit)
      .limit(+limit)
      .populate("id_productor", "nombre apellido dni")
      .populate("id_certificados", "certificado estado")
      .populate("id_parcelas", "finca dni ha")
      .lean();

    const total = await Formulario.countDocuments(filtro);
    return ok(res, "📄 Lista de formularios obtenida correctamente", {
      total,
      items: items.map(sanitize),
    });
  } catch (err) {
    console.error(
      "❌ [FormularioController] Error en obtenerFormularios:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🔍 OBTENER FORMULARIO POR ID
============================================================ */
exports.obtenerFormularioPorId = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const item = await Formulario.findOne(filtro)
      .populate("id_productor", "nombre apellido dni")
      .populate("id_certificados", "certificado estado")
      .populate("id_parcelas", "finca dni ha")
      .lean();

    if (!item) return error(res, "⚠️ Formulario no encontrado", 404);

    return ok(res, "✅ Formulario encontrado", sanitize(item));
  } catch (err) {
    console.error(
      "❌ [FormularioController] Error en obtenerFormularioPorId:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📊 TOTAL DE FORMULARIOS
============================================================ */
exports.obtenerTotalFormularios = async (req, res) => {
  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? {}
      : { id_empresa: req.id_empresa };

    const total = await Formulario.countDocuments(filtro);
    return ok(res, "📊 Total de formularios", { total });
  } catch (err) {
    console.error(
      "❌ [FormularioController] Error en obtenerTotalFormularios:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};
