import json

data = {
  "operadores": [
    {
      "nombre": "Höegh Autoliners",
      "color": "#1A5F7A",
      "rutas": [
        {
          "id": "RORO-HOEGH-001",
          "region": "Atlántico / Golfo",
          "origen": "Baltimore, MD",
          "destino": "Santo Tomás de Castilla, Guatemala",
          "modalidad": "RO-RO",
          "tipo_vehiculo": "Autos, Maquinaria Pesada, Camiones",
          "estado": "Confirmada",
          "tarifa": "$1,450",
          "frecuencia": "Quincenal",
          "transit_time": "12 días",
          "pickup": True,
          "cargos_origen": "$150",
          "cargos_destino": "$200",
          "inland": "$500",
          "terminal_recepcion": "Dundalk Marine Terminal",
          "fecha_actualizacion": "2026-08-15",
          "waypoints": [
            { "nodo": "Baltimore, MD", "coordinates": [-76.6122, 39.2904], "tipo": "Origen" },
            { "nodo": "Navegación", "coordinates": [-74.0, 37.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-75.0, 32.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-79.0, 27.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-81.0, 24.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-85.0, 22.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-87.0, 18.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Santo Tomás de Castilla, GT", "coordinates": [-88.6146, 15.6888], "tipo": "Destino" }
          ]
        },
        {
          "id": "RORO-HOEGH-002",
          "region": "Atlántico / Golfo",
          "origen": "New York / Newark, NJ",
          "destino": "Puerto Cortés, Honduras",
          "modalidad": "RO-RO",
          "tipo_vehiculo": "Autos, Camiones Pequeños",
          "estado": "En evaluación",
          "tarifa": "Consultar",
          "frecuencia": "Mensual",
          "transit_time": "14 días",
          "pickup": False,
          "cargos_origen": "N/A",
          "cargos_destino": "N/A",
          "inland": "N/A",
          "terminal_recepcion": "Port Newark",
          "fecha_actualizacion": "2026-08-10",
          "waypoints": [
            { "nodo": "New York / Newark, NJ", "coordinates": [-74.1724, 40.7357], "tipo": "Origen" },
            { "nodo": "Navegación", "coordinates": [-73.0, 38.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-75.0, 32.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-79.0, 27.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-81.0, 24.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-85.0, 22.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-87.0, 18.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Puerto Cortés, HN", "coordinates": [-87.9510, 15.8458], "tipo": "Destino" }
          ]
        }
      ]
    },
    {
      "nombre": "Wallenius Wilhelmsen",
      "color": "#E55934",
      "rutas": [
        {
          "id": "RORO-WW-001",
          "region": "Pacífico",
          "origen": "Los Angeles / Long Beach, CA",
          "destino": "Acajutla, El Salvador",
          "modalidad": "RO-RO",
          "tipo_vehiculo": "Maquinaria Agrícola, Autos",
          "estado": "Confirmada",
          "tarifa": "$1,600",
          "frecuencia": "Mensual",
          "transit_time": "18 días",
          "pickup": True,
          "cargos_origen": "$180",
          "cargos_destino": "$220",
          "inland": "$0",
          "terminal_recepcion": "Port of Long Beach - Pier T",
          "fecha_actualizacion": "2026-08-17",
          "waypoints": [
            { "nodo": "Los Angeles / Long Beach, CA", "coordinates": [-118.2164, 33.7541], "tipo": "Origen" },
            { "nodo": "Navegación", "coordinates": [-119.0, 33.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-117.0, 30.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-112.0, 22.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-106.0, 18.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-100.0, 14.5], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-93.0, 13.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Acajutla, SV", "coordinates": [-89.8333, 13.5833], "tipo": "Destino" }
          ]
        },
        {
          "id": "RORO-WW-002",
          "region": "Pacífico",
          "origen": "Tacoma, WA",
          "destino": "Corinto, Nicaragua",
          "modalidad": "RO-RO",
          "tipo_vehiculo": "High & Heavy, Breakbulk",
          "estado": "No confirmada",
          "tarifa": "Sin tarifa disponible",
          "frecuencia": "Por demanda",
          "transit_time": "N/A",
          "pickup": False,
          "cargos_origen": "N/A",
          "cargos_destino": "N/A",
          "inland": "N/A",
          "terminal_recepcion": "Port of Tacoma",
          "fecha_actualizacion": "2026-08-01",
          "waypoints": [
            { "nodo": "Tacoma, WA", "coordinates": [-122.4443, 47.2529], "tipo": "Origen" },
            { "nodo": "Navegación", "coordinates": [-125.0, 48.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-126.0, 35.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-117.0, 30.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-112.0, 22.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-100.0, 14.5], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Corinto, NI", "coordinates": [-87.1667, 12.4833], "tipo": "Destino" }
          ]
        }
      ]
    },
    {
      "nombre": "Grimaldi / ACL",
      "color": "#F9C22E",
      "rutas": [
        {
          "id": "RORO-GRIM-001",
          "region": "Atlántico / Golfo",
          "origen": "Jacksonville, FL",
          "destino": "Santo Tomás de Castilla, Guatemala",
          "modalidad": "RO-RO",
          "tipo_vehiculo": "Autos, Vans",
          "estado": "Confirmada",
          "tarifa": "$1,100",
          "frecuencia": "Semanal",
          "transit_time": "6 días",
          "pickup": True,
          "cargos_origen": "$100",
          "cargos_destino": "$150",
          "inland": "$400",
          "terminal_recepcion": "Blount Island",
          "fecha_actualizacion": "2026-08-16",
          "waypoints": [
            { "nodo": "Jacksonville, FL", "coordinates": [-81.6557, 30.3322], "tipo": "Origen" },
            { "nodo": "Navegación", "coordinates": [-80.0, 28.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-81.0, 24.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-85.0, 22.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-87.0, 18.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Santo Tomás de Castilla, GT", "coordinates": [-88.6146, 15.6888], "tipo": "Destino" }
          ]
        }
      ]
    },
    {
      "nombre": "NYK Line",
      "color": "#4A90E2",
      "rutas": [
        {
          "id": "RORO-NYK-001",
          "region": "Pacífico",
          "origen": "San Diego, CA",
          "destino": "Puerto Quetzal, Guatemala",
          "modalidad": "RO-RO",
          "tipo_vehiculo": "Autos Nuevos, Maquinaria",
          "estado": "Confirmada",
          "tarifa": "$1,350",
          "frecuencia": "Mensual",
          "transit_time": "10 días",
          "pickup": False,
          "cargos_origen": "$120",
          "cargos_destino": "$190",
          "inland": "$200",
          "terminal_recepcion": "National City Marine Terminal",
          "fecha_actualizacion": "2026-08-14",
          "waypoints": [
            { "nodo": "San Diego, CA", "coordinates": [-117.1611, 32.7157], "tipo": "Origen" },
            { "nodo": "Navegación", "coordinates": [-117.5, 30.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-112.0, 22.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-106.0, 18.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-100.0, 14.5], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-93.0, 13.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Puerto Quetzal, GT", "coordinates": [-90.7937, 13.9270], "tipo": "Destino" }
          ]
        }
      ]
    },
    {
      "nombre": "Cargomax",
      "color": "#9B59B6",
      "rutas": [
        {
          "id": "RORO-CMAX-001",
          "region": "Atlántico / Golfo",
          "origen": "Houston, TX",
          "destino": "Santo Tomás de Castilla, Guatemala",
          "modalidad": "RO-RO",
          "tipo_vehiculo": "Camiones, Equipo Pesado, Buses",
          "estado": "Confirmada",
          "tarifa": "$1,800",
          "frecuencia": "Quincenal",
          "transit_time": "5 días",
          "pickup": True,
          "cargos_origen": "$200",
          "cargos_destino": "$250",
          "inland": "$600",
          "terminal_recepcion": "Port of Houston",
          "fecha_actualizacion": "2026-08-17",
          "waypoints": [
            { "nodo": "Houston, TX", "coordinates": [-95.3698, 29.7604], "tipo": "Origen" },
            { "nodo": "Navegación", "coordinates": [-93.0, 26.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-90.0, 24.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-86.0, 22.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Navegación", "coordinates": [-87.0, 18.0], "tipo": "Navegacion", "isPort": False },
            { "nodo": "Santo Tomás de Castilla, GT", "coordinates": [-88.6146, 15.6888], "tipo": "Destino" }
          ]
        }
      ]
    }
  ]
}

with open('./frontend/src/data/roroRoutes.json', 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
print("roroRoutes.json updated successfully.")
