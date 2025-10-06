import React, { useState, useEffect } from 'react';
import { User, Product, Order, Vehicle, SiteSettings } from '@/api/entities';
import { UploadFile } from "@/api/integrations";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle } from 'lucide-react';

export default function AdminPage() {
    const [settings, setSettings] = useState({ logo_url: "", sponsored_product_fee: 0.20, logo_gallery: [] });
    const [settingsId, setSettingsId] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');

    const loadSettings = async () => {
        try {
            const siteSettings = await SiteSettings.list();
            if (siteSettings.length > 0) {
                setSettings(siteSettings[0]);
                setSettingsId(siteSettings[0].id);
            }
        } catch (e) {
            console.error("Erro ao carregar configurações", e);
        }
    };

    useEffect(() => {
        loadSettings();
    }, []);

    const handleSettingsChange = (field, value) => {
        setSettings(prev => ({ ...prev, [field]: value }));
    };
    
    const handleLogoUpload = async (file) => {
        if (!file) return;
        setIsSaving(true);
        try {
            const { file_url } = await UploadFile({ file });
            const updatedGallery = [...(settings.logo_gallery || []), file_url];
            setSettings(prev => ({...prev, logo_gallery: updatedGallery }));
        } catch (error) {
            setMessage("Erro ao carregar o logo.");
        } finally {
            setIsSaving(false);
        }
    };

    const handleSaveSettings = async () => {
        setIsSaving(true);
        setMessage('');
        try {
            const dataToSave = {
                ...settings,
                logo_gallery: settings.logo_gallery || []
            };
            if (settingsId) {
                await SiteSettings.update(settingsId, dataToSave);
            } else {
                const newSettings = await SiteSettings.create(dataToSave);
                setSettingsId(newSettings.id);
            }
            setMessage('Configurações salvas com sucesso!');
        } catch (error) {
            setMessage('Erro ao salvar configurações.');
        } finally {
            setIsSaving(false);
        }
    };

    const setActiveLogo = (url) => {
        setSettings(prev => ({...prev, logo_url: url}));
    };

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <h1 className="text-3xl font-bold mb-8">Painel de Administração</h1>
            <Tabs defaultValue="settings">
                <TabsList><TabsTrigger value="settings">Configurações do Site</TabsTrigger></TabsList>
                <TabsContent value="settings">
                    <Card>
                        <CardHeader><CardTitle>Configurações Gerais</CardTitle></CardHeader>
                        <CardContent className="space-y-6">
                            {message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}
                            <div className="space-y-2">
                                <Label>Taxa de Destaque de Produto (€)</Label>
                                <Input type="number" step="0.01" value={settings.sponsored_product_fee} onChange={(e) => handleSettingsChange('sponsored_product_fee', parseFloat(e.target.value))} />
                            </div>
                            <div className="space-y-2">
                                <Label>Galeria de Logos</Label>
                                <div className="grid grid-cols-4 gap-4">
                                    {(settings.logo_gallery || []).map(url => (
                                        <div key={url} className={`relative border-2 rounded-lg p-2 cursor-pointer ${settings.logo_url === url ? 'border-blue-500' : 'border-transparent'}`} onClick={() => setActiveLogo(url)}>
                                            <img src={url} alt="logo" className="h-20 w-auto object-contain" />
                                            {settings.logo_url === url && <CheckCircle className="absolute top-1 right-1 w-5 h-5 text-blue-600 bg-white rounded-full" />}
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Carregar Novo Logo</Label>
                                <Input type="file" accept="image/*" onChange={(e) => handleLogoUpload(e.target.files[0])} />
                            </div>
                            <Button onClick={handleSaveSettings} disabled={isSaving}>{isSaving ? 'Salvando...' : 'Salvar Configurações'}</Button>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}