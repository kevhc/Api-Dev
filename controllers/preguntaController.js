const { isValidObjectId } = require("mongoose");
const Pregunta = require("../models/Pregunta");
const RespuestaPregunta = require("../models/RespuestaPregunta");
const { ok, error } = require("../utils/respuesta");
const { sanitize } = require("../utils/sanitize");
const { isSuperAdmin, isAdmin, isUser } = require("../utils/roles");

/* ============================================================
   🚀 CREAR PREGUNTA (Admin / SuperAdmin)
============================================================ */
exports.crearPregunta = async (req, res) => {
  try {
    if (isUser(req.usuarioRol))
      return error(res, "⛔ No autorizado para crear preguntas", 403);

    const { uuid, pregunta, estado = 1, sincronizado = true } = req.body;

    let id_empresa = req.id_empresa;
    if (isSuperAdmin(req.usuarioRol) && req.body.id_empresa)
      id_empresa = req.body.id_empresa;

    if (!uuid || !pregunta || !id_empresa)
      return error(res, "⚠️ Campos obligatorios incompletos", 400);

    // 🔍 Duplicado
    const existe = await Pregunta.findOne({ pregunta, id_empresa }).lean();
    if (existe) return error(res, "⚠️ Pregunta duplicada en esta empresa", 409);

    // 🧱 Crear registro
    const nueva = await Pregunta.create({
      uuid,
      id_empresa,
      pregunta,
      estado,
      sincronizado,
      syncStatus: sincronizado ? 1 : 0,
      fecha_sync: sincronizado ? new Date() : null,
    });

    return ok(res, "✅ Pregunta creada correctamente", sanitize(nueva), 201);
  } catch (err) {
    console.error("❌ [PreguntaController] Error en crearPregunta:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   ✏️ ACTUALIZAR PREGUNTA (Admin / SuperAdmin)
============================================================ */
exports.actualizarPregunta = async (req, res) => {
  try {
    if (isUser(req.usuarioRol))
      return error(res, "⛔ No autorizado para actualizar preguntas", 403);

    const { id } = req.params;
    if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

    const { pregunta, estado, sincronizado = true } = req.body;

    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const existente = await Pregunta.findOne(filtro);
    if (!existente) return error(res, "⚠️ Pregunta no encontrada", 404);

    // 🔍 Duplicado
    if (pregunta && pregunta !== existente.pregunta) {
      const duplicada = await Pregunta.findOne({
        pregunta,
        id_empresa: existente.id_empresa,
        _id: { $ne: id },
      }).lean();
      if (duplicada)
        return error(res, "⚠️ Texto de pregunta ya registrado", 409);
      existente.pregunta = pregunta;
    }

    if (estado !== undefined) existente.estado = estado;
    existente.sincronizado = sincronizado;
    existente.syncStatus = sincronizado ? 1 : 0;
    existente.fecha_sync = sincronizado ? new Date() : null;

    const actualizada = await existente.save();
    return ok(
      res,
      "✏️ Pregunta actualizada correctamente",
      sanitize(actualizada)
    );
  } catch (err) {
    console.error("❌ [PreguntaController] Error en actualizarPregunta:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🗑️ ELIMINAR PREGUNTA (SuperAdmin → hard / Admin → soft)
============================================================ */
exports.eliminarPregunta = async (req, res) => {
  try {
    if (isUser(req.usuarioRol))
      return error(res, "⛔ No autorizado para eliminar preguntas", 403);

    const { id } = req.params;
    if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const pregunta = await Pregunta.findOne(filtro);
    if (!pregunta) return error(res, "⚠️ Pregunta no encontrada", 404);

    if (isSuperAdmin(req.usuarioRol)) {
      await RespuestaPregunta.deleteMany({ id_pregunta: pregunta._id });
      await Pregunta.deleteOne({ _id: pregunta._id });
      return ok(
        res,
        "✅ Pregunta eliminada permanentemente junto con sus respuestas"
      );
    }

    // 🟠 Soft delete
    pregunta.estado = 0;
    pregunta.sincronizado = false;
    pregunta.syncStatus = 0;
    pregunta.fecha_sync = null;
    pregunta.deletedAt = new Date();
    pregunta.deletedBy = req.usuarioId || null;
    await pregunta.save();

    return ok(res, "📌 Pregunta desactivada correctamente");
  } catch (err) {
    console.error("❌ [PreguntaController] Error en eliminarPregunta:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📋 LISTAR PREGUNTAS
============================================================ */
exports.obtenerPreguntas = async (req, res) => {
  try {
    const { page = 1, limit = 50, q = "" } = req.query;
    const filtro = {};

    if (!isSuperAdmin(req.usuarioRol)) filtro.estado = 1;
    if (req.id_empresa) filtro.id_empresa = req.id_empresa;
    if (q) filtro.pregunta = { $regex: q, $options: "i" };

    const items = await Pregunta.find(filtro)
      .sort({ createdAt: -1 })
      .skip((+page - 1) * +limit)
      .limit(+limit)
      .lean();

    const total = await Pregunta.countDocuments(filtro);

    return ok(res, "📋 Lista de preguntas obtenida correctamente", {
      total,
      items: items.map(sanitize),
    });
  } catch (err) {
    console.error("❌ [PreguntaController] Error en obtenerPreguntas:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🔍 OBTENER PREGUNTA POR ID
============================================================ */
exports.obtenerPreguntaPorId = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa, estado: 1 };

    const item = await Pregunta.findOne(filtro).lean();
    if (!item) return error(res, "⚠️ Pregunta no encontrada", 404);

    return ok(res, "✅ Pregunta encontrada", sanitize(item));
  } catch (err) {
    console.error(
      "❌ [PreguntaController] Error en obtenerPreguntaPorId:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📊 TOTAL DE PREGUNTAS
============================================================ */
exports.obtenerTotalPreguntas = async (req, res) => {
  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? {}
      : { id_empresa: req.id_empresa, estado: 1 };

    const total = await Pregunta.countDocuments(filtro);
    return ok(res, "📊 Total de preguntas", { total });
  } catch (err) {
    console.error(
      "❌ [PreguntaController] Error en obtenerTotalPreguntas:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🧩 PREGUNTAS CON RESPUESTAS (para un formulario)
============================================================ */
exports.obtenerPreguntasConRespuestas = async (req, res) => {
  try {
    const { formularioId } = req.params;

    const filtro = {};
    if (!isSuperAdmin(req.usuarioRol)) filtro.estado = 1;
    if (req.id_empresa) filtro.id_empresa = req.id_empresa;

    const preguntas = await Pregunta.find(filtro).select("_id pregunta").lean();
    const preguntaIds = preguntas.map((p) => p._id);

    const respuestas = await RespuestaPregunta.find({
      id_formulario: formularioId,
      id_pregunta: { $in: preguntaIds },
    }).lean();

    const combinado = preguntas.map((p) => {
      const r = respuestas.find(
        (x) => x.id_pregunta.toString() === p._id.toString()
      );
      return sanitize({
        id_pregunta: p._id,
        texto: p.pregunta,
        opcion: r?.opcion || "",
        observacion: r?.observacion || "",
      });
    });

    return ok(res, "✅ Preguntas con respuestas obtenidas", combinado);
  } catch (err) {
    console.error(
      "❌ [PreguntaController] Error en obtenerPreguntasConRespuestas:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📈 RESUMEN DE PREGUNTAS
============================================================ */
exports.obtenerResumenPreguntas = async (req, res) => {
  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? {}
      : { id_empresa: req.id_empresa };

    const [activos, inactivos] = await Promise.all([
      Pregunta.countDocuments({ ...filtro, estado: 1 }),
      Pregunta.countDocuments({ ...filtro, estado: 0 }),
    ]);

    return ok(res, "📊 Resumen de preguntas", { activos, inactivos });
  } catch (err) {
    console.error(
      "❌ [PreguntaController] Error en obtenerResumenPreguntas:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};
