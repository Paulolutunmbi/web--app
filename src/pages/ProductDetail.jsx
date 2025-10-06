
import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Product, Warehouse, User } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Truck, MapPin, Package, Star, Plus, Minus } from "lucide-react";
import { toast } from 'sonner';

export default function ProductDetailPage() {
  const [searchParams] = useSearchParams();
  const productId = searchParams.get('product');
  
  const [product, setProduct] = useState(null);
  const [warehouse, setWarehouse] = useState(null);
  const [supplier, setSupplier] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null); 

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    const loadProduct = async () => {
      if (!productId) {
        setIsLoading(false);
        return;
      }

      try {
        const productData = await Product.filter({ id: productId }, '', 0, { signal });
        if (signal.aborted) return;
        
        if (productData && productData.length > 0) {
          const prod = productData[0];
          setProduct(prod);

          const promises = [];
          // Load warehouse info
          if (prod.warehouse_id) {
            promises.push(Warehouse.filter({ id: prod.warehouse_id }, '', 0, { signal }));
          } else {
            promises.push(Promise.resolve(null)); // Push null to maintain array structure
          }

          // Load supplier info
          const supplierId = prod.supplier_id || prod.factory_id;
          if (supplierId) {
            promises.push(User.filter({ id: supplierId }, '', 0, { signal }));
          } else {
            promises.push(Promise.resolve(null)); // Push null to maintain array structure
          }

          const [warehouseResult, supplierResult] = await Promise.all(promises);

          if (signal.aborted) return;

          if (warehouseResult && warehouseResult.length > 0) {
            setWarehouse(warehouseResult[0]);
          }
          if (supplierResult && supplierResult.length > 0) {
            setSupplier(supplierResult[0]);
          }
        }
      } catch (error) {
        if (!signal.aborted) {
          console.error("Erro ao carregar produto:", error);
        }
      } finally {
        if (!signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadProduct();

    return () => {
      controller.abort();
    };
  }, [productId]);

  const getPrice = useCallback((prod) => {
    // This function can be extended to return different prices based on currentUser,
    // e.g., prod.price_wholesale if currentUser is a wholesaler.
    // For now, it returns the public price as that's the only product price available in the original context.
    return prod?.price_public || 0;
  }, []); // Removida dependência desnecessária 'currentUser'

  const handleAddToCart = (qtyToAdd) => {
    if (!product) return;
    
    const price = getPrice(product);

    if (!price || price <= 0) {
        toast.error("Não foi possível adicionar o produto", {
            description: "Este item está sem preço ou indisponível. Por favor, tente mais tarde.",
        });
        return;
    }

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existingItem = cart.find(item => item.id === product.id);
    let newCart;

    if (existingItem) {
      newCart = cart.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + qtyToAdd }
          : item
      );
    } else {
      newCart = [...cart, { 
        id: product.id, 
        name: product.name, 
        price: price, 
        quantity: qtyToAdd, 
        image_url: product.image_url 
      }];
    }

    localStorage.setItem('cart', JSON.stringify(newCart));
    window.dispatchEvent(new Event('cart-updated'));
    toast.success(`${qtyToAdd} x ${product.name} adicionado ao carrinho.`);
  };

  const addPallet = () => {
    if (product && product.units_per_pallet) {
      setQuantity(product.units_per_pallet);
    }
  };

  const getUnitLabel = (unit) => {
    if (!unit) return "Un.";
    const units = {
      kg: "Kg",
      m3: "m³", 
      litros: "L",
      unidades: "Un.",
      m2: "m²",
      m: "m",
      pacotes: "Pct.",
      sacos: "Sc."
    };
    return units[unit] || unit;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">Carregando produto...</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Produto não encontrado</h2>
          <p className="text-gray-600">O produto que procura não existe ou foi removido.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Product Image */}
          <div className="space-y-4">
            <div className="aspect-square bg-white rounded-lg overflow-hidden border">
              {product.image_url ? (
                <img 
                  src={product.image_url} 
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <Package className="w-24 h-24" />
                </div>
              )}
            </div>
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>
              <p className="text-xl text-blue-600 font-semibold mt-2">
                €{(getPrice(product)).toFixed(2)} / {getUnitLabel(product.unit)}
              </p>
              
              <div className="flex items-center gap-4 mt-4">
                <Badge variant={(product.stock_quantity || 0) > 0 ? "default" : "destructive"}>
                  {(product.stock_quantity || 0) > 0 ? `${product.stock_quantity} ${getUnitLabel(product.unit)} em stock` : 'Sem stock'}
                </Badge>
                
                {product.is_sponsored && (
                  <Badge className="bg-yellow-500 text-white">
                    <Star className="w-3 h-3 mr-1" />
                    Destacado
                  </Badge>
                )}
              </div>
            </div>

            {product.description && (
              <div>
                <h3 className="text-lg font-semibold mb-2">Descrição</h3>
                <p className="text-gray-700">{product.description}</p>
              </div>
            )}

            {/* Quantity Selection */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Quantidade</h3>
              <div className="flex items-center gap-4">
                <div className="flex items-center border rounded-lg">
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                  >
                    <Minus className="w-4 h-4" />
                  </Button>
                  <Input 
                    type="number" 
                    min="1" 
                    max={product.stock_quantity || 999}
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                    className="w-20 text-center border-0"
                  />
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={() => setQuantity(Math.min(product.stock_quantity || 999, quantity + 1))}
                    disabled={quantity >= (product.stock_quantity || 999)}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                
                <span className="text-gray-600">{getUnitLabel(product.unit)}</span>
                
                {product.units_per_pallet && (
                  <Button 
                    variant="outline" 
                    onClick={addPallet}
                    className="ml-4"
                  >
                    <Package className="w-4 h-4 mr-2" />
                    1 Palete ({product.units_per_pallet} {getUnitLabel(product.unit)})
                  </Button>
                )}
              </div>
              
              <div className="text-lg font-semibold text-blue-600">
                Total: €{((getPrice(product)) * quantity).toFixed(2)}
              </div>
            </div>

            {/* Add to Cart */}
            <Button 
              onClick={() => handleAddToCart(quantity)}
              disabled={(product.stock_quantity || 0) <= 0}
              size="lg"
              className="w-full"
            >
              Adicionar ao Carrinho
            </Button>

            {/* Supplier & Warehouse Info */}
            <div className="space-y-4">
              {supplier && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Fornecedor</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="font-medium">{supplier.company_name || supplier.full_name}</p>
                    {supplier.city && <p className="text-sm text-gray-600">📍 {supplier.city}</p>}
                  </CardContent>
                </Card>
              )}

              {warehouse && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Localização</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="font-medium">{warehouse.name}</p>
                    <p className="text-sm text-gray-600 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {warehouse.address}
                    </p>
                    {warehouse.operating_hours && (
                      <p className="text-sm text-gray-600">🕒 {warehouse.operating_hours}</p>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
