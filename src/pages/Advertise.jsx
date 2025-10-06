import React, { useState, useEffect } from "react";
import { Advertisement, SiteSettings } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowRight, Zap, CreditCard, Calendar } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AdvertisePage() {
  const [selectedPosition, setSelectedPosition] = useState(null);
  const [bookedSlots, setBookedSlots] = useState({});
  const [message, setMessage] = useState("");
  const [siteSettings, setSiteSettings] = useState({ marketplace_commission: 5 });
  const [isProcessing, setIsProcessing] = useState(false);

  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
  const currentMonthLabel = new Date().toLocaleString('pt-PT', { month: 'long', year: 'numeric' });

  const adPositions = {
    center_featured: { 
      name: "Destaque Principal (Centro)", 
      price: 500, 
      desc: "A posição de maior visibilidade na homepage - destaque máximo para a sua marca." 
    },
    left_carousel: { 
      name: "Carrossel Esquerdo", 
      price: 250, 
      desc: "Anúncio rotativo na barra lateral esquerda - boa visibilidade constante." 
    },
    right_carousel: { 
      name: "Carrossel Direito", 
      price: 250, 
      desc: "Anúncio rotativo na barra lateral direita - exposição premium." 
    },
  };

  useEffect(() => {
    const fetchBookedSlots = async () => {
        try {
            const ads = await Advertisement.filter({ 
              month_year: currentMonth,
              is_exclusive: true 
            });
            
            const bookings = {};
            ads.forEach(ad => {
                if (!bookings[ad.month_year]) {
                    bookings[ad.month_year] = [];
                }
                bookings[ad.month_year].push(ad.ad_type);
            });
            setBookedSlots(bookings);

            const settings = await SiteSettings.list();
            if (settings.length > 0) {
                setSiteSettings(settings[0]);
            }
        } catch (error) {
            console.error("Erro ao buscar anúncios:", error);
        }
    };
    fetchBookedSlots();
  }, [currentMonth]);

  const handleSelectPosition = (position) => {
    setSelectedPosition(position);
  };

  const isSlotBooked = (position) => {
    return bookedSlots[currentMonth] && bookedSlots[currentMonth].includes(position);
  };
  
  const handlePurchase = async () => {
      if (!selectedPosition) {
          setMessage("Por favor, selecione uma posição primeiro.");
          return;
      }
      
      if (isSlotBooked(selectedPosition)) {
          setMessage("Esta posição já está ocupada para este mês.");
          return;
      }
      
      setIsProcessing(true);
      setMessage("A processar a sua compra...");
      
      try {
        await Advertisement.create({
            title: `Publicidade ${adPositions[selectedPosition].name}`,
            description: "Adicione as suas imagens e descrição no seu painel de fornecedor.",
            advertiser_id: "current_user_id", // Será substituído pelo sistema
            ad_type: selectedPosition,
            month_year: currentMonth,
            is_exclusive: true,
            start_date: new Date().toISOString().split('T')[0],
            end_date: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0],
            image_urls: [] // Inicia com um array de imagens vazio
        });

        setMessage(`Sucesso! Comprou "${adPositions[selectedPosition].name}" para ${currentMonthLabel}.`);
        
        setBookedSlots(prev => ({
            ...prev,
            [currentMonth]: [...(prev[currentMonth] || []), selectedPosition]
        }));
        setSelectedPosition(null);

      } catch (error) {
          console.error("Erro ao processar compra:", error);
          setMessage("Ocorreu um erro ao processar a compra. Tente novamente.");
      } finally {
          setIsProcessing(false);
      }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-block bg-gradient-to-r from-blue-600 to-purple-600 p-4 rounded-full mb-4">
            <Zap className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Mantenha a Sua Marca em Destaque
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Destaque a sua empresa no Construpreço e alcance milhares de profissionais todos os dias.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-800 rounded-lg">
            <Calendar className="w-5 h-5" />
            <span className="font-semibold">Disponível para: {currentMonthLabel}</span>
          </div>
        </div>

        {message && (
            <Alert className={`mb-8 max-w-3xl mx-auto ${message.includes('Sucesso') ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
                <AlertDescription>{message}</AlertDescription>
            </Alert>
        )}

        {/* Posições Disponíveis */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          {Object.entries(adPositions).map(([key, ad]) => {
            const isBooked = isSlotBooked(key);
            const isSelected = selectedPosition === key;
            
            return (
              <Card 
                key={key} 
                className={`transition-all duration-200 cursor-pointer ${
                  isBooked ? 'opacity-50 cursor-not-allowed' : 
                  isSelected ? 'border-blue-500 border-2 shadow-xl ring-2 ring-blue-200' : 
                  'hover:shadow-lg hover:border-gray-300'
                }`}
                onClick={() => !isBooked && handleSelectPosition(key)}
              >
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Zap className="w-6 h-6 text-blue-600" />
                      {ad.name}
                    </div>
                    {isBooked && (
                      <span className="text-sm bg-red-100 text-red-800 px-2 py-1 rounded-full">
                        Ocupado
                      </span>
                    )}
                  </CardTitle>
                  <CardDescription>{ad.desc}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-4">
                    €{ad.price}
                    <span className="text-lg font-normal text-gray-500">/mês</span>
                  </div>
                  
                  {isSelected && !isBooked && (
                    <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">Total a pagar:</span>
                        <span className="text-xl font-bold text-blue-600">€{ad.price}</span>
                      </div>
                      <div className="text-sm text-gray-600 mb-4">
                        Válido para todo o mês de {currentMonthLabel}
                      </div>
                      <Button 
                        onClick={handlePurchase} 
                        disabled={isProcessing}
                        className="w-full bg-blue-600 hover:bg-blue-700"
                      >
                        <CreditCard className="w-4 h-4 mr-2" />
                        {isProcessing ? 'A processar...' : 'Comprar Agora'}
                      </Button>
                    </div>
                  )}
                  
                  {isBooked && (
                    <div className="mt-4 p-4 bg-red-50 rounded-lg">
                      <p className="text-red-700 text-sm font-medium">
                        Esta posição já foi adquirida para {currentMonthLabel}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Informações Importantes */}
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle>Informações Importantes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold mb-2">✅ O que está incluído:</h3>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Posição exclusiva durante todo o mês</li>
                  <li>• Relatório detalhado de impressões</li>
                  <li>• Suporte técnico incluído</li>
                  <li>• Otimização para dispositivos móveis</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2">📋 Processo:</h3>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Selecione a posição desejada</li>
                  <li>• Efetue o pagamento seguro</li>
                  <li>• Envie o material publicitário</li>
                  <li>• Acompanhe os resultados em tempo real</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}