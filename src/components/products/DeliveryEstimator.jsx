import React, { useState, useEffect } from 'react';
import { Warehouse, TransporterProfile, Vehicle } from '@/api/entities';
import { Skeleton } from '@/components/ui/skeleton';
import { Truck, MapPin } from 'lucide-react';

function haversineDistance(coords1, coords2) {
    function toRad(x) { return x * Math.PI / 180; }
    const R = 6371; // km
    const dLat = toRad(coords2.lat - coords1.lat);
    const dLon = toRad(coords2.lng - coords1.lng);
    const lat1 = toRad(coords1.lat);
    const lat2 = toRad(coords2.lat);

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export default function DeliveryEstimator({ product, deliveryAddress }) {
    const [estimate, setEstimate] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!product || !deliveryAddress) {
            setIsLoading(false);
            return;
        }

        const calculateEstimate = async () => {
            setIsLoading(true);
            try {
                const supplierId = product.supplier_id || product.factory_id;
                if (!supplierId) {
                    setEstimate({ error: "Fornecedor não encontrado." });
                    return;
                }

                // 1. Encontrar armazéns do fornecedor e o mais próximo
                const warehouses = await Warehouse.filter({ supplier_id: supplierId, active: true });
                if (warehouses.length === 0) {
                    setEstimate({ error: "Nenhum armazém ativo para este fornecedor." });
                    return;
                }
                
                const userCoords = { lat: deliveryAddress.latitude, lng: deliveryAddress.longitude };
                let closestWarehouse = null;
                let minDistance = Infinity;

                for (const wh of warehouses) {
                    const whCoords = { lat: wh.latitude, lng: wh.longitude };
                    const distance = haversineDistance(userCoords, whCoords);
                    if (distance < minDistance) {
                        minDistance = distance;
                        closestWarehouse = wh;
                    }
                }
                
                // 2. Encontrar o transportador mais barato
                // Simplificação: consideramos todos os veículos aprovados de todos os transportadores
                const allVehicles = await Vehicle.filter({ approved: true, active: true });
                if (allVehicles.length === 0) {
                    setEstimate({ error: "Nenhum transportador disponível."});
                    return;
                }

                let cheapestVehicle = null;
                let minCostPerKm = Infinity;
                for(const v of allVehicles) {
                    if (v.cost_per_km < minCostPerKm) {
                        minCostPerKm = v.cost_per_km;
                        cheapestVehicle = v;
                    }
                }
                
                if(!cheapestVehicle) {
                    setEstimate({ error: "Não foi possível calcular o custo."});
                    return;
                }
                
                const estimatedCost = minDistance * (cheapestVehicle.cost_per_km || 1.2); // Fallback de 1.2€/km
                
                setEstimate({
                    cost: estimatedCost,
                    time: "1-3 horas",
                    distance: minDistance
                });

            } catch (error) {
                console.error("Erro ao estimar entrega:", error);
                setEstimate({ error: "Erro ao calcular estimativa." });
            } finally {
                setIsLoading(false);
            }
        };

        calculateEstimate();

    }, [product, deliveryAddress]);

    if (isLoading) {
        return <Skeleton className="h-10 w-full" />;
    }

    if (!deliveryAddress) {
        return (
            <div className="text-xs text-center p-2 bg-gray-100 rounded-md">
                <p>Adicione um <span className="font-bold">local de entrega</span> no topo da página para ver a estimativa.</p>
            </div>
        );
    }
    
    if (!estimate || estimate.error) {
        return <div className="text-xs text-center p-2 bg-red-100 text-red-700 rounded-md">{estimate?.error || "Não foi possível estimar a entrega."}</div>;
    }

    return (
        <div className="text-xs text-center p-2 bg-blue-50 border border-blue-200 rounded-md">
            <p className="font-bold text-blue-800">
                <Truck className="w-3 h-3 inline-block mr-1" />
                Entrega estimada em {estimate.time} por ~€{estimate.cost.toFixed(2)}
            </p>
            <p className="text-blue-600">
                <MapPin className="w-3 h-3 inline-block mr-1" />
                ({estimate.distance.toFixed(1)} km do armazém mais próximo)
            </p>
        </div>
    );
}