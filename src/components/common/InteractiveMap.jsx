
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Button } from '@/components/ui/button';
import { LocateFixed } from 'lucide-react';

// Corrigir o problema do ícone do marcador do Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

function MapController({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom || 15);
    }
  }, [center, zoom, map]);
  return null;
}

function ClickableMarker({ position, onPositionChange, onAddressFound }) {
  const fetchAddress = useCallback(async (pos) => {
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.lat}&lon=${pos.lng}&zoom=18&addressdetails=1`);
        const data = await response.json();
        if (data && data.display_name) {
            onAddressFound(data.display_name);
        }
    } catch (error) {
        console.error("Erro na geocodificação inversa:", error);
    }
  }, [onAddressFound]);

  // Componente para capturar duplo clique no mapa
  function DoubleClickHandler() {
    useMapEvents({
      dblclick: (e) => {
        const newPos = e.latlng;
        onPositionChange(newPos);
        fetchAddress(newPos);
      },
    });
    return null;
  }
  
  useEffect(() => {
    if(position) {
        fetchAddress(position);
    }
  }, [position, fetchAddress]);
  
  return (
    <>
      <DoubleClickHandler />
      {position && <Marker position={position}></Marker>}
    </>
  );
}

export default function InteractiveMap({ initialCenter, onLocationSelect }) {
    const [center, setCenter] = useState(initialCenter || [38.7223, -9.1393]);
    const [markerPos, setMarkerPos] = useState(initialCenter); // Start with initial center or undefined

    const handlePositionChange = useCallback((newPos) => {
        setMarkerPos(newPos);
        onLocationSelect({
            latitude: newPos.lat,
            longitude: newPos.lng,
            address: '' // Será preenchido pelo onAddressFound
        });
    }, [onLocationSelect]);

    const handleAddressFound = useCallback((address) => {
        onLocationSelect(prev => ({...prev, address}));
    }, [onLocationSelect]);
    
    const locateUser = () => {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const userPos = [position.coords.latitude, position.coords.longitude];
                setCenter(userPos);
                setMarkerPos(userPos);
                 onLocationSelect({
                    latitude: userPos[0],
                    longitude: userPos[1],
                    address: ''
                });
            },
            () => {
                alert('Não foi possível obter a sua localização.');
            }
        );
    };

    useEffect(() => {
        if(initialCenter) {
            setCenter(initialCenter);
            setMarkerPos(initialCenter);
        }
    }, [initialCenter]);

  return (
    <div className="relative h-96 w-full border-2 border-gray-300 rounded-lg overflow-hidden">
        <div className="absolute top-2 left-2 z-[1000] bg-white/90 text-xs px-2 py-1 rounded shadow">
          💡 Escreva a morada ou dê duplo clique no mapa.
        </div>
        <MapContainer center={center} zoom={13} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
            <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapController center={center} zoom={15} />
            <ClickableMarker position={markerPos} onPositionChange={handlePositionChange} onAddressFound={handleAddressFound} />
        </MapContainer>
        <Button 
            size="icon" 
            onClick={locateUser}
            className="absolute top-2 right-2 z-[1000] bg-white text-gray-800 hover:bg-gray-100 border shadow"
            title="A minha localização"
        >
            <LocateFixed className="h-5 w-5" />
        </Button>
    </div>
  );
}
