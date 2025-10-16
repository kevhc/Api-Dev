const mongoose = require("mongoose");

const ParcelaSchema = new mongoose.Schema(
  {
    uuid: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    id_empresa: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Empresa",
      required: true,
      index: true,
    },
    dni: { type: String, required: true, trim: true, index: true },
    finca: { type: String, required: true },
    cafe_pro: { type: String, required: true },
    cafe_creci: { type: String, required: true },

    purma: { type: Number, required: true },
    bosque: { type: Number, required: true },
    pan_llevar: { type: Number, required: true },
    pasto: { type: Number, required: true },
    ha_total: { type: Number, required: true },

    pro_anterior: { type: Number, required: true },
    pro_estimado: { type: Number, required: true },
    matas: { type: Number, required: true },
    lote: { type: Number, required: true },
    ha: { type: Number, required: true },
    edad: { type: Number, required: true },
    pro_estimado2: { type: Number, required: true },

    caturra: { type: Number, required: true },
    pache: { type: Number, required: true },
    catimor: { type: Number, required: true },
    catuai: { type: Number, required: true },
    typica: { type: Number, required: true },
    borbon: { type: Number, required: true },
    otro: { type: Number, required: true },

    longitudParcela: { type: String, required: true },
    latitudParcela: { type: String, required: true },
    altitudParcela: { type: String, required: true },

    foto: { type: String, default: null },

    estado: { type: Number, enum: [0, 1], default: 1, required: true },

    // 📶 Offline
    sincronizado: { type: Boolean, default: true },
    fecha_sync: { type: Date, default: null },
  },
  { timestamps: true }
);

// Índices
ParcelaSchema.index({ id_empresa: 1, dni: 1 });

module.exports = mongoose.model("Parcela", ParcelaSchema);
