import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

// Fix Leaflet's default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

export default function RadiusMapSelector({ center, radius, onRadiusChange }) {
  const [mapRadius, setMapRadius] = useState(radius * 1000); // Convert km to meters for map

  useEffect(() => {
    setMapRadius(radius * 1000);
  }, [radius]);

  const handleSliderChange = (value) => {
    onRadiusChange(value[0]);
  };
  
  const handleInputChange = (e) => {
    const value = Number(e.target.value);
    if (value >= 0) {
      onRadiusChange(value);
    }
  };

  return (
    <div className="space-y-4">
      <div className="h-64 w-full rounded-lg overflow-hidden border z-0">
        <MapContainer center={[center.lat, center.lng]} zoom={10} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[center.lat, center.lng]} />
          <Circle center={[center.lat, center.lng]} radius={mapRadius} pathOptions={{ color: 'blue' }} />
        </MapContainer>
      </div>
      <div className="space-y-2">
        <div className="flex justify-between items-center">
            <Label htmlFor="radius-input">Raio de Entrega (km)</Label>
            <Input
                id="radius-input"
                type="number"
                value={radius}
                onChange={handleInputChange}
                className="w-24"
            />
        </div>
        <Slider
          value={[radius]}
          onValueChange={handleSliderChange}
          max={200}
          step={1}
        />
      </div>
    </div>
  );
}