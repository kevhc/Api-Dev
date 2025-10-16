const { isValidObjectId } = require("mongoose");
const Productor = require("../models/Productor");
const Formulario = require("../models/Formulario");
const Parcela = require("../models/Parcela");
const RespuestaPregunta = require("../models/RespuestaPregunta");

const {
  procesarImagenBuffer,
  eliminarArchivo,
} = require("../utils/manejoArchivos");
const { ok, error } = require("../utils/respuesta");
const { sanitize } = require("../utils/sanitize");
const { isSuperAdmin, isAdmin, isUser } = require("../utils/roles");

/* ============================================================
   🚀 CREAR PRODUCTOR (todos los roles)
============================================================ */
exports.crearProductor = async (req, res) => {
  try {
    const {
      uuid,
      nombre,
      apellido,
      dni,
      sincronizado = true,
      ...otros
    } = req.body;

    // 🧩 Empresa asignada
    let id_empresa = req.id_empresa;
    if (isSuperAdmin(req.usuarioRol) && req.body.id_empresa) {
      id_empresa = req.body.id_empresa;
    }

    if (!uuid || !nombre || !apellido || !dni || !id_empresa) {
      return error(
        res,
        "⚠️ Campos obligatorios incompletos o empresa inválida",
        400
      );
    }

    // 🔍 Validar duplicado (uuid o dni en la empresa)
    const duplicado = await Productor.findOne({
      $or: [{ uuid }, { dni, id_empresa }],
    }).lean();
    if (duplicado)
      return error(res, "⚠️ UUID o DNI duplicado en esta empresa", 409);

    // 📸 Procesar imágenes
    let foto = null,
      fotodni = null,
      fotofirma = null;

    if (req.files?.foto)
      foto = await procesarImagenBuffer(
        req.files.foto[0],
        "uploads/productores/",
        "foto"
      );

    if (req.files?.fotodni)
      fotodni = await procesarImagenBuffer(
        req.files.fotodni[0],
        "uploads/dni_productor/",
        "dni"
      );

    if (req.files?.fotofirma)
      fotofirma = await procesarImagenBuffer(
        req.files.fotofirma[0],
        "uploads/firma_productor/",
        "firma"
      );

    // 🧩 Crear productor
    const nuevo = await Productor.create({
      uuid,
      id_empresa,
      nombre,
      apellido,
      dni,
      foto,
      fotodni,
      fotofirma,
      estado: otros.estado !== undefined ? otros.estado : 1,
      sincronizado,
      syncStatus: sincronizado ? 1 : 0,
      fecha_sync: sincronizado ? new Date() : null,
      ...otros,
    });

    return ok(res, "✅ Productor creado correctamente", sanitize(nuevo), 201);
  } catch (err) {
    console.error("❌ [ProductorController] Error en crearProductor:", err);
    // Limpieza de imágenes si algo falla
    if (req.files?.foto)
      await eliminarArchivo(req.files.foto[0].path).catch(() => {});
    if (req.files?.fotodni)
      await eliminarArchivo(req.files.fotodni[0].path).catch(() => {});
    if (req.files?.fotofirma)
      await eliminarArchivo(req.files.fotofirma[0].path).catch(() => {});
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   ✏️ ACTUALIZAR PRODUCTOR
============================================================ */
exports.actualizarProductor = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const productor = await Productor.findOne(filtro);
    if (!productor) return error(res, "⚠️ Productor no encontrado", 404);

    const { nombre, apellido, dni, sincronizado = true, ...otros } = req.body;

    // 🔍 Validar duplicado de DNI
    if (dni && dni !== productor.dni) {
      const duplicado = await Productor.findOne({
        dni,
        id_empresa: productor.id_empresa,
        _id: { $ne: id },
      }).lean();
      if (duplicado) return error(res, "⚠️ DNI duplicado en esta empresa", 409);
      productor.dni = dni;
    }

    // 📸 Actualizar imágenes
    if (req.files?.foto) {
      if (productor.foto) await eliminarArchivo(productor.foto).catch(() => {});
      productor.foto = await procesarImagenBuffer(
        req.files.foto[0],
        "uploads/productores/",
        "foto"
      );
    }
    if (req.files?.fotodni) {
      if (productor.fotodni)
        await eliminarArchivo(productor.fotodni).catch(() => {});
      productor.fotodni = await procesarImagenBuffer(
        req.files.fotodni[0],
        "uploads/dni_productor/",
        "dni"
      );
    }
    if (req.files?.fotofirma) {
      if (productor.fotofirma)
        await eliminarArchivo(productor.fotofirma).catch(() => {});
      productor.fotofirma = await procesarImagenBuffer(
        req.files.fotofirma[0],
        "uploads/firma_productor/",
        "firma"
      );
    }

    // 🧩 Campos simples
    if (nombre !== undefined) productor.nombre = nombre;
    if (apellido !== undefined) productor.apellido = apellido;
    Object.entries(otros).forEach(([k, v]) => {
      if (v !== undefined) productor[k] = v;
    });

    // 🔁 Sincronización
    productor.sincronizado = sincronizado;
    productor.syncStatus = sincronizado ? 1 : 0;
    productor.fecha_sync = sincronizado ? new Date() : null;

    const actualizado = await productor.save();
    return ok(
      res,
      "✏️ Productor actualizado correctamente",
      sanitize(actualizado)
    );
  } catch (err) {
    console.error(
      "❌ [ProductorController] Error en actualizarProductor:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🗑️ ELIMINAR PRODUCTOR (Admin = soft, SuperAdmin = hard)
============================================================ */
exports.eliminarProductor = async (req, res) => {
  if (isUser(req.usuarioRol))
    return error(res, "No autorizado para eliminar productores", 403);

  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const productor = await Productor.findOne(filtro);
    if (!productor) return error(res, "⚠️ Productor no encontrado", 404);

    if (isSuperAdmin(req.usuarioRol)) {
      // 🔥 Hard delete
      if (productor.foto) await eliminarArchivo(productor.foto).catch(() => {});
      if (productor.fotodni)
        await eliminarArchivo(productor.fotodni).catch(() => {});
      if (productor.fotofirma)
        await eliminarArchivo(productor.fotofirma).catch(() => {});
      await Productor.deleteOne({ _id: id });

      // 🧩 Borrar relaciones
      await Promise.all([
        Formulario.deleteMany({ id_productor: id }),
        Parcela.deleteMany({ id_productor: id }),
        RespuestaPregunta.deleteMany({ id_productor: id }),
      ]);

      return ok(res, "✅ Productor eliminado permanentemente");
    } else {
      // 📌 Soft delete
      productor.estado = 0;
      productor.syncStatus = 0;
      productor.sincronizado = false;
      productor.deletedAt = new Date();
      productor.deletedBy = req.usuarioId || null;
      await productor.save();
      return ok(res, "📌 Productor desactivado correctamente");
    }
  } catch (err) {
    console.error("❌ [ProductorController] Error en eliminarProductor:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📋 LISTAR PRODUCTORES
============================================================ */
exports.obtenerProductores = async (req, res) => {
  try {
    const { page = 1, limit = 50, q = "" } = req.query;
    const filtro = {};

    if (!isSuperAdmin(req.usuarioRol)) {
      filtro.estado = 1;
      filtro.id_empresa = req.id_empresa;
    }

    if (q) {
      filtro.$or = [
        { nombre: { $regex: q, $options: "i" } },
        { apellido: { $regex: q, $options: "i" } },
        { dni: { $regex: q, $options: "i" } },
      ];
    }

    const [items, total] = await Promise.all([
      Productor.find(filtro)
        .sort({ createdAt: -1 })
        .skip((+page - 1) * +limit)
        .limit(+limit)
        .lean(),
      Productor.countDocuments(filtro),
    ]);

    return ok(res, "📋 Lista de productores obtenida", {
      total,
      items: items.map(sanitize),
    });
  } catch (err) {
    console.error("❌ [ProductorController] Error en obtenerProductores:", err);
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   🔍 OBTENER POR ID
============================================================ */
exports.obtenerProductorPorId = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const productor = await Productor.findOne(filtro).lean();
    if (!productor) return error(res, "⚠️ Productor no encontrado", 404);

    return ok(res, "👤 Productor encontrado", sanitize(productor));
  } catch (err) {
    console.error(
      "❌ [ProductorController] Error en obtenerProductorPorId:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   📊 TOTAL DE PRODUCTORES
============================================================ */
exports.obtenerTotalProductores = async (req, res) => {
  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { estado: 1 }
      : { estado: 1, id_empresa: req.id_empresa };

    const total = await Productor.countDocuments(filtro);
    return ok(res, "📊 Total de productores", { total });
  } catch (err) {
    console.error(
      "❌ [ProductorController] Error en obtenerTotalProductores:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};
/* ============================================================
   🔍 OBTENER PRODUCTOR POR DNI (para evitar duplicados)
============================================================ */
exports.obtenerProductorPorDni = async (req, res) => {
  try {
    const { dni } = req.params;
    if (!dni) return error(res, "⚠️ DNI no proporcionado", 400);

    // 🧠 Filtro multiempresa: solo SuperAdmin puede consultar cualquiera
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { dni }
      : { dni, id_empresa: req.id_empresa };

    const productor = await Productor.findOne(filtro).lean();

    if (!productor)
      return error(res, `⚠️ No se encontró productor con DNI ${dni}`, 404);

    return ok(res, "✅ Productor encontrado", sanitize(productor));
  } catch (err) {
    console.error(
      "❌ [ProductorController] Error en obtenerProductorPorDni:",
      err
    );
    return error(res, "Error interno del servidor", 500);
  }
};
