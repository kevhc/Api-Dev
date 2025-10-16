const { isValidObjectId } = require("mongoose");
const Parcela = require("../models/Parcela");
const {
  procesarImagenBuffer,
  eliminarArchivo,
} = require("../utils/manejoArchivos");
const { ok, error } = require("../utils/respuesta");
const { sanitize } = require("../utils/sanitize");
const { isSuperAdmin, isAdmin, isUser } = require("../utils/roles");

const DESTINO = "uploads/parcelas/";

/* ============================================================
   🚀 CREAR PARCELA (Admin / SuperAdmin)
============================================================ */
exports.crearParcela = async (req, res) => {
  try {
    if (!isAdmin(req.usuarioRol) && !isSuperAdmin(req.usuarioRol))
      return error(res, "⛔ No autorizado para crear parcelas", 403);

    const {
      uuid,
      dni,
      finca,
      cafe_pro,
      cafe_creci,
      sincronizado = true,
      ...otros
    } = req.body;

    let id_empresa = req.id_empresa;
    if (isSuperAdmin(req.usuarioRol) && req.body.id_empresa)
      id_empresa = req.body.id_empresa;

    // 🧩 Validación de campos obligatorios
    const faltantes = [];
    if (!uuid) faltantes.push("uuid");
    if (!dni) faltantes.push("dni");
    if (!finca) faltantes.push("finca");
    if (!id_empresa) faltantes.push("id_empresa");
    if (faltantes.length > 0)
      return error(
        res,
        `⚠️ Campos obligatorios incompletos: ${faltantes.join(", ")}`,
        400
      );

    // 🔍 Validar duplicado por UUID o combinación (DNI + Finca) dentro de empresa
    const duplicado = await Parcela.findOne({
      $or: [{ uuid }, { dni, finca }],
      id_empresa,
    }).lean();
    if (duplicado)
      return error(
        res,
        "⚠️ Parcela duplicada (UUID o DNI+Finca ya existen en esta empresa)",
        409
      );

    // 📋 Completar valores numéricos y de coordenadas vacíos
    const camposRequeridos = [
      "altitudParcela",
      "latitudParcela",
      "longitudParcela",
      "borbon",
      "typica",
      "catuai",
      "catimor",
      "pache",
      "caturra",
      "pro_estimado2",
      "edad",
      "ha",
      "lote",
      "matas",
      "pro_estimado",
      "pro_anterior",
      "ha_total",
      "pasto",
      "pan_llevar",
      "bosque",
      "purma",
      "otro",
    ];
    for (const campo of camposRequeridos) {
      if (req.body[campo] === undefined || req.body[campo] === "") {
        req.body[campo] = [
          "latitudParcela",
          "longitudParcela",
          "altitudParcela",
        ].includes(campo)
          ? "0"
          : 0;
      }
    }

    // 📸 Procesar imagen
    let foto = null;
    if (req.file) foto = await procesarImagenBuffer(req.file, DESTINO, "foto");

    const nueva = await Parcela.create({
      uuid,
      id_empresa,
      dni,
      finca,
      cafe_pro,
      cafe_creci,
      foto,
      estado: otros.estado !== undefined ? otros.estado : 1,
      sincronizado,
      syncStatus: sincronizado ? 1 : 0,
      fecha_sync: sincronizado ? new Date() : null,
      ...req.body,
    });

    return ok(res, "✅ Parcela creada correctamente", sanitize(nueva), 201);
  } catch (err) {
    console.error("❌ [ParcelaController] Error en crearParcela:", err);
    if (req.file) await eliminarArchivo(req.file.path).catch(() => {});
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   ✏️ ACTUALIZAR PARCELA
============================================================ */
exports.actualizarParcela = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const parcela = await Parcela.findOne(filtro);
    if (!parcela) return error(res, "⚠️ Parcela no encontrada", 404);

    // 📸 Actualizar imagen
    if (req.file) {
      if (parcela.foto) await eliminarArchivo(parcela.foto).catch(() => {});
      parcela.foto = await procesarImagenBuffer(req.file, DESTINO, "foto");
    }

    // 📋 Completar valores requeridos
    const camposRequeridos = [
      "altitudParcela",
      "latitudParcela",
      "longitudParcela",
      "borbon",
      "typica",
      "catuai",
      "catimor",
      "pache",
      "caturra",
      "pro_estimado2",
      "edad",
      "ha",
      "lote",
      "matas",
      "pro_estimado",
      "pro_anterior",
      "ha_total",
      "pasto",
      "pan_llevar",
      "bosque",
      "purma",
      "otro",
    ];
    for (const campo of camposRequeridos) {
      if (req.body[campo] === undefined || req.body[campo] === "") {
        req.body[campo] = [
          "latitudParcela",
          "longitudParcela",
          "altitudParcela",
        ].includes(campo)
          ? "0"
          : 0;
      }
    }

    // 🧱 Actualizar campos
    Object.entries(req.body).forEach(([key, value]) => {
      if (value !== undefined) parcela[key] = value;
    });

    // 🔁 Marcar para sincronización
    parcela.syncStatus = 0;
    parcela.fecha_sync = null;

    const actualizada = await parcela.save();
    return ok(
      res,
      "✏️ Parcela actualizada correctamente",
      sanitize(actualizada)
    );
  } catch (err) {
    console.error("❌ [ParcelaController] Error en actualizarParcela:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🗑️ ELIMINAR PARCELA (Hard / Soft)
============================================================ */
exports.eliminarParcela = async (req, res) => {
  if (isUser(req.usuarioRol))
    return error(res, "⛔ No tienes permiso para eliminar parcelas", 403);

  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const parcela = await Parcela.findOne(filtro);
    if (!parcela) return error(res, "⚠️ Parcela no encontrada", 404);

    if (isSuperAdmin(req.usuarioRol)) {
      if (parcela.foto) await eliminarArchivo(parcela.foto).catch(() => {});
      await Parcela.deleteOne({ _id: id });
      return ok(res, "✅ Parcela eliminada permanentemente");
    }

    parcela.estado = 0;
    parcela.syncStatus = 0;
    parcela.sincronizado = false;
    parcela.fecha_sync = null;
    parcela.deletedAt = new Date();
    parcela.deletedBy = req.usuarioId || null;
    await parcela.save();

    return ok(
      res,
      "📌 Parcela desactivada correctamente (pendiente de sincronizar)"
    );
  } catch (err) {
    console.error("❌ [ParcelaController] Error en eliminarParcela:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📋 LISTAR PARCELAS (Multiempresa + Rol)
============================================================ */
exports.obtenerParcelas = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      q = "",
      id_empresa: idEmpresaQuery,
    } = req.query;
    const filtro = {};

    if (isSuperAdmin(req.usuarioRol)) {
      if (idEmpresaQuery) filtro.id_empresa = idEmpresaQuery;
    } else {
      filtro.id_empresa = req.id_empresa;
      filtro.estado = 1;
    }

    if (q) {
      filtro.$or = [
        { finca: { $regex: q, $options: "i" } },
        { dni: { $regex: q, $options: "i" } },
      ];
    }

    const items = await Parcela.find(filtro)
      .sort({ createdAt: -1 })
      .skip((+page - 1) * +limit)
      .limit(+limit)
      .lean();

    const total = await Parcela.countDocuments(filtro);
    return ok(res, "📋 Lista de parcelas obtenida correctamente", {
      total,
      items: items.map(sanitize),
    });
  } catch (err) {
    console.error("❌ [ParcelaController] Error en obtenerParcelas:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🔍 OBTENER PARCELA POR ID
============================================================ */
exports.obtenerParcelaPorId = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const parcela = await Parcela.findOne(filtro).lean();
    if (!parcela) return error(res, "⚠️ Parcela no encontrada", 404);

    return ok(res, "✅ Parcela encontrada", sanitize(parcela));
  } catch (err) {
    console.error("❌ [ParcelaController] Error en obtenerParcelaPorId:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📊 TOTAL DE PARCELAS
============================================================ */
exports.obtenerTotalParcelas = async (req, res) => {
  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? {}
      : { id_empresa: req.id_empresa, estado: 1 };

    const total = await Parcela.countDocuments(filtro);
    return ok(res, "📊 Total de parcelas", { total });
  } catch (err) {
    console.error("❌ [ParcelaController] Error en obtenerTotalParcelas:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🧾 OBTENER PARCELAS POR DNI
============================================================ */
exports.obtenerParcelasPorDni = async (req, res) => {
  try {
    // ✅ Soporta tanto query como params
    const dni = req.params.dni || req.query.dni;
    if (!dni) return error(res, "⚠️ Debe proporcionar un DNI", 400);

    const filtro = isSuperAdmin(req.usuarioRol)
      ? { dni }
      : { dni, id_empresa: req.id_empresa };

    const parcelas = await Parcela.find(filtro).lean();
    if (!parcelas.length)
      return error(res, "⚠️ No se encontraron parcelas", 404);

    return ok(res, "✅ Parcelas encontradas", parcelas.map(sanitize));
  } catch (err) {
    console.error(
      "❌ [ParcelaController] Error en obtenerParcelasPorDni:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};
