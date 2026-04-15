const express = require('express');
const redis = require('redis');
const cors = require('cors');

const app = express();

app.use(cors()); 
app.use(express.json()); 

// Conexión a Redis
const client = redis.createClient({
    url: process.env.REDIS_URL || 'redis://redis-db:6379'
});

client.on('error', err => console.error('❌ Error de Redis:', err));

async function start() {
    try {
        await client.connect();
        console.log("✅ Conectado a Redis exitosamente");

        // INICIO DEL SEMBRADOR AUTOMÁTICO
        console.log("🌱 Verificando e inyectando datos de prueba...");
            const lugaresPrueba = [
            // --- 🍻 CERVECERÍAS ARTESANALES ---
            { nombre: 'Cervecería Tractor', latitud: -32.48114, longitud: -58.23798, grupo: 'cervecerias' },
            { nombre: '7 Colinas', latitud: -32.48421, longitud: -58.23155, grupo: 'cervecerias' },
            { nombre: 'Lagash Cervecería', latitud: -32.48350, longitud: -58.23210, grupo: 'cervecerias' },
            { nombre: 'Biguá Bar', latitud: -32.48280, longitud: -58.23450, grupo: 'cervecerias' },
            { nombre: 'La Alemana', latitud: -32.48550, longitud: -58.22910, grupo: 'cervecerias' },

            // --- 🎓 UNIVERSIDADES ---
            { nombre: 'UTN FRCU (Facultad Regional)', latitud: -32.47982, longitud: -58.23511, grupo: 'universidades' },
            { nombre: 'UADER (Rectorado)', latitud: -32.48510, longitud: -58.22990, grupo: 'universidades' },
            { nombre: 'UCU (Univ. de Concepción del Uruguay)', latitud: -32.48080, longitud: -58.23150, grupo: 'universidades' },
            { nombre: 'UNER (Ciencias de la Salud)', latitud: -32.48650, longitud: -58.25050, grupo: 'universidades' },
            { nombre: 'UNER (Rectorado)', latitud: -32.48350, longitud: -58.23010, grupo: 'universidades' },

            // --- 💊 FARMACIAS 24H ---
            { nombre: 'Farmacia Círculo Católico', latitud: -32.48100, longitud: -58.23600, grupo: 'farmacias' },
            { nombre: 'Farmacia del Pueblo', latitud: -32.48300, longitud: -58.23200, grupo: 'farmacias' },
            { nombre: 'Farmacia Suarez', latitud: -32.48550, longitud: -58.23350, grupo: 'farmacias' },
            { nombre: 'Farmacia Entre Ríos', latitud: -32.48200, longitud: -58.23850, grupo: 'farmacias' },
            { nombre: 'Farmacia Argachá', latitud: -32.48250, longitud: -58.23500, grupo: 'farmacias' },

            // --- 🚑 CENTROS DE EMERGENCIA ---
            { nombre: 'Hospital Justo José de Urquiza', latitud: -32.47600, longitud: -58.26100, grupo: 'emergencias' }, // Más alejado
            { nombre: 'Clínica Uruguay', latitud: -32.48450, longitud: -58.23100, grupo: 'emergencias' },
            { nombre: 'Cooperativa Médica (Clínica Modelo)', latitud: -32.48220, longitud: -58.23820, grupo: 'emergencias' },
            { nombre: 'Centro Médico San Lucas', latitud: -32.48150, longitud: -58.23450, grupo: 'emergencias' },
            { nombre: 'Vida Emergencias Médicas', latitud: -32.48350, longitud: -58.23550, grupo: 'emergencias' },

            // --- 🛒 SUPERMERCADOS ---
            { nombre: 'Supermercado Gran Rex', latitud: -32.48600, longitud: -58.23500, grupo: 'supermercados' },
            { nombre: 'Supermercado Día%', latitud: -32.48150, longitud: -58.23900, grupo: 'supermercados' },
            { nombre: 'Changomás (Ruta 39)', latitud: -32.48700, longitud: -58.27500, grupo: 'supermercados' }, // El más lejano
            { nombre: 'Supermercado Supremo', latitud: -32.48050, longitud: -58.23100, grupo: 'supermercados' },
            { nombre: 'Supermercado Dar', latitud: -32.48300, longitud: -58.24200, grupo: 'supermercados' }
        ];
        for (let lugar of lugaresPrueba) {
            await client.geoAdd(`turismo:${lugar.grupo}`, {
                longitude: lugar.longitud,
                latitude: lugar.latitud,
                member: lugar.nombre
            });
        }
        console.log("🌳 ¡Datos de prueba cargados y listos para el profesor!");

    } catch(e) {
        console.error("❌ Error al conectar con Redis:", e);
    }
    // --- ENDPOINT PARA AGREGAR PUNTOS ---
    app.post('/agregar-punto', async (req, res) => {
        console.log("📩 Recibiendo datos para agregar:", req.body); 
        
        try {
            const { nombre, latitud, longitud, grupo } = req.body;
            
            if (!nombre || !latitud || !longitud || !grupo) {
                return res.status(400).send({ error: "Faltan datos en el JSON" });
            }

            await client.geoAdd(`turismo:${grupo}`, {
                longitude: parseFloat(longitud),
                latitude: parseFloat(latitud),
                member: String(nombre)
            });
            
            console.log(`✅ ¡Éxito! ${nombre} guardado en turismo:${grupo}`);
            res.send({ message: `Punto agregado a ${grupo}` });

        } catch (error) {
            console.error("❌ Error interno al guardar en Redis:", error);
            res.status(500).send({ error: error.message || "Error interno del servidor" });
        }
    });

    // --- ENDPOINT PARA BUSCAR A 5KM ---

    app.get('/buscar-cerca', async (req, res) => {
        console.log("🔍 Buscando cerca de:", req.query);
        
        try {
            const { lat, lon, grupo } = req.query;
            
            if (!lat || !lon || !grupo) {
                return res.status(400).send({ error: "Faltan datos de búsqueda" });
            }

            const resultados = await client.geoSearchWith(
                `turismo:${grupo}`,
                { longitude: parseFloat(lon), latitude: parseFloat(lat) },
                { radius: 5, unit: 'km' },
                ['WITHDIST', 'WITHCOORD'], 
                { SORT: 'ASC' }           
            );
            
            console.log(`✅ Búsqueda completada. Se encontraron ${resultados.length} lugares.`);
            res.json(resultados);

        } catch (error) {
            console.error("❌ Error interno al buscar:", error);
            res.status(500).send({ error: error.message || "Error interno del servidor" });
        }
    });

    app.listen(3000, () => console.log("🚀 API corriendo en el puerto 3000"));
}

start();