
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Product, User } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Truck,
  Clock,
  Shield,
  ArrowRight,
  Star,
  TrendingUp,
  Users,
  Package,
  PlusCircle,
  Building,
  Square, // Ícone corrigido de 'Brick' para 'Square'
  Layers,
  Thermometer,
  Paintbrush2,
  Wrench,
  Droplets,
  Lightbulb,
  DoorOpen,
  Bath,
  Construction,
  // Ícones corrigidos
  Shapes,
  Home,
  Logs
} from "lucide-react";

import HeroSection from "../components/home/HeroSection";
import FeaturedProducts from "../components/home/FeaturedProducts";
import AdvertisementSection from "../components/home/AdvertisementSection";
import StatsSection from "../components/home/StatsSection";
import BenefitsSection from "../components/home/BenefitsSection";

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Tentar carregar usuário atual
      try {
        const user = await User.me();
        setCurrentUser(user);
      } catch (error) {
        // Usuário não logado - não é problema
      }

      // Carregar produtos em destaque (não patrocinados)
      const products = await Product.filter({ approved: true, is_sponsored: false }, '-sales_count', 8);

      // Enrich with supplier names
      if (products.length > 0) {
        const supplierIds = [...new Set(products.map(p => p.supplier_id).filter(Boolean))];
        if (supplierIds.length > 0) {
          const suppliers = await User.filter({ id: { '$in': supplierIds } });
          const supplierMap = new Map(suppliers.map(s => [s.id, s.company_name || s.full_name]));
          const enrichedProducts = products.map(p => ({
            ...p,
            supplier_name: supplierMap.get(p.supplier_id) || 'Fornecedor Anónimo'
          }));
          setFeaturedProducts(enrichedProducts);
        } else {
          setFeaturedProducts(products); // Set products even if no suppliers found
        }
      } else {
        setFeaturedProducts([]);
      }

    } catch (error) {
      if (error.name !== 'AbortError' && !error.message.includes('aborted')) {
        console.error("Erro ao carregar dados:", error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const isSupplier = currentUser && (currentUser.approved_roles?.includes('supplier') || currentUser.approved_roles?.includes('factory'));

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <HeroSection />

      {/* Stats Section */}
      <StatsSection />

      {isSupplier && (
        <section className="py-8 bg-blue-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <h3 className="text-lg font-semibold text-gray-800">Bem-vindo, Fornecedor!</h3>
                    <Link to={createPageUrl("AddProduct")}>
                        <Button>
                            <PlusCircle className="w-5 h-5 mr-2" />
                            Adicionar Novo Produto
                        </Button>
                    </Link>
                    <Link to={createPageUrl("Dashboard")}>
                        <Button variant="outline">
                            Ir para o Painel de Gestão
                        </Button>
                    </Link>
                </div>
            </div>
        </section>
      )}

      {/* Advertisement Section - Layout Horizontal */}
      <AdvertisementSection isLoading={isLoading} />

      {/* Featured Products */}
      <FeaturedProducts
        products={featuredProducts}
        currentUser={currentUser}
        isLoading={isLoading}
      />

      {/* Benefits Section */}
      <BenefitsSection />

      {/* Ad Banner Section */}
      <section className="py-16 bg-gradient-to-r from-blue-600 to-blue-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl p-8 md:p-12 text-center shadow-xl">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Mantenha a Sua Loja em Destaque
            </h2>
            <p className="text-xl text-gray-600 mb-8">
              Milhares de profissionais da construção veem esta área todos os dias.
            </p>
            <Link to={createPageUrl("Advertise")}>
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
                Destacar
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Explore por Categoria
            </h2>
            <p className="text-xl text-gray-600">
              Encontre exatamente o que precisa para sua obra
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {[
                { name: "Cimentos & Betões", icon: Building, color: "bg-gray-500", key: "cement" },
                { name: "Areias & Agregados", icon: Shapes, color: "bg-yellow-500", key: "sand" },
                { name: "Blocos & Tijolos", icon: Square, color: "bg-red-500", key: "bricks" },
                { name: "Estruturas Secas", icon: Layers, color: "bg-cyan-500", key: "drywall" },
                { name: "Telhados & Coberturas", icon: Home, color: "bg-amber-700", key: "roofing" },
                { name: "Isolamentos", icon: Thermometer, color: "bg-blue-500", key: "insulation" },
                { name: "Revestimentos", icon: Paintbrush2, color: "bg-teal-500", key: "finishes" },
                { name: "Madeiras", icon: Logs, color: "bg-amber-600", key: "wood" },
                { name: "Metais", icon: Construction, color: "bg-slate-600", key: "steel" },
                { name: "Canalização", icon: Droplets, color: "bg-sky-500", key: "plumbing" },
                { name: "Eletricidade", icon: Lightbulb, color: "bg-yellow-400", key: "electrical" },
                { name: "Ferramentas", icon: Wrench, color: "bg-orange-500", key: "tools" },
                { name: "Pinturas & Selantes", icon: Paintbrush2, color: "bg-purple-500", key: "paint" },
                { name: "Portas & Janelas", icon: DoorOpen, color: "bg-lime-600", key: "doors" },
                { name: "Casa de Banho", icon: Bath, color: "bg-pink-500", key: "bathroom" }
            ].map((category) => (
              <Link
                key={category.name}
                to={`${createPageUrl("Products")}?category=${encodeURIComponent(category.key)}`}
                className="group"
              >
                <Card className="hover:shadow-lg transition-all duration-300 transform group-hover:-translate-y-1">
                  <CardContent className="p-4 text-center">
                    <div className={`w-12 h-12 ${category.color} rounded-full mx-auto mb-3 flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                      <category.icon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-semibold text-sm text-gray-900 mb-1">{category.name}</h3>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section - Programa de Afiliados */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
            Transforma partilhas em ganhos.
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            {currentUser
              ? "Partilhe o seu código de afiliado e ganhe 5% de comissão sobre cada venda."
              : "Inscreva-se no programa de afiliados e por cada cliente que trouxer ganha 5% de comissão sobre as vendas."
            }
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {currentUser ? (
              <Link to={createPageUrl("Affiliates")}>
                <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
                  Partilhar Código de Afiliado
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            ) : (
              <Link to={createPageUrl("Register")}>
                <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
                  Inscrever-me no Programa
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
