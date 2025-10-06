import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, TrendingUp, ArrowRight, Briefcase } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function FeaturedProducts({ products, currentUser, isLoading }) {

  const getPrice = (product) => {
    if (!currentUser) return product.price_public;
    if (currentUser.roles?.includes('company')) {
        return product.price_public * (1 - (currentUser.company_discount_override || 5) / 100);
    }
    return product.price_public;
  };

  const getPriceLabel = () => {
    if (!currentUser) return "Desde";
    if (currentUser.roles?.includes('company')) return `Preço Empresa`;
    return "Desde";
  };
  
  const filteredProducts = products.filter(p => p.visibility === 'public');

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Produtos Populares
          </h2>
          <p className="text-xl text-gray-600">
            Os mais vendidos, escolhidos pela nossa comunidade de profissionais.
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.slice(0, 4).map((product) => (
              <ProductCard 
                key={product.id} 
                product={product} 
                price={getPrice(product)} 
                priceLabel={getPriceLabel()}
              />
            ))}
          </div>
        )}

        <div className="text-center mt-12">
          <Link to={createPageUrl("Products")}>
            <button className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-11 rounded-md px-8">
              Ver Todos os Produtos
              <ArrowRight className="w-4 h-4 ml-2" />
            </button>
          </Link>
        </div>
      </div>
    </section>
  );
}

const ProductCard = ({ product, price, priceLabel }) => (
  <Link to={createPageUrl(`ProductDetail?product=${product.id}`)} className="group block">
    <Card className="h-full hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 overflow-hidden">
      <CardContent className="p-0 flex flex-col h-full">
        <div className="relative">
          <img
            src={product.image_url || "https://images.unsplash.com/photo-1504307651254-35680f356dfd?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"}
            alt={product.name}
            className="w-full h-40 object-cover"
          />
          {product.sales_count > 5 && (
            <Badge className="absolute top-2 left-2 bg-red-500 text-white border-red-500">
              <TrendingUp className="w-3 h-3 mr-1" />
              Popular
            </Badge>
          )}
        </div>
        
        <div className="p-3 flex flex-col flex-grow">
          <h3 className="font-semibold text-sm text-gray-800 mb-1 leading-tight line-clamp-2 flex-grow">
            {product.name}
          </h3>
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
            <Briefcase className="w-3 h-3" />
            <span className="truncate">{product.supplier_name}</span>
          </div>
          
          <div className="mt-auto">
            <p className="text-xs text-gray-500">{priceLabel}</p>
            <p className="text-base font-bold text-blue-600">
              €{price?.toFixed(2)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  </Link>
);

const ProductCardSkeleton = () => (
  <Card className="h-full">
    <CardContent className="p-0">
       <Skeleton className="w-full h-40" />
      <div className="p-3 space-y-2">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-3/5" />
        <div className="pt-2">
          <Skeleton className="h-3 w-1/4 mb-1" />
          <Skeleton className="h-5 w-1/2" />
        </div>
      </div>
    </CardContent>
  </Card>
);