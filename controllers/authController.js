const { v4: uuidv4 } = require("uuid");
const argon2 = require("argon2");
const jwt = require("jsonwebtoken");
const { jwtSecret, jwtExpiresIn } = require("../config/jwt");

const User = require("../models/Usuario");
const Empresa = require("../models/Empresa");
const SolicitudRegistro = require("../models/SolicitudRegistro");

/* ---------------------------------------------------
   🚀 1) CREAR SOLICITUD DE REGISTRO
   --------------------------------------------------- */
exports.crearSolicitud = async (req, res) => {
  const { nombre, apellido, email, usuario, clave, telefono } = req.body;

  if (!nombre || !apellido || !usuario || !email || !clave) {
    return res.status(400).json({ message: "Faltan campos obligatorios." });
  }

  try {
    // Validar duplicados en Usuario y SolicitudRegistro
    const existeUsuario = await User.findOne({ $or: [{ usuario }, { email }] });
    if (existeUsuario) {
      return res
        .status(409)
        .json({ message: "Ya existe un usuario registrado." });
    }

    const existeSolicitud = await SolicitudRegistro.findOne({
      $or: [{ usuario }, { email }],
    });
    if (existeSolicitud) {
      return res
        .status(409)
        .json({ message: "Ya existe una solicitud pendiente con esos datos." });
    }

    const hashedClave = await argon2.hash(clave);

    const nuevaSolicitud = await SolicitudRegistro.create({
      uuid: uuidv4(),
      nombre,
      apellido,
      email,
      usuario,
      clave: hashedClave,
      telefono: telefono || "",
    });

    res.status(201).json({
      message:
        "Solicitud registrada correctamente. Espera aprobación del Super Admin.",
      solicitud: nuevaSolicitud,
    });
  } catch (err) {
    console.error("❌ Error creando solicitud:", err);
    res.status(500).json({ message: "Error interno del servidor." });
  }
};

/* ---------------------------------------------------
   🚀 2) OBTENER SOLICITUDES (Solo Super Admin)
   --------------------------------------------------- */
exports.obtenerSolicitudes = async (req, res) => {
  try {
    const solicitudes = await SolicitudRegistro.find({
      estado: "pendiente",
    }).lean();
    res.json(solicitudes);
  } catch (err) {
    console.error("❌ Error listando solicitudes:", err);
    res.status(500).json({ message: "Error interno del servidor." });
  }
};

/* ---------------------------------------------------
   🚀 3) APROBAR SOLICITUD
   --------------------------------------------------- */
exports.aprobarSolicitud = async (req, res) => {
  const { solicitudId, id_empresa, rol } = req.body;

  if (!solicitudId || !id_empresa || rol === undefined) {
    return res.status(400).json({ message: "Faltan campos obligatorios." });
  }

  try {
    const solicitud = await SolicitudRegistro.findById(solicitudId);
    if (!solicitud) {
      return res.status(404).json({ message: "Solicitud no encontrada." });
    }

    // Validar duplicados antes de crear
    const existeUsuario = await User.findOne({
      $or: [{ usuario: solicitud.usuario }, { email: solicitud.email }],
    });
    if (existeUsuario) {
      return res
        .status(409)
        .json({ message: "Ya existe un usuario con esos datos." });
    }

    const nuevoUsuario = await User.create({
      uuid: solicitud.uuid,
      nombre: solicitud.nombre,
      apellido: solicitud.apellido,
      email: solicitud.email,
      telefono: solicitud.telefono,
      usuario: solicitud.usuario,
      clave: solicitud.clave,
      rol,
      estado: 1,
      id_empresa,
    });

    await solicitud.deleteOne();

    res.json({
      message: "Solicitud aprobada y usuario creado.",
      usuario: nuevoUsuario,
    });
  } catch (err) {
    console.error("❌ Error aprobando solicitud:", err);
    res.status(500).json({ message: "Error interno." });
  }
};

/* ---------------------------------------------------
   🚀 4) RECHAZAR SOLICITUD
   --------------------------------------------------- */
exports.rechazarSolicitud = async (req, res) => {
  const { solicitudId } = req.body;

  if (!solicitudId) {
    return res.status(400).json({ message: "Falta ID de la solicitud." });
  }

  try {
    const solicitud = await SolicitudRegistro.findById(solicitudId);
    if (!solicitud) {
      return res.status(404).json({ message: "Solicitud no encontrada." });
    }

    await solicitud.deleteOne();

    res.json({ message: "Solicitud rechazada y eliminada." });
  } catch (err) {
    console.error("❌ Error rechazando solicitud:", err);
    res.status(500).json({ message: "Error interno." });
  }
};

/* ---------------------------------------------------
   🚀 5) LOGIN DE USUARIO
   --------------------------------------------------- */

exports.loginUsuario = async (req, res) => {
  const { usuario, clave, id_empresa } = req.body; // 👈 incluye id_empresa opcional

  try {
    // 🔹 Buscar usuario por username o email
    const user = await User.findOne({
      $or: [{ usuario }, { email: usuario }],
    }).populate("id_empresa", "razon_social logo estado");

    if (!user || user.estado === 0) {
      return res.status(400).json({ message: "Usuario inválido o inactivo." });
    }

    // 🔹 Validar clave
    const valid = await argon2.verify(user.clave, clave);
    if (!valid) {
      return res.status(400).json({ message: "Credenciales inválidas." });
    }

    // ⚙️ Empresa seleccionada (si SuperAdmin la envió)
    let empresaSeleccionada = user.id_empresa?._id || null;

    if (user.rol === 2 && id_empresa) {
      const empresaValida = await Empresa.findById(id_empresa).lean();
      if (empresaValida && empresaValida.estado !== 0) {
        empresaSeleccionada = empresaValida._id;
      }
    }

    // 🟢 Generar token con la empresa activa
    const token = jwt.sign(
      {
        id: user._id,
        uuid: user.uuid,
        nombre: user.nombre,
        usuario: user.usuario,
        email: user.email,
        rol: user.rol,
        fotoPerfil: user.foto,
        id_empresa: empresaSeleccionada,
      },
      jwtSecret,
      { expiresIn: jwtExpiresIn }
    );

    // 🔹 Buscar info de empresa seleccionada
    let empresaInfo = null;
    if (empresaSeleccionada) {
      empresaInfo = await Empresa.findById(empresaSeleccionada)
        .select("razon_social logo")
        .lean();
    }

    // 🔹 Si es SuperAdmin → obtener lista de empresas
    let empresas = [];
    if (user.rol === 2) {
      const docs = await Empresa.find({ estado: true })
        .select("razon_social logo")
        .lean();
      empresas = docs.map((e) => ({
        _id: e._id,
        razon_social: e.razon_social,
        logo: e.logo || null,
      }));
    }

    // ✅ Respuesta final coherente con Flutter
    res.json({
      token,
      usuario: {
        id: user._id,
        uuid: user.uuid,
        nombre: user.nombre,
        usuario: user.usuario,
        email: user.email,
        rol: user.rol,
        fotoPerfil: user.foto,
        id_empresa: empresaSeleccionada,
        empresa_razon_social: empresaInfo?.razon_social || null,
        empresa_logo: empresaInfo?.logo || null,
      },
      empresas, // visible solo si rol = 2 (SuperAdmin)
    });
  } catch (err) {
    console.error("❌ Error login:", err);
    res.status(500).json({ message: "Error interno." });
  }
};

/* ---------------------------------------------------
   🚀 6) NOTIFICACIONES PUSH
   --------------------------------------------------- */
exports.registrarDeviceToken = async (req, res) => {
  const { deviceToken } = req.body;
  if (!deviceToken) {
    return res.status(400).json({ message: "deviceToken es requerido" });
  }

  try {
    const user = await User.findById(req.usuarioId);
    if (!user)
      return res.status(404).json({ message: "Usuario no encontrado" });

    if (!user.deviceTokens.includes(deviceToken)) {
      user.deviceTokens.push(deviceToken);
      await user.save();
    }

    res.json({ message: "Device token registrado correctamente" });
  } catch (err) {
    console.error("❌ Error registrando token:", err);
    res.status(500).json({ message: "Error interno" });
  }
};

exports.eliminarDeviceToken = async (req, res) => {
  const { deviceToken } = req.body;
  if (!deviceToken) {
    return res.status(400).json({ message: "deviceToken es requerido" });
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.usuarioId,
      { $pull: { deviceTokens: deviceToken } },
      { new: true }
    );

    if (!user)
      return res.status(404).json({ message: "Usuario no encontrado" });

    res.json({ message: "Device token eliminado correctamente" });
  } catch (err) {
    console.error("❌ Error eliminando token:", err);
    res.status(500).json({ message: "Error interno" });
  }
};
