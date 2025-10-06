import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLocation, Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Product, User } from "@/api/entities";
import ProductFilters from "../components/products/ProductFilters";
import ProductQuantitySelector from "../components/products/ProductQuantitySelector";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Grid, List, Star, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState("grid");
  const [filters, setFilters] = useState({
    searchTerm: "",
    category: "all",
    subcategory: "",
    sortBy: "name",
    certifications: [],
    cementType: "",
    sandType: "",
    granulometry: "",
    brickType: "",
    steelType: "",
  });
  const location = useLocation();
  const navigate = useNavigate();
  const filterChangeTimeoutRef = useRef(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      
      try {
        // Load user first (might fail, that's ok)
        let user = null;
        try {
          user = await User.me();
        } catch (error) {
          // User not logged in, continue without user
        }
        setCurrentUser(user);

        // Load products with a simple delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const productsData = await Product.filter({ approved: true }, '-created_date', 100);
        setProducts(productsData);
        
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
        // Set empty array on error so app doesn't crash
        setProducts([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();

    // Parse URL parameters
    const urlParams = new URLSearchParams(location.search);
    const newFilters = {
      searchTerm: urlParams.get('search') || "",
      category: urlParams.get('category') || "all",
      subcategory: urlParams.get('subcategory') || "",
      sortBy: urlParams.get('sortBy') || "name",
      certifications: (urlParams.get('certifications') || "").split(',').filter(Boolean),
      cementType: urlParams.get('cementType') || "",
      sandType: urlParams.get('sandType') || "",
      granulometry: urlParams.get('granulometry') || "",
      brickType: urlParams.get('brickType') || "",
      steelType: urlParams.get('steelType') || "",
    };
    setFilters(newFilters);

  }, [location.search]);

  const handleFilterChange = (newFilters) => {
    // Clear existing timeout
    if (filterChangeTimeoutRef.current) {
        clearTimeout(filterChangeTimeoutRef.current);
    }

    // Set new timeout to avoid too frequent URL updates
    filterChangeTimeoutRef.current = setTimeout(() => {
        setFilters(newFilters);
        
        // Update URL
        const params = new URLSearchParams();
        if (newFilters.searchTerm) params.set('search', newFilters.searchTerm);
        if (newFilters.category && newFilters.category !== 'all') params.set('category', newFilters.category);
        if (newFilters.subcategory && newFilters.subcategory !== 'all') params.set('subcategory', newFilters.subcategory);
        if (newFilters.sortBy && newFilters.sortBy !== 'name') params.set('sortBy', newFilters.sortBy);
        if (newFilters.certifications.length > 0) params.set('certifications', newFilters.certifications.join(','));
        if (newFilters.cementType && newFilters.cementType !== 'all') params.set('cementType', newFilters.cementType);
        if (newFilters.sandType && newFilters.sandType !== 'all') params.set('sandType', newFilters.sandType);
        if (newFilters.granulometry && newFilters.granulometry !== 'all') params.set('granulometry', newFilters.granulometry);
        if (newFilters.brickType && newFilters.brickType !== 'all') params.set('brickType', newFilters.brickType);
        if (newFilters.steelType && newFilters.steelType !== 'all') params.set('steelType', newFilters.steelType);
        
        navigate(`${location.pathname}?${params.toString()}`, { replace: true });
    }, 300);
  };
  
  const getPrice = useCallback((product) => {
    if (!currentUser) return product.price_public;
    if (currentUser.user_type === 'company') {
        const discount = currentUser.discount_percentage || 5;
        return product.price_public * (1 - discount / 100);
    }
    return product.price_public;
  }, [currentUser]);

  const filterAndSortProducts = useCallback(() => {
    let tempProducts = [...products];

    // Filter by visibility
    if (!currentUser || currentUser.roles?.includes('customer') || currentUser.roles?.includes('company')) {
        tempProducts = tempProducts.filter(p => p.visibility === 'public' && p.supplier_id);
    } else if (currentUser?.roles?.includes('supplier')) {
        tempProducts = tempProducts.filter(p => p.visibility === 'public' || p.visibility === 'factories_only');
    }

    // Filter by search term
    if (filters.searchTerm) {
        tempProducts = tempProducts.filter(p =>
            p.name.toLowerCase().includes(filters.searchTerm.toLowerCase()) ||
            p.description?.toLowerCase().includes(filters.searchTerm.toLowerCase())
        );
    }

    // Filter by category
    if (filters.category !== 'all') {
        tempProducts = tempProducts.filter(p => p.category === filters.category);
    }

    // Filter by subcategory
    if (filters.subcategory && filters.subcategory !== 'all') {
      tempProducts = tempProducts.filter(p => p.subcategory === filters.subcategory);
    }

    // Filter by certifications
    if (filters.certifications.length > 0) {
        tempProducts = tempProducts.filter(p => filters.certifications.every(cert => p.certifications?.includes(cert)));
    }

    // Specific filters
    if (filters.category === "cement" && filters.cementType && filters.cementType !== 'all') {
        tempProducts = tempProducts.filter(p => p.product_type === filters.cementType);
    }

    if (filters.category === "sand" && filters.sandType && filters.sandType !== 'all') {
        tempProducts = tempProducts.filter(p => p.sand_type === filters.sandType);
    }
    
    if (filters.category === "sand" && filters.granulometry && filters.granulometry !== 'all') {
        tempProducts = tempProducts.filter(p => p.granulometry === filters.granulometry);
    }

    if (filters.category === "bricks" && filters.brickType && filters.brickType !== 'all') {
        tempProducts = tempProducts.filter(p => p.brick_type === filters.brickType);
    }

    if (filters.category === "steel" && filters.steelType && filters.steelType !== 'all') {
        tempProducts = tempProducts.filter(p => p.steel_type === filters.steelType);
    }

    // Sort products
    tempProducts.sort((a, b) => {
        switch (filters.sortBy) {
            case 'price_low': return getPrice(a) - getPrice(b);
            case 'price_high': return getPrice(b) - getPrice(a);
            case 'popularity': return (b.sales_count || 0) - (a.sales_count || 0);
            case 'name':
            default: return a.name.localeCompare(b.name);
        }
    });

    setFilteredProducts(tempProducts);
  }, [products, filters, currentUser, getPrice]);

  useEffect(() => {
    filterAndSortProducts();
  }, [filterAndSortProducts]);

  const getPriceLabel = () => {
    if (!currentUser) return "Preço público";
    if (currentUser.user_type === 'company') return `Preço empresa (${currentUser.discount_percentage || 5}% OFF)`;
    return "Preço";
  };

  const addToCart = (product, quantity) => {
    const price = getPrice(product);

    if (!price || price <= 0) {
      toast.error("Não foi possível adicionar o produto");
      return;
    }

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existingItem = cart.find(item => item.id === product.id);

    let newCart;
    if (existingItem) {
      newCart = cart.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + quantity }
          : item
      );
    } else {
      newCart = [...cart, { 
        id: product.id, 
        name: product.name,
        price: price,
        image_url: product.image_url,
        quantity: quantity
      }];
    }

    localStorage.setItem('cart', JSON.stringify(newCart));
    window.dispatchEvent(new Event('cart-updated'));
    toast.success(`${quantity} x ${product.name} adicionado ao carrinho.`);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-3 md:py-6">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
        <div className="mb-4 md:mb-6">
          <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">Catálogo de Produtos</h1>
          <p className="text-sm md:text-base text-gray-600">{filteredProducts.length} produtos encontrados</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-3 md:gap-6">
          <aside className="w-full lg:w-1/4">
            <ProductFilters onFilterChange={handleFilterChange} initialFilters={filters} />
          </aside>

          <main className="w-full lg:w-3/4">
            <div className="flex justify-end mb-3 md:mb-4">
                <div className="flex gap-1 md:gap-2">
                    <Button variant={viewMode === 'grid' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('grid')}>
                      <Grid className="w-3 h-3 md:w-4 md:h-4" />
                    </Button>
                    <Button variant={viewMode === 'list' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('list')}>
                      <List className="w-3 h-3 md:w-4 md:h-4" />
                    </Button>
                </div>
            </div>

            {isLoading ? (
                <div className={`grid ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5' : 'grid-cols-1'} gap-2 md:gap-4`}>
                    {[...Array(10)].map((_, index) => (
                        <Card key={index} className="hover:shadow-lg transition-all duration-300">
                            <CardContent className={`p-2 md:p-3 ${viewMode === 'list' ? 'flex gap-4 items-center' : ''}`}>
                                <Skeleton className={`w-full bg-gray-200 rounded-lg ${viewMode === 'list' ? 'w-16 h-16 md:w-24 md:h-24' : 'h-20 md:h-32'}`} />
                                <div className="space-y-2 flex-1">
                                    <Skeleton className="h-3 md:h-4 w-3/4 bg-gray-200" />
                                    <Skeleton className="h-2 md:h-3 w-1/3 bg-gray-200" />
                                    <Skeleton className="h-6 md:h-8 w-full bg-gray-200" />
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <div className={`grid ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5' : 'grid-cols-1'} gap-2 md:gap-4`}>
                {filteredProducts.map((product) => (
                  <Card key={product.id} className="hover:shadow-lg transition-all duration-300 flex flex-col">
                    <CardContent className={`p-2 md:p-3 flex flex-col flex-1 ${viewMode === 'list' ? 'flex-row gap-2 md:gap-4 items-center' : ''}`}>
                      <div className={`relative ${viewMode === 'list' ? 'w-16 h-16 md:w-24 md:h-24 flex-shrink-0' : 'mb-2 md:mb-3'}`}>
                        <Link to={`${createPageUrl("ProductDetail")}?product=${product.id}`}>
                          <img
                            src={product.image_url || "https://images.unsplash.com/photo-1504307651254-35680f356dfd?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"}
                            alt={product.name}
                            className={`w-full object-cover rounded-lg cursor-pointer hover:opacity-90 transition-opacity ${viewMode === 'list' ? 'h-16 md:h-24' : 'h-20 md:h-32'}`}
                          />
                        </Link>
                        {product.sales_count > 0 && (
                          <Badge className="absolute top-0.5 left-0.5 md:top-1 md:left-1 bg-red-500 text-white text-xs px-1 py-0.5">
                            {product.sales_count}
                          </Badge>
                        )}
                        {product.is_sponsored && (
                          <Badge className="absolute top-0.5 right-0.5 md:top-1 md:right-1 bg-yellow-400 text-yellow-900 text-xs px-1 py-0.5">
                            <Star className="w-2 h-2 mr-0.5"/> 
                          </Badge>
                        )}
                      </div>

                      <div className={`flex flex-col flex-1 ${viewMode === 'list' ? 'flex-1' : ''}`}>
                        <Link to={`${createPageUrl("ProductDetail")}?product=${product.id}`}>
                          <h3 className="font-medium text-gray-900 mb-1 md:mb-2 hover:text-blue-600 cursor-pointer text-xs md:text-sm leading-tight line-clamp-2">
                            {product.name}
                          </h3>
                        </Link>

                        {viewMode === 'list' && product.description && (
                          <p className="text-xs text-gray-600 mb-1 md:mb-2 line-clamp-2">
                            {product.description}
                          </p>
                        )}
                        
                        <div className="flex-grow space-y-1 md:space-y-2">
                            <div className="flex items-center gap-1">
                              {Array(5).fill(0).map((_, i) => (
                                <Star key={i} className="w-2 h-2 fill-yellow-400 text-yellow-400" />
                              ))}
                              <span className="text-xs text-gray-500 ml-1">(4.8)</span>
                            </div>

                            <div className="mb-1 md:mb-2">
                              <p className="text-xs text-gray-500">{getPriceLabel()}</p>
                              <p className="text-sm md:text-base font-bold text-blue-600">
                                €{getPrice(product)?.toFixed(2)}
                              </p>
                              {product.stock_quantity !== null && product.stock_quantity !== undefined && (
                                <p className="text-xs text-gray-500">
                                  {product.stock_quantity} un. disponíveis
                                </p>
                              )}
                            </div>
                        </div>

                        <ProductQuantitySelector product={product} onAddToCart={addToCart} />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {filteredProducts.length === 0 && !isLoading && (
              <div className="text-center py-8 md:py-12">
                <Search className="w-8 h-8 md:w-12 md:h-12 text-gray-400 mx-auto mb-2" />
                <h3 className="text-base md:text-lg font-semibold">Nenhum produto encontrado</h3>
                <p className="text-sm md:text-base text-gray-500">Tente ajustar seus filtros.</p>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}