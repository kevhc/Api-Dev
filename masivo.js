const { MongoClient } = require('mongodb');

const url = 'mongodb+srv://kevinandersonhuete:Dayana07@registrobd.945en.mongodb.net/Cafebd';
const client = new MongoClient(url);
const nombreDB = 'Cafebd';
const nombreColeccion = 'preguntas';

const datos = [
    { "pregunta": "¿Mantiene limpia la despulpadora de residuos contaminantes?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Realiza el despulpado el mismo día de la cosecha?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Realiza la fermentación en depósitos adecuados y limpios?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Utiliza agua limpia en el despulpado y lavado de café?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Realiza el secado en ambientes adecuados y protegidos de elementos contaminantes? ¿Qué tipos?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Almacena el café en sacos limpios, ambientes adecuados y protegidos de plagas?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Existen áreas de conservación? ¿Se encuentran identificadas estas áreas?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Existen zonas de amortiguamiento?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "Cumple con no haber convertido bosque natural a producción agrícola y no haber talado y/o bosques o cabeceras de micro cuenca a partir de Noviembre del 2005", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Existe evidencia de tala o quema en la finca? ¿Existe un plan de manejo? ¿Para qué?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "Las nuevas áreas de producción se encuentran se ubican donde se presentan condiciones adecuadas de: clima, suelos y pendiente.", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿La finca presenta problemas de erosión? de ser SI la respuesta ¿Cómo previene la erosión?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Existe evidencia de caza y recolección de especies silvestres en la finca?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "Maneja un registro de flora y fauna existente en la finca. Existen medios de protección", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Implementa prácticas de recuperación de recursos naturales?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "Se protegen las fuentes de agua (ríos, quebradas, riachuelos, puquios, lagunas, etc.) estableciendo áreas de amortiguamiento con reforestación y/o vegetación natural", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Se evidencia agentes contaminantes y/o residuos orgánicos e inorgánicos en las fuentes de agua?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Canaliza las aguas mieles a un pozo de tratamiento?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Cuenta con un botiquín de primeros auxilios?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿El sector cuenta con centro de salud?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿El sector cuenta con Institución Educativa?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Cuántos hijos tienen en edad escolar?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Tienen los trabajadores acceso al servicio de agua?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Cuenta con servicios higiénicos?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Tiene construido cocina mejorada con chimenea?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Contrata menores de 15 años para trabajos en su finca?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Reciben sus trabajadores temporales un salario justo?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Se aprecia orden e higiene en las fincas, almacenes, dormitorios y vivienda en general?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Se evidencia alguna práctica discriminatoria respecto a los trabajadores o colaboradores de la finca?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Se evidencia alguna práctica de trabajo forzoso dentro de la finca?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Se evidencia alguna práctica de acoso sexual, abuso verbal o castigo físico?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Se observa limpia la parcela y alrededores de ella?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Cuenta con pozos de desechos? ", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Maneja adecuadamente los desechos orgánicos?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Existen riesgos de contaminación de: uso de agroquímicos en parcelas colindantes por viento y erosión?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿La finca cuenta con barreras de amortiguamiento?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "¿Los equipos de aplicación se utilizan solo en la producción orgánica?", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "Las semillas utilizadas en la finca son OMG", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "Los equipos, maquinaria e infraestructura son compartida o individual.", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "El productor aplico estiércol fresco antes de los 90 días de cosecha", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "El productor pertenece o perteneció a otra organización. ", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "Producción mixta o Paralela.", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
    { "pregunta": "Insumos brindados por campañas estatales contra plagas y enfermedades.", "fecha": "2024-11-05T00:00:00Z", "estado": 1 },
];

async function insertarDatosMasivos() {
    try {
        await client.connect();
        const db = client.db(nombreDB);
        const coleccion = db.collection(nombreColeccion);
        const resultado = await coleccion.insertMany(datos);
        console.log(`${resultado.insertedCount} documentos insertados`);
    } catch (error) {
        console.error("Error al insertar documentos:", error);
    } finally {
        await client.close();
    }
}

insertarDatosMasivos();
