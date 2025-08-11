window.onload = function() {
    const getLocationBtn = document.getElementById('getLocationBtn');
    const mapaDiv = document.getElementById('mapa');
    const locationSelect = document.getElementById('locationSelect');
    let map;

    getLocationBtn.addEventListener('click', function() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(showPosition, showError);
        } else {
            alert("Geolocalização não é suportada por este navegador.");
        }
    });

    function showPosition(position) {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const selectedType = locationSelect.value;

        if (!map) {
            map = L.map('mapa').setView([lat, lon], 13);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: 'Map data © <a href="https://openstreetmap.org">OpenStreetMap</a> contributors'
            }).addTo(map);
        } else {
            map.setView([lat, lon], 13);
            // Remove todos os marcadores anteriores
            map.eachLayer(function(layer) {
                if (layer instanceof L.Marker) {
                    map.removeLayer(layer);
                }
            });
        }

        L.marker([lat, lon]).addTo(map)
            .bindPopup("Você está aqui!")
            .openPopup();

        fetchNearbyPlaces(lat, lon, selectedType);
    }

    function fetchNearbyPlaces(lat, lon, type) {
        if (!type) return; // Não busca se não selecionar

        // Mapeamento dos tipos para tags do OSM
        const amenityMap = {
            restaurante: "restaurant",
            shopping: "mall",
            hospital: "hospital",
            escola: "school",
            banco: "bank",
            farmacia: "pharmacy",
            posto: "fuel",
            academia: "gym",
            mercado: "supermarket",
            padaria: "bakery",
            igreja: "place_of_worship"
        };

        const amenityTag = amenityMap[type];
        if (!amenityTag) return;

        const overpassUrl = "https://overpass-api.de/api/interpreter";
        const query = `
            [out:json];
            (
              node(around:1000,${lat},${lon})[amenity=${amenityTag}];
              way(around:1000,${lat},${lon})[amenity=${amenityTag}];
              relation(around:1000,${lat},${lon})[amenity=${amenityTag}];
            );
            out center;
        `;

        fetch(overpassUrl, {
            method: "POST",
            body: query
        })
        .then(response => response.json())
        .then(data => {
            data.elements.forEach(element => {
                let elLat = element.lat || (element.center && element.center.lat);
                let elLon = element.lon || (element.center && element.center.lon);
                let name = element.tags.name || "Local sem nome";
                let amenity = element.tags.amenity || "Amenidade desconhecida";

                if (elLat && elLon) {
                    L.marker([elLat, elLon]).addTo(map)
                        .bindPopup(`<b>${name}</b><br/>Tipo: ${amenity}`);
                }
            });
        })
        .catch(error => console.error('Erro ao buscar locais próximos:', error));
    }

    function showError(error) {
        switch(error.code) {
            case error.PERMISSION_DENIED:
                alert("Usuário negou a solicitação de Geolocalização.");
                break;
            case error.POSITION_UNAVAILABLE:
                alert("As informações de localização não estão disponíveis.");
                break;
            case error.TIMEOUT:
                alert("A solicitação para obter a localização expirou.");
                break;
            case error.UNKNOWN_ERROR:
                alert("Ocorreu um erro desconhecido.");
                break;
        }
    }
}