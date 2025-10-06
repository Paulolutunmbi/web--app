
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { User, Product, Warehouse, Vehicle, TransporterProfile } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, X, Send, MapPin, ShoppingCart, Truck, Package } from 'lucide-react';
import { createPageUrl } from '@/utils';

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasGreeted, setHasGreeted] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatState, setChatState] = useState('greeting'); // 'greeting', 'product_search_direct', 'product_search', 'delivery_requirements', 'final_actions'
  const [userLocation, setUserLocation] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const addBotMessage = useCallback((message, options = {}) => {
    setMessages(prev => [...prev, {
      id: Date.now(),
      text: message,
      isBot: true,
      timestamp: new Date().toLocaleTimeString(),
      ...options
    }]);
  }, []);

  // Auto-open chatbot after 3 seconds
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      if (controller.signal.aborted) return;
        setIsOpen(true);
        setHasGreeted(true);
        addBotMessage("👋 Olá! Bem-vindo ao Construpreço! 🚚");
        setTimeout(() => {
          addBotMessage("Posso ajudá-lo a encontrar os melhores materiais de construção com entrega rápida?");
        }, 1000);
        setTimeout(() => {
          addBotMessage("Para começar, diga-me o que procura:");
          setChatState('product_search_direct'); // New initial state for direct product search
        }, 2000);
      }, 3000);
    return () => {
      controller.abort();
      clearTimeout(timer);
    }
  }, [addBotMessage]);

  const addUserMessage = useCallback((message) => {
    setMessages(prev => [...prev, {
      id: Date.now(),
      text: message,
      isBot: false,
      timestamp: new Date().toLocaleTimeString()
    }]);
  }, []);

  const geocodeLocation = async (locationText) => {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationText + ', Portugal')}&limit=1`);
      const data = await response.json();
      if (data && data.length > 0) {
        return {
          address: data[0].display_name,
          latitude: parseFloat(data[0].lat),
          longitude: parseFloat(data[0].lon),
          city: data[0].address?.city || data[0].address?.town || data[0].address?.village || locationText
        };
      }
      return null;
    } catch (error) {
      console.error('Erro na geocodificação:', error);
      return null;
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of the Earth in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lat2 - lat1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const searchProductsWithLocationPricing = async (query, signal) => {
    try {
      const products = await Product.filter({ approved: true }, '', 0, { signal });
      const warehouses = await Warehouse.filter({ active: true }, '', 0, { signal });
      const lowerQuery = query.toLowerCase();
      
      const filteredProducts = products.filter(product => 
        product.name.toLowerCase().includes(lowerQuery) ||
        product.description?.toLowerCase().includes(lowerQuery) ||
        product.category.toLowerCase().includes(lowerQuery)
      );

      // Group products by name and calculate best prices with delivery
      const productGroups = {};
      
      for (const product of filteredProducts.slice(0, 20)) {
        const warehouse = warehouses.find(w => w.id === product.warehouse_id);
        if (!warehouse || !userLocation) continue;

        const distance = calculateDistance(
          userLocation.latitude, userLocation.longitude,
          warehouse.latitude, warehouse.longitude
        );

        const deliveryCost = Math.max(7.50, distance * 0.8); // €0.80 per km, min €7.50
        const totalPrice = product.price_public + deliveryCost;

        const productKey = product.name.toLowerCase();
        if (!productGroups[productKey] || totalPrice < productGroups[productKey].totalPrice) {
          productGroups[productKey] = {
            ...product,
            warehouse,
            distance: Math.round(distance),
            deliveryCost,
            totalPrice,
            supplierCity: warehouse.city || 'Não especificado'
          };
        }
      }

      return Object.values(productGroups);
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Erro na pesquisa de produtos:', error);
      }
      return [];
    }
  };

  const findAvailableTransporters = async (craneLength, location, signal) => {
    try {
      const vehicles = await Vehicle.filter({ 
        approved: true, 
        active: true, 
        has_crane: craneLength > 0 
      }, '', 0, { signal });

      let suitableVehicles = vehicles;
      if (craneLength > 0) {
        suitableVehicles = vehicles.filter(v => 
          v.crane_reach_meters && v.crane_reach_meters >= craneLength
        );
      }

      return suitableVehicles.length;
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Erro ao procurar transportadores:', error);
      }
      return 0;
    }
  };

  const handleSubmit = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userInput = inputValue.trim();
    addUserMessage(userInput);
    setInputValue('');
    setIsLoading(true);
    
    const controller = new AbortController();
    const signal = controller.signal;

    try {
      if (chatState === 'product_search_direct') {
          addBotMessage("🔍 A procurar os melhores preços para si...");
          // Redirect directly to the products page with the search query
          setTimeout(() => {
              window.location.href = `${createPageUrl("Products")}?search=${encodeURIComponent(userInput)}`;
          }, 1500);
          setChatState('final_actions'); // Transition to a state where further actions can be taken, or reset.
      } else if (chatState === 'greeting') { // This state is now reached after 'product_search_direct'
        addBotMessage("🔍 A procurar a sua localização...");
        const locationData = await geocodeLocation(userInput);
        
        if (locationData) {
          setUserLocation(locationData);
          setChatState('product_search');
          addBotMessage(`📍 Perfeito! Localização: ${locationData.city}`);
          setTimeout(() => {
            addBotMessage("Agora, que material de construção está a procurar? (ex: cimento, areia, tijolos, ferramentas, etc.)");
          }, 1000);
        } else {
          addBotMessage("❌ Não consegui encontrar essa localização. Pode tentar com uma cidade ou código postal português?");
        }
      } else if (chatState === 'product_search') {
        addBotMessage("🔍 A procurar os melhores preços na sua zona...");
        const products = await searchProductsWithLocationPricing(userInput, signal);
        
        if (signal.aborted) return;
        
        if (products.length > 0) {
          setSearchResults(products);
          setChatState('delivery_requirements');
          
          // Show location-optimized products
          const localProducts = products.filter(p => p.distance <= 50);
          const distantProducts = products.filter(p => p.distance > 50);
          
          if (localProducts.length > 0) {
            addBotMessage(`✅ Encontrei ${localProducts.length} fornecedores na sua zona (até 50km):`);
            addBotMessage("", { type: 'product_cards', products: localProducts });
            
            if (distantProducts.length > 0) {
              addBotMessage(`ℹ️ Também encontrei ${distantProducts.length} opções mais distantes (mas podem ser mais caras no transporte):`);
              addBotMessage("", { type: 'product_cards', products: distantProducts });
            }
          } else if (distantProducts.length > 0) {
            addBotMessage(`⚠️ Não encontrei fornecedores na sua zona. Aqui estão as melhores opções disponíveis:`);
            addBotMessage("", { type: 'product_cards', products: distantProducts });
          }
          
          setTimeout(() => {
            addBotMessage("🚚 Para calcular o preço final, preciso saber: precisa de grua para descarregar? Se sim, quantos metros de alcance precisa? (ex: 8 metros, ou 'não preciso')");
          }, 2000);
        } else {
          addBotMessage(`❌ Não encontrei "${userInput}" na sua zona. Pode tentar outros termos?`);
        }
      } else if (chatState === 'delivery_requirements') {
        const needsCrane = !userInput.toLowerCase().includes('não') && !userInput.toLowerCase().includes('nao');
        let craneLength = 0;
        
        if (needsCrane) {
          const match = userInput.match(/(\d+)/);
          craneLength = match ? parseInt(match[1]) : 8; // Default 8 metros
        }
        
        addBotMessage("🚛 A verificar transportadores disponíveis...");
        const availableTransporters = await findAvailableTransporters(craneLength, userLocation, signal);
        
        if (signal.aborted) return;

        if (availableTransporters > 0) {
          addBotMessage(`✅ Encontrei ${availableTransporters} transportadores disponíveis para os seus requisitos.`);
          if (needsCrane) {
            addBotMessage(`🏗️ Grua com ${craneLength}m de alcance incluída no cálculo.`);
          }
        } else {
          addBotMessage("⚠️ Poucos transportadores disponíveis. Os preços podem ser mais altos.");
        }
        
        setTimeout(() => {
          addBotMessage("🎯 Perfeito! Quer ver todos os produtos na página principal ou escolher um produto específico?");
          addBotMessage("", { 
            type: 'action_buttons', 
            buttons: [
              { text: "Ver Todos os Produtos", action: "view_all" },
              { text: "Repetir Pesquisa", action: "search_again" }
            ]
          });
        }, 1500);
        
        setChatState('final_actions');
      } else if (chatState === 'final_actions') {
        if (userInput.toLowerCase().includes('todos') || userInput.toLowerCase().includes('página')) {
          addBotMessage("🛒 Redirecionando para a página de produtos...");
          setTimeout(() => {
            window.location.href = createPageUrl("Products");
          }, 1000);
        } else {
          setChatState('product_search_direct'); // If user types something else, go back to direct search
          addBotMessage("🔍 O que mais está a procurar?");
        }
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Erro no chatbot:', error);
        addBotMessage("❌ Ocorreu um erro. Por favor, tente novamente.");
      }
    }

    setIsLoading(false);
  };

  const handleActionClick = (action) => {
    if (action === 'view_all') {
      addBotMessage("🛒 Redirecionando para todos os produtos...");
      setTimeout(() => {
        window.location.href = createPageUrl("Products");
      }, 1000);
    } else if (action === 'search_again') {
      setChatState('product_search_direct'); // Reset to initial direct search
      addBotMessage("🔍 O que mais está a procurar?");
    }
  };

  const handleProductSelect = (productId) => {
    window.location.href = `${createPageUrl("ProductDetail")}?product=${productId}`;
  };

  const renderMessage = (message) => {
    if (message.type === 'product_cards') {
      return (
        <div className="grid gap-2 mt-2 max-w-sm">
          {message.products.map((product, index) => (
            <Card key={index} className="cursor-pointer hover:shadow-md transition-all" onClick={() => handleProductSelect(product.id)}>
              <CardContent className="p-2">
                <div className="flex gap-2">
                  <img src={product.image_url || 'https://via.placeholder.com/60x60?text=Produto'} alt={product.name} className="w-12 h-12 object-cover rounded" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm leading-tight line-clamp-2">{product.name}</h4>
                    <p className="text-xs text-blue-600 mb-1">📍 {product.supplierCity} ({product.distance}km)</p>
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-xs text-gray-600">Produto: €{product.price_public.toFixed(2)}</p>
                        <p className="text-xs text-gray-600">Entrega: €{product.deliveryCost.toFixed(2)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-sm text-green-600">€{product.totalPrice.toFixed(2)}</p>
                        <p className="text-xs text-gray-500">total</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      );
    }

    if (message.type === 'action_buttons') {
      return (
        <div className="flex flex-wrap gap-2 mt-2">
          {message.buttons.map((button, index) => (
            <Button key={index} size="sm" variant="outline" onClick={() => handleActionClick(button.action)} className="text-xs">
              {button.text}
            </Button>
          ))}
        </div>
      );
    }

    return <p className="text-sm leading-relaxed">{message.text}</p>;
  };

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          onClick={() => setIsOpen(true)}
          className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-blue-600 hover:bg-blue-700 shadow-lg"
          size="icon"
        >
          <MessageCircle className="w-5 h-5 md:w-6 md:h-6 text-white" />
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80 md:w-96 max-w-[calc(100vw-2rem)]">
      <Card className="shadow-2xl">
        <CardHeader className="bg-blue-600 text-white p-3 rounded-t-lg">
          <div className="flex justify-between items-center">
            <CardTitle className="text-sm md:text-base">🤖 Assistente Construpreço</CardTitle>
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-white hover:bg-blue-700 w-6 h-6 md:w-8 md:h-8">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="h-64 md:h-80 overflow-y-auto p-3 space-y-3">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.isBot ? 'justify-start' : 'justify-end'}`}>
                <div className={`max-w-[85%] rounded-lg p-2 md:p-3 ${
                  message.isBot 
                    ? 'bg-gray-100 text-gray-800' 
                    : 'bg-blue-600 text-white'
                }`}>
                  {renderMessage(message)}
                  <p className="text-xs opacity-70 mt-1">{message.timestamp}</p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 rounded-lg p-3">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <div className="border-t p-3">
            <div className="flex gap-2">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
                placeholder={
                  chatState === 'product_search_direct' ? "Que material procura?" :
                  chatState === 'greeting' ? "Digite sua localização..." :
                  chatState === 'product_search' ? "Que material procura?" :
                  chatState === 'delivery_requirements' ? "Precisa de grua? Quantos metros?" :
                  "Nova pesquisa..."
                }
                disabled={isLoading}
                className="text-sm"
              />
              <Button onClick={handleSubmit} disabled={isLoading || !inputValue.trim()} size="icon" className="w-10 h-10 flex-shrink-0">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
