import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Minus, Plus } from 'lucide-react';

export default function ProductQuantitySelector({ product, onAddToCart }) {
  const [quantity, setQuantity] = useState(1);

  const handleAddToCart = () => {
    onAddToCart(product, quantity);
    setQuantity(1); // Reset after adding
  };

  const stock = product.stock_quantity;
  const maxQuantity = (stock !== null && stock !== undefined) ? stock : Infinity;

  const handleQuantityChange = (newQuantity) => {
    const numQuantity = Math.max(1, parseInt(newQuantity) || 1);
    setQuantity(Math.min(numQuantity, maxQuantity));
  };

  return (
    <div className="mt-auto pt-2 space-y-2">
      <div className="flex items-center justify-center gap-1">
        <Button 
          variant="outline" 
          size="icon" 
          className="h-8 w-8 shrink-0"
          onClick={() => handleQuantityChange(quantity - 1)}
        >
          <Minus className="w-4 h-4" />
        </Button>
        <Input
          type="number"
          value={quantity}
          onChange={(e) => handleQuantityChange(e.target.value)}
          className="h-8 w-12 text-center font-bold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <Button 
          variant="outline" 
          size="icon" 
          className="h-8 w-8 shrink-0"
          onClick={() => handleQuantityChange(quantity + 1)}
          disabled={quantity >= maxQuantity}
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>
      <Button 
        onClick={handleAddToCart} 
        className="w-full h-9 text-sm"
        disabled={stock === 0}
      >
        {stock === 0 ? "Esgotado" : "Comprar"}
      </Button>
    </div>
  );
}