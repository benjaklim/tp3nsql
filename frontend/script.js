const API_URL = "http://localhost:3000";

const backgrounds = {
    cervecerias: 'images/gragas.jpg',
    universidades: 'images/DrMundo.jpg',
    farmacias: 'images/Akali.jpg',
    emergencias: 'images/shen.jpg',
    supermercados: 'images/supermercado.jpg'
};

function cambiarTematica() {
    const grupo = document.getElementById('grupo-select').value;
    const imageUrl = backgrounds[grupo];
    document.body.style.backgroundImage = `linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.35)), url('${imageUrl}')`;
}

async function buscarLugares() {
    const latInput = document.getElementById('user-lat').value;
    const lonInput = document.getElementById('user-lon').value;
    const grupo = document.getElementById('grupo-select').value;
    const resultadosDiv = document.getElementById('resultados');

    if(!latInput || !lonInput) {
        resultadosDiv.innerHTML = '<div style="text-align:center;color:#ff5252;padding:10px;">⚠️ Ingresa tu ubicación.</div>';
        return;
    }

    const userLat = parseFloat(latInput);
    const userLon = parseFloat(lonInput);

    resultadosDiv.innerHTML = '<div style="text-align:center;color:#aaa;padding:10px;">Buscando en Redis...</div>';

    try {
        const response = await fetch(`${API_URL}/buscar-cerca?lat=${userLat}&lon=${userLon}&grupo=${grupo}`);
        
        if (!response.ok) throw new Error('Error en la API');
        
        const lugares = await response.json();
        resultadosDiv.innerHTML = ""; 

        if (lugares.length === 0) {
            resultadosDiv.innerHTML = '<div style="text-align:center;color:#ff5252;padding:10px;">No hay puntos a menos de 5km.</div>';
            return;
        }

        lugares.forEach(lugar => {
            resultadosDiv.innerHTML += `
                <div class="result-item">
                    <span class="lugar-nombre">${lugar.member}</span>
                    <span class="lugar-dist">${parseFloat(lugar.distance).toFixed(2)} km</span>
                </div>
            `;
        });

    } catch (error) {
        console.error(error);
        resultadosDiv.innerHTML = '<div style="text-align:center;color:#ff5252;padding:10px;">Error de conexión con el Backend.</div>';
    }
}

async function agregarLugar() {
    const nombre = document.getElementById('add-nombre').value;
    const lat = document.getElementById('add-lat').value;
    const lon = document.getElementById('add-lon').value;
    const grupo = document.getElementById('add-grupo').value; 

    if(!nombre || !lat || !lon || grupo === "") {
        alert("⚠️ Por favor completá todos los campos y seleccioná una categoría.");
        return;
    }

    const datosNuevoLugar = {
        nombre: nombre,
        latitud: parseFloat(lat),
        longitud: parseFloat(lon),
        grupo: grupo
    };

    try {
        const response = await fetch(`${API_URL}/agregar-punto`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datosNuevoLugar)
        });
        
        if(response.ok) {
            alert(`✅ ¡Éxito! "${nombre}" se guardó en la categoría ${grupo}.`);
            
            document.getElementById('add-nombre').value = '';
            document.getElementById('add-lat').value = '';
            document.getElementById('add-lon').value = '';
            document.getElementById('add-grupo').value = ''; 
        } else {
            alert("❌ Ocurrió un error al guardar en Redis.");
        }

    } catch (error) {
        console.error(error);
        alert("❌ Error de conexión con el Backend.");
    }
}

window.onload = cambiarTematica;