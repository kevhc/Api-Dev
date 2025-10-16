const mongoose = require("mongoose");

const ProductorSchema = new mongoose.Schema(
  {
    uuid: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    id_empresa: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Empresa",
      required: true,
      index: true,
    },

    nombre: { type: String, required: true, trim: true },
    apellido: { type: String, required: true, trim: true },
    dni: { type: String, required: true, trim: true },

    sexo: { type: String, required: true, trim: true },
    caserio: { type: String, required: true, trim: true },
    centropoblado: { type: String, required: true, trim: true },
    distrito: { type: String, required: true, trim: true },
    provincia: { type: String, required: true, trim: true },
    region: { type: String, required: true, trim: true },
    estatus: { type: String, required: true, trim: true },
    telefono: { type: String, required: true, trim: true },

    longitud: { type: String, required: true, trim: true },
    latitud: { type: String, required: true, trim: true },
    altitud: { type: String, required: true, trim: true },

    foto: { type: String, default: null },
    fotofirma: { type: String, default: null },
    fotodni: { type: String, default: null },

    estado: { type: Number, default: 1, enum: [0, 1] }, // 0=Inactivo, 1=Activo

    // 📶 Offline
    sincronizado: { type: Boolean, default: true },
    fecha_sync: { type: Date, default: null },
  },
  { timestamps: true }
);

ProductorSchema.index({ id_empresa: 1, dni: 1 }, { unique: true });

module.exports = mongoose.model("Productor", ProductorSchema);
