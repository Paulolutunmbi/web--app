import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { User, Order, DeliveryAddress } from '@/api/entities';
import { MapPin, CreditCard, Package, ArrowLeft, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function CheckoutPage() {
  const [cart, setCart] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Delivery address
  const [deliveryAddress, setDeliveryAddress] = useState({
    name: '',
    full_address: '',
    contact_person: '',
    phone: '',
    delivery_notes: ''
  });
  
  // Billing data
  const [billingData, setBillingData] = useState({
    company_name: '',
    nif: '',
    billing_address: '',
    billing_city: '',
    billing_postal_code: '',
    same_as_delivery: false
  });
  
  // Delivery options
  const [deliveryOptions, setDeliveryOptions] = useState({
    needsCrane: false,
    needsHelpers: 0,
  });

  const navigate = useNavigate();

  useEffect(() => {
    const loadCheckoutData = async () => {
      setIsLoading(true);
      
      // Load cart
      const storedCart = JSON.parse(localStorage.getItem('cart') || '[]');
      if (storedCart.length === 0) {
        navigate(createPageUrl('Cart'));
        return;
      }
      setCart(storedCart);

      // Load user
      try {
        const user = await User.me();
        setCurrentUser(user);
        
        // Pre-fill billing data if user has company info
        if (user.company_name) {
          setBillingData(prev => ({
            ...prev,
            company_name: user.company_name || '',
            nif: user.nif || '',
            billing_address: user.address || '',
            billing_city: user.city || '',
            billing_postal_code: user.postal_code || ''
          }));
        } else {
          setBillingData(prev => ({
            ...prev,
            company_name: user.full_name || '',
            billing_address: user.address || '',
            billing_city: user.city || '',
            billing_postal_code: user.postal_code || ''
          }));
        }
        
        // Load selected delivery address from localStorage
        const storedAddress = localStorage.getItem('delivery_address');
        if (storedAddress) {
          try {
            const parsedAddress = JSON.parse(storedAddress);
            setDeliveryAddress(prev => ({
              ...prev,
              name: parsedAddress.name || '',
              full_address: parsedAddress.full_address || ''
            }));
          } catch (e) {
            console.error("Failed to parse delivery address:", e);
          }
        }
        
      } catch (error) {
        console.error("User not logged in:", error);
        navigate(createPageUrl('Cart'));
        return;
      }
      
      setIsLoading(false);
    };

    loadCheckoutData();
  }, [navigate]);

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const deliveryCost = Math.max(7.50, subtotal * 0.05);
  const CRANE_COST = 75;
  const HELPER_COST = 25;
  const extrasCost = (deliveryOptions.needsCrane ? CRANE_COST : 0) + (deliveryOptions.needsHelpers * HELPER_COST);
  const total = subtotal + deliveryCost + extrasCost;

  const handleSubmitOrder = async () => {
    setIsProcessing(true);
    
    try {
      // Validate required fields
      if (!deliveryAddress.full_address || !deliveryAddress.contact_person || !deliveryAddress.phone) {
        alert('Por favor, preencha todos os campos de entrega obrigatórios.');
        setIsProcessing(false);
        return;
      }
      
      if (!billingData.company_name || !billingData.nif || !billingData.billing_address) {
        alert('Por favor, preencha todos os campos de faturação obrigatórios.');
        setIsProcessing(false);
        return;
      }

      // Create order
      const orderData = {
        customer_id: currentUser.id,
        items: cart.map(item => ({
          product_id: item.id,
          product_name: item.name,
          quantity: item.quantity,
          unit_price: item.price,
          total_price: item.price * item.quantity
        })),
        subtotal,
        delivery_cost: deliveryCost,
        extras_cost: extrasCost,
        total_amount: total,
        delivery_address: deliveryAddress.full_address,
        customer_phone: deliveryAddress.phone,
        delivery_details: {
          contact_person: deliveryAddress.contact_person,
          needs_crane: deliveryOptions.needsCrane,
          needs_helpers: deliveryOptions.needsHelpers,
          delivery_notes: deliveryAddress.delivery_notes
        },
        billing_data: billingData,
        status: 'pending'
      };

      const order = await Order.create(orderData);
      
      // Clear cart
      localStorage.removeItem('cart');
      window.dispatchEvent(new Event('cart-updated'));
      
      // Redirect to success page or order tracking
      alert(`Pedido #${order.order_number} criado com sucesso! Será redirecionado para o seu painel.`);
      navigate(createPageUrl('Dashboard'));
      
    } catch (error) {
      console.error('Error creating order:', error);
      alert('Erro ao processar o pedido. Tente novamente.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        
        {/* Header */}
        <div className="mb-8">
          <Link to={createPageUrl('Cart')} className="flex items-center gap-2 text-blue-600 hover:text-blue-800 mb-4">
            <ArrowLeft className="w-4 h-4" />
            Voltar ao Carrinho
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Finalizar Compra</h1>
          <p className="text-gray-600">Complete os dados para finalizar o seu pedido</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Forms */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Delivery Address */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Morada de Descarga
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="delivery-name">Nome do Local*</Label>
                  <Input
                    id="delivery-name"
                    value={deliveryAddress.name}
                    onChange={(e) => setDeliveryAddress(prev => ({...prev, name: e.target.value}))}
                    placeholder="Ex: Obra Residencial ABC"
                  />
                </div>
                <div>
                  <Label htmlFor="delivery-address">Morada Completa*</Label>
                  <Input
                    id="delivery-address"
                    value={deliveryAddress.full_address}
                    onChange={(e) => setDeliveryAddress(prev => ({...prev, full_address: e.target.value}))}
                    placeholder="Rua, número, cidade, código postal"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="contact-person">Pessoa de Contacto*</Label>
                    <Input
                      id="contact-person"
                      value={deliveryAddress.contact_person}
                      onChange={(e) => setDeliveryAddress(prev => ({...prev, contact_person: e.target.value}))}
                      placeholder="Nome do responsável"
                    />
                  </div>
                  <div>
                    <Label htmlFor="contact-phone">Telefone*</Label>
                    <Input
                      id="contact-phone"
                      value={deliveryAddress.phone}
                      onChange={(e) => setDeliveryAddress(prev => ({...prev, phone: e.target.value}))}
                      placeholder="9xxxxxxxx"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="delivery-notes">Notas de Entrega (opcional)</Label>
                  <Textarea
                    id="delivery-notes"
                    value={deliveryAddress.delivery_notes}
                    onChange={(e) => setDeliveryAddress(prev => ({...prev, delivery_notes: e.target.value}))}
                    placeholder="Instruções especiais, horário preferencial, etc."
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Billing Data */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Dados de Faturação
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="company-name">Nome / Empresa*</Label>
                    <Input
                      id="company-name"
                      value={billingData.company_name}
                      onChange={(e) => setBillingData(prev => ({...prev, company_name: e.target.value}))}
                      placeholder="Nome completo ou nome da empresa"
                    />
                  </div>
                  <div>
                    <Label htmlFor="nif">NIF*</Label>
                    <Input
                      id="nif"
                      value={billingData.nif}
                      onChange={(e) => setBillingData(prev => ({...prev, nif: e.target.value}))}
                      placeholder="123456789"
                    />
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="same-address"
                    checked={billingData.same_as_delivery}
                    onCheckedChange={(checked) => {
                      setBillingData(prev => ({...prev, same_as_delivery: checked}));
                      if (checked) {
                        setBillingData(prev => ({...prev, billing_address: deliveryAddress.full_address}));
                      }
                    }}
                  />
                  <Label htmlFor="same-address" className="text-sm">
                    Morada de faturação igual à de entrega
                  </Label>
                </div>

                {!billingData.same_as_delivery && (
                  <>
                    <div>
                      <Label htmlFor="billing-address">Morada de Faturação*</Label>
                      <Input
                        id="billing-address"
                        value={billingData.billing_address}
                        onChange={(e) => setBillingData(prev => ({...prev, billing_address: e.target.value}))}
                        placeholder="Morada para faturação"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="billing-city">Cidade</Label>
                        <Input
                          id="billing-city"
                          value={billingData.billing_city}
                          onChange={(e) => setBillingData(prev => ({...prev, billing_city: e.target.value}))}
                          placeholder="Lisboa"
                        />
                      </div>
                      <div>
                        <Label htmlFor="billing-postal">Código Postal</Label>
                        <Input
                          id="billing-postal"
                          value={billingData.billing_postal_code}
                          onChange={(e) => setBillingData(prev => ({...prev, billing_postal_code: e.target.value}))}
                          placeholder="1000-001"
                        />
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Resumo do Pedido
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  
                  {/* Cart Items */}
                  <div className="space-y-2">
                    {cart.map(item => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span>{item.name} x{item.quantity}</span>
                        <span>€{(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  
                  <hr />
                  
                  {/* Costs */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>€{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Entrega</span>
                      <span>€{deliveryCost.toFixed(2)}</span>
                    </div>
                    {extrasCost > 0 && (
                      <div className="flex justify-between text-blue-600">
                        <span>Serviços Extras</span>
                        <span>€{extrasCost.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                  
                  <hr />
                  
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>€{total.toFixed(2)}</span>
                  </div>

                  {/* Delivery Options */}
                  <div className="border-t pt-4">
                    <h4 className="font-medium mb-3">Serviços Adicionais</h4>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="crane"
                          checked={deliveryOptions.needsCrane}
                          onCheckedChange={(checked) => setDeliveryOptions(prev => ({...prev, needsCrane: checked}))}
                        />
                        <Label htmlFor="crane" className="text-sm">Grua (+€{CRANE_COST})</Label>
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Ajudantes:</Label>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeliveryOptions(prev => ({...prev, needsHelpers: Math.max(0, prev.needsHelpers - 1)}))}
                          >
                            -
                          </Button>
                          <span className="w-8 text-center">{deliveryOptions.needsHelpers}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeliveryOptions(prev => ({...prev, needsHelpers: prev.needsHelpers + 1}))}
                          >
                            +
                          </Button>
                        </div>
                      </div>
                      {deliveryOptions.needsHelpers > 0 && (
                        <p className="text-xs text-gray-500">€{HELPER_COST} por ajudante</p>
                      )}
                    </div>
                  </div>

                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleSubmitOrder}
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        A processar...
                      </>
                    ) : (
                      `Finalizar Pedido - €${total.toFixed(2)}`
                    )}
                  </Button>
                  
                  <p className="text-xs text-center text-gray-500">
                    Ao finalizar, concorda com os nossos termos e condições.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

        </div>
      </div>
    </div>
  );
}