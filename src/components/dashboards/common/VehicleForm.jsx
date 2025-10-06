
import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { UploadFile } from "@/api/integrations"; // New import
import { Upload, Shield, X, Loader2 } from 'lucide-react'; // Modified imports

export default function VehicleForm({ initialVehicle, onSubmit, onCancel }) {
    const [vehicle, setVehicle] = useState({});
    const [uploading, setUploading] = useState(false); // New state for file upload

    useEffect(() => {
        setVehicle(initialVehicle || {
            // Initialize all vehicle properties, including new ones, with default values
            vehicle_type: 'van',
            license_plate: '',
            brand: '',
            model: '',
            year: '',
            max_weight_kg: '',
            max_volume_m3: '',
            has_crane: false,
            crane_reach_meters: '',
            crane_capacity_kg: '',
            has_tipper_truck: false, // New field
            has_side_tipper: false, // New field
            pricing_model: 'per_km',
            base_freight_price: '',
            price_per_km: '',
            // price_per_kg: '', // Removed from form, keeping for initial state clarity but will be ignored if not used
            // price_per_m3: '', // Removed from form, keeping for initial state clarity but will be ignored if not used
            crane_hourly_rate: '',
            // helper_hourly_rate: '', // Removed from form, keeping for initial state clarity but will be ignored if not used
            minimum_charge: '',
            specialized_for: [],
            insurance_url: '',
        });
    }, [initialVehicle]);

    const handleChange = (field, value) => {
        setVehicle(prev => ({ ...prev, [field]: value }));
    };

    const handleSpecializationChange = (spec) => {
        const current = vehicle.specialized_for || [];
        const updated = current.includes(spec)
            ? current.filter(s => s !== spec)
            : [...current, spec];
        handleChange('specialized_for', updated);
    };

    // New handler for file uploads
    const handleFileChange = async (e, field) => {
        const file = e.target.files[0];
        if (!file) return;
        setUploading(true);
        try {
            // Assuming UploadFile is an async function that returns { file_url: string }
            const { file_url } = await UploadFile({ file });
            handleChange(field, file_url);
        } catch (error) {
            console.error("Upload error:", error);
            // TODO: Add user-friendly error notification
        } finally {
            setUploading(false);
        }
    };

    // Handler to remove an uploaded file
    const handleFileRemove = (field) => {
        handleChange(field, ''); // Clear the URL for the field
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit(vehicle);
    };

    return (
        <Card className="my-6">
            <CardHeader>
                <CardTitle>{vehicle.id ? "Editar Veículo" : "Adicionar Novo Veículo"}</CardTitle>
                <CardDescription>Preencha os detalhes, capacidades e tabela de preços para este veículo.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6"> {/* Outer form styling changed */}
                    {/* Vehicle Details Section - content moved directly under main CardContent */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div><Label>Matrícula</Label><Input value={vehicle.license_plate || ''} onChange={(e) => handleChange('license_plate', e.target.value)} required /></div>
                        <div><Label>Marca</Label><Input value={vehicle.brand || ''} onChange={(e) => handleChange('brand', e.target.value)} /></div>
                        <div><Label>Modelo</Label><Input value={vehicle.model || ''} onChange={(e) => handleChange('model', e.target.value)} /></div>
                        <div><Label>Ano</Label><Input type="number" value={vehicle.year || ''} onChange={(e) => handleChange('year', e.target.value)} /></div>
                        <div><Label>Peso Máx (kg)</Label><Input type="number" value={vehicle.max_weight_kg || ''} onChange={(e) => handleChange('max_weight_kg', e.target.value)} required /></div>
                        <div><Label>Volume Máx (m³)</Label><Input type="number" value={vehicle.max_volume_m3 || ''} onChange={(e) => handleChange('max_volume_m3', e.target.value)} required /></div>
                    </div>

                    <div>
                        <Label>Tipo de Veículo</Label>
                        <Select value={vehicle.vehicle_type || ""} onValueChange={(value) => handleChange('vehicle_type', value)}>
                            <SelectTrigger><SelectValue placeholder="Selecione o tipo..." /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="motorcycle">Mota</SelectItem>
                                <SelectItem value="car">Carro</SelectItem>
                                <SelectItem value="pickup">Pickup</SelectItem>
                                <SelectItem value="van">Carrinha</SelectItem>
                                <SelectItem value="truck">Camião</SelectItem>
                                <SelectItem value="truck_with_crane">Camião com Grua</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center space-x-2">
                            <Checkbox id="has_crane" checked={vehicle.has_crane || false} onCheckedChange={(checked) => handleChange('has_crane', checked)} />
                            <Label htmlFor="has_crane">Tem Grua?</Label>
                        </div>
                         <div className="flex items-center space-x-2">
                            <Checkbox id="has_tipper_truck" checked={vehicle.has_tipper_truck || false} onCheckedChange={(checked) => handleChange('has_tipper_truck', checked)} />
                            <Label htmlFor="has_tipper_truck">Tem Báscula?</Label>
                        </div>
                        {vehicle.has_tipper_truck && (
                            <div className="flex items-center space-x-2 col-span-full"> {/* col-span-full to ensure it spans across columns if grid is applied */}
                                <Checkbox id="has_side_tipper" checked={vehicle.has_side_tipper || false} onCheckedChange={(checked) => handleChange('has_side_tipper', checked)} />
                                <Label htmlFor="has_side_tipper">Báscula Trilateral (vira para os lados)</Label>
                            </div>
                        )}
                    </div>

                    {vehicle.has_crane && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-md">
                            <div><Label>Alcance da Grua (m)</Label><Input type="number" value={vehicle.crane_reach_meters || ''} onChange={(e) => handleChange('crane_reach_meters', e.target.value)} /></div>
                            <div><Label>Capacidade da Grua (kg)</Label><Input type="number" value={vehicle.crane_capacity_kg || ''} onChange={(e) => handleChange('crane_capacity_kg', e.target.value)} /></div>
                        </div>
                    )}
                    
                    {/* Seção de Preços do Veículo - Now a nested Card */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Tabela de Preços do Veículo</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <Label>Modelo de Preço</Label>
                                <Select value={vehicle.pricing_model || ""} onValueChange={(value) => handleChange('pricing_model', value)}>
                                    <SelectTrigger><SelectValue placeholder="Selecione o modelo..." /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="per_km">Preço por KM</SelectItem>
                                        <SelectItem value="per_freight">Preço por Frete (Viagem)</SelectItem>
                                        <SelectItem value="hybrid">Híbrido (Base + KM)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4"> {/* Grid columns changed from 3 to 2 */}
                                <div>
                                    <Label>Preço por KM (€)</Label>
                                    <Input type="number" step="0.01" placeholder="1.20" value={vehicle.price_per_km || ''} onChange={(e) => handleChange('price_per_km', parseFloat(e.target.value))} />
                                </div>
                                <div>
                                    <Label>Preço Base por Frete (€)</Label>
                                    <Input type="number" step="0.01" placeholder="25.00" value={vehicle.base_freight_price || ''} onChange={(e) => handleChange('base_freight_price', parseFloat(e.target.value))} />
                                </div>
                                <div>
                                    <Label>Taxa de Grua (€/hora)</Label>
                                    <Input type="number" step="0.01" placeholder="50.00" value={vehicle.crane_hourly_rate || ''} onChange={(e) => handleChange('crane_hourly_rate', parseFloat(e.target.value))} disabled={!vehicle.has_crane} />
                                </div>
                                {/* Removed 'Taxa Horária Ajudante (€/h)' input */}
                                <div>
                                    <Label>Custo Mínimo por Entrega (€)</Label>
                                    <Input type="number" step="0.01" placeholder="15.00" value={vehicle.minimum_charge || ''} onChange={(e) => handleChange('minimum_charge', parseFloat(e.target.value))} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Specializations and Documents Section - Now a nested Card */}
                    <Card>
                        <CardHeader><CardTitle className="text-base">Especializações e Documentos</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                             <div>
                                <Label>Este veículo é especializado em:</Label>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                                     {[
                                        { value: "roofing", label: "Telhas/Coberturas" },
                                        { value: "steel_beams", label: "Vigas de Aço" },
                                        { value: "heavy_machinery", label: "Maquinaria" },
                                        { value: "fragile_materials", label: "Materiais Frágeis" },
                                        { value: "bulk_materials", label: "Granel" },
                                        { value: "hazardous", label: "Perigosos" }
                                      ].map(spec => (
                                        <div key={spec.value} className="flex items-center gap-2">
                                            <Checkbox 
                                                id={`spec-${spec.value}`}
                                                checked={(vehicle.specialized_for || []).includes(spec.value)}
                                                onCheckedChange={() => handleSpecializationChange(spec.value)}
                                            />
                                            <Label htmlFor={`spec-${spec.value}`} className="text-sm font-normal">{spec.label}</Label>
                                        </div>
                                      ))}
                                </div>
                            </div>
                            <div>
                                <Label className="flex items-center gap-2"><Shield className="w-4 h-4"/> Seguro de Transporte do Veículo*</Label>
                                {vehicle.insurance_url ? (
                                    <div className="flex items-center justify-between p-2 border rounded-md mt-1 bg-gray-50">
                                        <span className="text-sm text-gray-700 truncate">{vehicle.insurance_url.split('/').pop()}</span>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleFileRemove('insurance_url')}
                                            className="ml-2"
                                        >
                                            <X className="w-4 h-4 text-red-500" />
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="relative mt-1">
                                        <Input
                                            id="insurance_file_upload"
                                            type="file"
                                            accept=".pdf,.jpg,.png"
                                            className="hidden" // Hide default file input
                                            onChange={(e) => handleFileChange(e, 'insurance_url')}
                                            disabled={uploading}
                                        />
                                        <Label
                                            htmlFor="insurance_file_upload"
                                            className={`flex items-center justify-center w-full p-2 border rounded-md cursor-pointer ${uploading ? 'bg-gray-100 text-gray-400' : 'hover:bg-gray-50'}`}
                                        >
                                            {uploading ? (
                                                <>
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Carregando...
                                                </>
                                            ) : (
                                                <>
                                                    <Upload className="mr-2 h-4 w-4" />
                                                    Carregar Ficheiro
                                                </>
                                            )}
                                        </Label>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <div className="flex justify-end gap-3 pt-4"> {/* Styling adjusted */}
                        <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
                        <Button type="submit">Guardar Veículo</Button> {/* Button text updated */}
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
