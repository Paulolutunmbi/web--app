import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Trash2, ShoppingCart, UserIcon, Loader2, Truck, MapPin, PlusCircle, MinusCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { User, Product, PromoCode, Vehicle, TransporterProfile } from '@/api/entities';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Label } from '@/components/ui/label';
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function CartPage() {
  const [cart, setCart] = useState([]);
  const [promoCode, setPromoCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [deliveryAddress, setDeliveryAddress] = useState(null);
  const [deliveryOptions, setDeliveryOptions] = useState({
    needsCrane: false,
    craneLength: '',
    needsHelpers: 0,
    deliveryMethod: 'standard' // 'standard', 'crane', 'manual'
  });
  const [deliveryCost, setDeliveryCost] = useState(0);
  const [isCalculatingDelivery, setIsCalculatingDelivery] = useState(false);
  const navigate = useNavigate();

  const loadCartAndUser = useCallback(async () => {
    setIsLoading(true);
    const storedCart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    // Filter out items with invalid prices
    const validCart = storedCart.filter(item => item && typeof item.price === 'number' && item.price > 0);
    
    if (validCart.length !== storedCart.length) {
      localStorage.setItem('cart', JSON.stringify(validCart));
      window.dispatchEvent(new Event('cart-updated'));
    }
    
    setCart(validCart);

    const storedAddress = localStorage.getItem('delivery_address');
    if (storedAddress) {
        try {
            setDeliveryAddress(JSON.parse(storedAddress));
        } catch(e) {
            console.error("Failed to parse delivery address:", e);
            setDeliveryAddress(null);
        }
    } else {
        setDeliveryAddress(null);
    }

    try {
      const user = await User.me();
      setCurrentUser(user);
    } catch (error) {
      setCurrentUser(null);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadCartAndUser();
    const handleStorageChange = (event) => {
        if (event.key === 'delivery_address') {
            const storedAddress = localStorage.getItem('delivery_address');
            if (storedAddress) {
                try {
                    setDeliveryAddress(JSON.parse(storedAddress));
                } catch(e) {
                    console.error("Failed to parse delivery address from storage event:", e);
                    setDeliveryAddress(null);
                }
            } else {
                setDeliveryAddress(null);
            }
        }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [loadCartAndUser]);

  const calculateDeliveryCost = useCallback(async () => {
    if (!deliveryAddress || cart.length === 0 || deliveryOptions.deliveryMethod === 'standard') {
      setDeliveryCost(0);
      return;
    }
    
    setIsCalculatingDelivery(true);
    try {
      const vehicles = await Vehicle.filter({ approved: true, active: true });
      
      let suitableVehicles = vehicles;
      
      if (deliveryOptions.deliveryMethod === 'crane') {
        const craneLength = parseInt(deliveryOptions.craneLength) || 8;
        suitableVehicles = vehicles.filter(vehicle => 
          vehicle.has_crane && vehicle.crane_reach_meters >= craneLength
        );
      }

      if (suitableVehicles.length === 0) {
        setDeliveryCost(0);
        setIsCalculatingDelivery(false);
        return;
      }

      const cheapestVehicle = suitableVehicles.reduce((prev, current) => 
        (prev.price_per_km < current.price_per_km) ? prev : current
      );

      const estimatedDistance = 15;
      let cost = estimatedDistance * (cheapestVehicle.price_per_km || 1.2);
      
      if (deliveryOptions.deliveryMethod === 'crane') {
        const craneLength = parseInt(deliveryOptions.craneLength) || 8;
        cost += craneLength * 8; // €8 por metro de grua
      }
      
      cost += deliveryOptions.needsHelpers * 25;
      cost = Math.max(cost, 7.50);
      
      setDeliveryCost(cost);
    } catch (error) {
      console.error("Error calculating delivery:", error);
      setDeliveryCost(15);
    }
    setIsCalculatingDelivery(false);
  }, [deliveryAddress, cart.length, deliveryOptions]);

  useEffect(() => {
    if (deliveryAddress && cart.length > 0 && deliveryOptions.deliveryMethod !== 'standard') {
      calculateDeliveryCost();
    } else {
      setDeliveryCost(0);
    }
  }, [deliveryOptions, deliveryAddress, cart, calculateDeliveryCost]);

  const updateQuantity = (productId, quantity) => {
    const newCart = cart.map(item =>
      item.id === productId ? { ...item, quantity: Math.max(1, quantity) } : item
    );
    setCart(newCart);
    localStorage.setItem('cart', JSON.stringify(newCart));
    window.dispatchEvent(new Event('cart-updated'));
  };

  const removeFromCart = (productId) => {
    const newCart = cart.filter(item => item.id !== productId);
    setCart(newCart);
    localStorage.setItem('cart', JSON.stringify(newCart));
    window.dispatchEvent(new Event('cart-updated'));
  };

  const subtotal = cart.reduce((acc, item) => acc + (item.price || 0) * item.quantity, 0);

  const handleApplyPromoCode = async () => {
    if (!promoCode) {
      setDiscount(0);
      return;
    }

    try {
      const codes = await PromoCode.filter({ code: promoCode, is_active: true });
      if (codes.length === 0) {
        setDiscount(0);
        return;
      }
      const code = codes[0];

      if (code.new_users_only && currentUser && currentUser.company_name) {
        setDiscount(0);
        return;
      }

      if (code.non_stackable && currentUser?.user_type === 'company' && currentUser?.discount_percentage > 0) {
        setDiscount(0);
        return;
      }

      let discountAmount = 0;
      if (code.discount_type === 'percentage') {
        discountAmount = subtotal * (code.value / 100);
      } else {
        discountAmount = code.value;
      }

      discountAmount = Math.min(discountAmount, subtotal);
      setDiscount(discountAmount);

    } catch (error) {
      setDiscount(0);
      console.error("Promo code application error:", error);
    }
  };

  const total = subtotal + deliveryCost - discount;

  const handleCheckoutLogin = async () => {
    await User.loginWithRedirect(window.location.href);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4 md:py-8">
      <div className="max-w-6xl mx-auto px-3 md:px-6 lg:px-8">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 mb-4 md:mb-8 flex items-center gap-2 md:gap-3">
          <ShoppingCart className="w-5 h-5 md:w-8 md:h-8" />
          Seu Carrinho ({cart.length} itens)
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-8 items-start">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base md:text-xl">Produtos no Carrinho</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-gray-200">
                  {cart.length > 0 ? (
                    cart.map(item => (
                      <div key={item.id} className="flex items-center p-3 gap-3">
                        <img 
                          src={item.image_url || "https://images.unsplash.com/photo-1504307651254-35680f356dfd?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"} 
                          alt={item.name} 
                          className="w-12 h-12 md:w-16 md:h-16 object-cover rounded-md flex-shrink-0" 
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-sm md:text-base line-clamp-2">{item.name}</h3>
                          <p className="text-xs md:text-sm text-gray-500">€{(item.price || 0).toFixed(2)} / unidade</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Input
                              type="number"
                              value={item.quantity}
                              onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 1)}
                              className="w-16 text-center text-sm"
                              min="1"
                            />
                            <span className="text-sm text-gray-600">x</span>
                            <span className="font-bold text-sm md:text-base">€{((item.price || 0) * item.quantity).toFixed(2)}</span>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => removeFromCart(item.id)} className="text-red-500 hover:bg-red-50">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 md:py-12">
                      <ShoppingCart className="w-12 h-12 md:w-16 md:h-16 mx-auto text-gray-300 mb-4" />
                      <h3 className="text-lg md:text-xl font-semibold">Carrinho vazio</h3>
                      <p className="text-gray-500 mb-6">Continue a comprar para adicionar produtos.</p>
                      <Link to={createPageUrl("Products")}>
                        <Button>Ver Produtos</Button>
                      </Link>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
          <div>
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="text-base md:text-xl">Resumo do Pedido</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 md:space-y-4">
                  
                  {deliveryAddress && deliveryAddress.name && deliveryAddress.name !== "Escolha um local" && (
                    <div className="text-xs md:text-sm p-2 md:p-3 bg-blue-50 rounded-lg">
                      <div className="flex items-center gap-2 font-medium text-blue-800">
                        <MapPin className="w-3 h-3 md:w-4 md:h-4"/>
                        <span>Entregar em:</span>
                      </div>
                      <p className="text-gray-700 font-semibold pl-4 md:pl-6">{deliveryAddress.name}</p>
                    </div>
                  )}

                  <div className="flex justify-between text-sm md:text-base">
                    <span>Subtotal</span>
                    <span>€{subtotal.toFixed(2)}</span>
                  </div>
                  
                  <div className="border-t pt-3 md:pt-4">
                     <h4 className="font-medium mb-3 text-gray-800 text-sm md:text-base">Método de Descarga</h4>
                     <div className="space-y-3">
                        <div className="space-y-2">
                          <Label className="text-sm">Como pretende descarregar?</Label>
                          <Select value={deliveryOptions.deliveryMethod} onValueChange={(value) => setDeliveryOptions(prev => ({...prev, deliveryMethod: value}))}>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione o método" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="standard">Entrega padrão (sem serviços extra)</SelectItem>
                              <SelectItem value="manual">Descarga manual</SelectItem>
                              <SelectItem value="crane">Preciso de grua</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        {deliveryOptions.deliveryMethod === 'crane' && (
                          <div>
                            <Label className="text-sm">Quantos metros de alcance de grua precisa?</Label>
                            <Input
                              type="number"
                              placeholder="Ex: 8 metros"
                              value={deliveryOptions.craneLength}
                              onChange={(e) => setDeliveryOptions(prev => ({...prev, craneLength: e.target.value}))}
                              className="mt-1"
                            />
                          </div>
                        )}
                        
                        <div className="flex items-center justify-between">
                           <Label htmlFor="needsHelpers" className="text-sm">Nº de Ajudantes:</Label>
                           <div className="flex items-center gap-2">
                              <Button variant="outline" size="sm" className="h-6 w-6 p-0" onClick={() => setDeliveryOptions(prev => ({...prev, needsHelpers: Math.max(0, prev.needsHelpers - 1)}))}><MinusCircle className="w-3 h-3"/></Button>
                              <span className="font-bold w-4 text-center text-sm">{deliveryOptions.needsHelpers}</span>
                              <Button variant="outline" size="sm" className="h-6 w-6 p-0" onClick={() => setDeliveryOptions(prev => ({...prev, needsHelpers: prev.needsHelpers + 1}))}><PlusCircle className="w-3 h-3"/></Button>
                           </div>
                        </div>
                        
                        {isCalculatingDelivery && (
                          <div className="flex items-center gap-2 text-blue-600 text-sm">
                            <Loader2 className="w-4 h-4 animate-spin"/>
                            A calcular entrega...
                          </div>
                        )}
                        
                        {deliveryCost > 0 && !isCalculatingDelivery && (
                          <div className="flex justify-between text-blue-700 font-medium text-sm">
                            <span className="flex items-center gap-2">
                                <Truck className="w-4 h-4"/>
                                Entrega Especializada
                            </span>
                            <span>€{deliveryCost.toFixed(2)}</span>
                          </div>
                        )}
                     </div>
                  </div>

                  {discount > 0 && (
                    <div className="flex justify-between text-green-600 text-sm">
                      <span>Desconto</span>
                      <span>- €{discount.toFixed(2)}</span>
                    </div>
                  )}

                  <div className="space-y-2 pt-3 border-t">
                    <Label htmlFor="promo-code" className="text-sm">Código Promocional</Label>
                    <div className="flex gap-2">
                      <Input id="promo-code" placeholder="Insira o código" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} className="text-sm" />
                      <Button variant="outline" size="sm" onClick={handleApplyPromoCode}>Aplicar</Button>
                    </div>
                  </div>

                  <hr />
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>€{total.toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-2">
                  {currentUser ? (
                    <Button className="w-full" size="lg" asChild>
                      <Link to={createPageUrl("Checkout")}>Finalizar Compra</Link>
                    </Button>
                  ) : (
                    <Button className="w-full" size="lg" onClick={handleCheckoutLogin}>
                      <UserIcon className="w-4 h-4 mr-2" />
                      Fazer Login
                    </Button>
                  )}

                  <p className="text-xs text-gray-500 text-center mt-2">
                    Entrega: <strong>1-3 dias úteis</strong>
                  </p>
                </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}