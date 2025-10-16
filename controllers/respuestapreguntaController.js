const { isValidObjectId } = require("mongoose");
const RespuestaPregunta = require("../models/RespuestaPregunta");
const { ok, error } = require("../utils/respuesta");
const { sanitize } = require("../utils/sanitize");
const { isSuperAdmin, isAdmin, isUser } = require("../utils/roles");

/* ============================================================
   🚀 CREAR RESPUESTA PREGUNTA (todos los roles)
============================================================ */
exports.crearRespuestaPregunta = async (req, res) => {
  try {
    const {
      uuid,
      id_formulario,
      id_pregunta,
      opcion,
      observacion,
      estado = 1,
      sincronizado = true,
    } = req.body;

    let id_empresa = req.id_empresa;
    if (isSuperAdmin(req.usuarioRol) && req.body.id_empresa)
      id_empresa = req.body.id_empresa;

    if (!uuid || !id_formulario || !id_pregunta || !opcion)
      return error(res, "⚠️ Campos obligatorios incompletos", 400);

    if (!isValidObjectId(id_formulario) || !isValidObjectId(id_pregunta))
      return error(res, "⚠️ IDs inválidos", 400);

    // 🔍 Verificar duplicado existente
    const duplicado = await RespuestaPregunta.findOne({
      id_empresa,
      id_formulario,
      id_pregunta,
    });

    if (duplicado) {
      // 🔄 En lugar de devolver error → actualizar automáticamente
      duplicado.opcion = opcion;
      duplicado.observacion = observacion ?? duplicado.observacion ?? "";
      duplicado.estado = estado;
      duplicado.sincronizado = sincronizado;
      duplicado.syncStatus = sincronizado ? 1 : 0;
      duplicado.fecha_sync = sincronizado ? new Date() : null;

      const actualizada = await duplicado.save();
      return ok(
        res,
        "🔄 Respuesta existente actualizada correctamente",
        sanitize(actualizada)
      );
    }

    // 🆕 Si no existe, crear normalmente
    const nueva = await RespuestaPregunta.create({
      uuid,
      id_empresa,
      id_formulario,
      id_pregunta,
      opcion,
      observacion: observacion ?? "",
      estado,
      sincronizado,
      syncStatus: sincronizado ? 1 : 0,
      fecha_sync: sincronizado ? new Date() : null,
    });

    return ok(
      res,
      "✅ Respuesta registrada correctamente",
      sanitize(nueva),
      201
    );
  } catch (err) {
    console.error("❌ [RespuestaPreguntaController] Error en crear:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   ✏️ ACTUALIZAR RESPUESTA PREGUNTA
============================================================ */
exports.actualizarRespuestaPreguntaPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const { opcion, observacion, estado, sincronizado = true } = req.body;

    // 🧩 Buscar por _id o por uuid (soporte offline)
    const filtroBase = {
      $or: [{ _id: id }, { uuid: id }],
    };

    // 🔒 Filtrado por empresa según rol
    const filtro = isSuperAdmin(req.usuarioRol)
      ? filtroBase
      : { ...filtroBase, id_empresa: req.id_empresa };

    // 🧠 Buscar la respuesta
    const respuesta = await RespuestaPregunta.findOne(filtro);
    if (!respuesta)
      return error(res, "⚠️ Respuesta no encontrada o sin permisos", 404);

    // ✏️ Actualizar campos
    if (opcion !== undefined) respuesta.opcion = opcion;
    if (observacion !== undefined) respuesta.observacion = observacion;
    if (estado !== undefined) respuesta.estado = estado;

    respuesta.sincronizado = sincronizado;
    respuesta.syncStatus = sincronizado ? 1 : 0;
    respuesta.fecha_sync = sincronizado ? new Date() : null;

    const actualizada = await respuesta.save();

    return ok(
      res,
      "✏️ Respuesta actualizada correctamente",
      sanitize(actualizada)
    );
  } catch (err) {
    console.error(
      "❌ [RespuestaPreguntaController] Error en actualizarRespuestaPreguntaPorId:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🗑️ ELIMINAR RESPUESTA PREGUNTA
   - SuperAdmin → Hard delete
   - Admin → Soft delete
============================================================ */
exports.eliminarRespuestaPreguntaPorId = async (req, res) => {
  try {
    if (isUser(req.usuarioRol))
      return error(res, "⛔ No tienes permiso para eliminar respuestas", 403);

    const { id } = req.params;
    if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const respuesta = await RespuestaPregunta.findOne(filtro);
    if (!respuesta) return error(res, "⚠️ Respuesta no encontrada", 404);

    if (isSuperAdmin(req.usuarioRol)) {
      await RespuestaPregunta.deleteOne({ _id: id });
      return ok(res, "✅ Respuesta eliminada permanentemente");
    }

    // 🟠 Soft delete
    respuesta.estado = 0;
    respuesta.sincronizado = false;
    respuesta.syncStatus = 0;
    respuesta.fecha_sync = null;
    respuesta.deletedAt = new Date();
    respuesta.deletedBy = req.usuarioId || null;
    await respuesta.save();

    return ok(res, "📌 Respuesta desactivada correctamente");
  } catch (err) {
    console.error(
      "❌ [RespuestaPreguntaController] Error en eliminarRespuestaPreguntaPorId:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📋 LISTAR TODAS LAS RESPUESTAS
============================================================ */
exports.obtenerRespuestasPreguntas = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const filtro = {};

    if (!isSuperAdmin(req.usuarioRol)) {
      filtro.id_empresa = req.id_empresa;
      filtro.estado = 1;
    }

    const items = await RespuestaPregunta.find(filtro)
      .sort({ createdAt: -1 })
      .skip((+page - 1) * +limit)
      .limit(+limit)
      .populate("id_formulario", "codigo")
      .populate("id_pregunta", "pregunta")
      .lean();

    const total = await RespuestaPregunta.countDocuments(filtro);

    return ok(res, "📋 Lista de respuestas obtenida correctamente", {
      total,
      items: items.map(sanitize),
    });
  } catch (err) {
    console.error(
      "❌ [RespuestaPreguntaController] Error en obtenerRespuestasPreguntas:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🔍 OBTENER POR ID
============================================================ */
exports.obtenerRespuestaPreguntaPorId = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const respuesta = await RespuestaPregunta.findOne(filtro)
      .populate("id_formulario", "codigo")
      .populate("id_pregunta", "pregunta")
      .lean();

    if (!respuesta) return error(res, "⚠️ Respuesta no encontrada", 404);

    return ok(res, "✅ Respuesta encontrada", sanitize(respuesta));
  } catch (err) {
    console.error(
      "❌ [RespuestaPreguntaController] Error en obtenerRespuestaPreguntaPorId:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📄 LISTAR POR FORMULARIO
============================================================ */
exports.obtenerRespuestasPorFormulario = async (req, res) => {
  try {
    const { idFormulario } = req.params;
    if (!isValidObjectId(idFormulario))
      return error(res, "⚠️ ID de formulario inválido", 400);

    const filtro = isSuperAdmin(req.usuarioRol)
      ? { id_formulario: idFormulario }
      : { id_formulario: idFormulario, id_empresa: req.id_empresa };

    const respuestas = await RespuestaPregunta.find(filtro)
      .populate("id_pregunta", "pregunta")
      .lean();

    return ok(res, "✅ Respuestas del formulario obtenidas", {
      total: respuestas.length,
      items: respuestas.map(sanitize),
    });
  } catch (err) {
    console.error(
      "❌ [RespuestaPreguntaController] Error en obtenerRespuestasPorFormulario:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📊 RESUMEN POR FORMULARIO
============================================================ */
/* ============================================================
   📊 RESUMEN POR FORMULARIO (mejorado con logs y fallback)
============================================================ */
exports.obtenerResumenEvaluacion = async (req, res) => {
  try {
    const { idFormulario } = req.params;
    if (!isValidObjectId(idFormulario))
      return error(res, "⚠️ ID de formulario inválido", 400);

    console.log("📋 ID Formulario recibido:", idFormulario);
    console.log("🏢 ID Empresa del token:", req.id_empresa);

    // 🔍 Filtrado
    let filtro = { id_formulario: idFormulario };
    if (!isSuperAdmin(req.usuarioRol)) {
      filtro.id_empresa = req.id_empresa;
    }

    console.log("🧩 Filtro aplicado:", filtro);

    let respuestas = await RespuestaPregunta.find(filtro).lean();

    // 🟠 Si no hay resultados y el rol es Admin → intenta sin filtro empresa
    if (!respuestas.length && !isSuperAdmin(req.usuarioRol)) {
      console.warn("⚠️ Sin resultados con filtro empresa, usando fallback...");
      respuestas = await RespuestaPregunta.find({
        id_formulario: idFormulario,
      }).lean();
    }

    console.log("📊 Respuestas encontradas:", respuestas.length);

    const resumen = { siCumple: 0, noCumple: 0, noAplica: 0, total: 0 };

    respuestas.forEach(({ opcion }) => {
      const op = opcion?.trim()?.toLowerCase();
      if (op === "sí cumple" || op === "si cumple") resumen.siCumple++;
      else if (op === "no cumple") resumen.noCumple++;
      else if (op === "no aplica") resumen.noAplica++;
    });

    resumen.total = respuestas.length;
    const pct = (n) =>
      resumen.total ? ((n / resumen.total) * 100).toFixed(2) + "%" : "0%";

    const resultado = {
      ...resumen,
      porcentajeSi: pct(resumen.siCumple),
      porcentajeNo: pct(resumen.noCumple),
      porcentajeNoAplica: pct(resumen.noAplica),
    };

    console.log("✅ Resultado resumen:", resultado);

    return ok(res, "📊 Resumen de evaluación obtenido", resultado);
  } catch (err) {
    console.error(
      "❌ [RespuestaPreguntaController] Error en obtenerResumenEvaluacion:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📈 RESUMEN GLOBAL (Totales por opción)
============================================================ */
exports.obtenerTotalPorOpciones = async (req, res) => {
  try {
    const filtro = {};
    if (!isSuperAdmin(req.usuarioRol)) {
      filtro.id_empresa = req.id_empresa;
      filtro.estado = 1;
    }

    const resultados = await RespuestaPregunta.aggregate([
      { $match: filtro },
      { $group: { _id: "$opcion", conteo: { $sum: 1 } } },
      { $project: { opcion: "$_id", conteo: 1, _id: 0 } },
    ]);

    return ok(res, "📈 Totales por opciones obtenidos", resultados);
  } catch (err) {
    console.error(
      "❌ [RespuestaPreguntaController] Error en obtenerTotalPorOpciones:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};
