import React, { useState, useEffect, useRef } from "react";
import { DeliveryAddress, User } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, MapPin, Save, Trash, Search } from "lucide-react";
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from 'leaflet';
import { InvokeLLM } from "@/api/integrations";

// Corrigir o problema do ícone do marcador do Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

function MapController({ position }) {
    const map = useMap();
    useEffect(() => {
        if (position) {
            map.flyTo(position, 15);
        }
    }, [position, map]);
    return null;
}

function LocationMarker({ position, setPosition }) {
    useMapEvents({
        click(e) {
            setPosition(e.latlng);
        },
    });
    return position === null ? null : <Marker position={position}></Marker>;
}

export default function DeliveryAddressManager({ currentUser, onAddressSelect, onClose }) {
  const [addresses, setAddresses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newAddressName, setNewAddressName] = useState("");
  const [addressSearch, setAddressSearch] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [position, setPosition] = useState({ lat: 38.7223, lng: -9.1393 });

  useEffect(() => {
    if (currentUser) loadAddresses();
  }, [currentUser]);

  const loadAddresses = async () => {
    const userAddresses = await DeliveryAddress.filter({ user_id: currentUser.id });
    setAddresses(userAddresses);
  };

  const handleAddressSearch = async () => {
    if (!addressSearch) return;
    setIsSearching(true);
    try {
        const prompt = `Quais são as coordenadas geográficas (latitude, longitude) para o endereço: "${addressSearch}"? Responda apenas com um JSON no formato {"lat": number, "lng": number}.`;
        const result = await InvokeLLM({ 
            prompt,
            response_json_schema: {
                type: "object",
                properties: {
                    lat: { type: "number" },
                    lng: { type: "number" }
                },
                required: ["lat", "lng"]
            }
        });
        if (result && result.lat && result.lng) {
            setPosition({ lat: result.lat, lng: result.lng });
        }
    } catch (e) {
        console.error("Erro na geocodificação:", e);
    } finally {
        setIsSearching(false);
    }
  };

  const handleSave = async () => {
    if (!newAddressName || !position) return;
    try {
      const addressToSave = {
        user_id: currentUser.id,
        name: newAddressName,
        full_address: addressSearch || `Localização (${position.lat.toFixed(4)}, ${position.lng.toFixed(4)})`,
        latitude: position.lat,
        longitude: position.lng
      };
      await DeliveryAddress.create(addressToSave);
      setShowForm(false);
      setNewAddressName("");
      setAddressSearch("");
      loadAddresses();
    } catch (error) {
      console.error("Erro ao salvar endereço:", error);
    }
  };

  const handleDelete = async (addressId) => {
    await DeliveryAddress.delete(addressId);
    loadAddresses();
  };

  return (
    <div className="p-4 space-y-6">
      {!currentUser ? (
        <p>Faça login para gerir os seus endereços.</p>
      ) : (
        <>
          <div className="space-y-3 max-h-48 overflow-y-auto">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="p-3 border rounded-lg flex items-center justify-between"
              >
                <button onClick={() => onAddressSelect(addr)} className="text-left flex-1">
                  <p className="font-semibold">{addr.name}</p>
                </button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(addr.id)}>
                  <Trash className="w-4 h-4 text-red-500" />
                </Button>
              </div>
            ))}
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="w-full">
            <Plus className="w-4 h-4 mr-2" />
            Adicionar Novo Endereço
          </Button>
          {showForm && (
            <div className="space-y-4 pt-4 border-t">
              <Input
                placeholder="Nome da Obra (ex: Casa da Praia)"
                value={newAddressName}
                onChange={(e) => setNewAddressName(e.target.value)}
              />
              <div className="flex gap-2">
                <Input
                    placeholder="Pesquise a morada aqui..."
                    value={addressSearch}
                    onChange={(e) => setAddressSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddressSearch()}
                />
                <Button onClick={handleAddressSearch} disabled={isSearching}>
                    <Search className="w-4 h-4" />
                </Button>
              </div>
              <div className="h-64 w-full border rounded-lg overflow-hidden">
                  <MapContainer 
                    center={position} 
                    zoom={13} 
                    scrollWheelZoom={true}
                    style={{ height: '100%', width: '100%' }}
                    className="z-0"
                  >
                      <TileLayer
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <MapController position={position} />
                      <LocationMarker position={position} setPosition={setPosition} />
                  </MapContainer>
              </div>
              <Button onClick={handleSave} className="w-full">
                <Save className="w-4 h-4 mr-2" />
                Salvar Endereço
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}