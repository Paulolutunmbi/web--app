import React from "react";
import { Users, Package, Truck, Clock } from "lucide-react";

export default function StatsSection() {
  const stats = [
    {
      icon: Users,
      value: "10,000+",
      label: "Profissionais Cadastrados",
      color: "text-blue-600"
    },
    {
      icon: Package,
      value: "50,000+",
      label: "Produtos Disponíveis",
      color: "text-green-600"
    },
    {
      icon: Truck,
      value: "500+",
      label: "Transportadores Ativos",
      color: "text-purple-600"
    },
    {
      icon: Clock,
      value: "1.8h",
      label: "Tempo Médio de Entrega",
      color: "text-orange-600"
    }
  ];

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className={`w-16 h-16 mx-auto mb-4 rounded-full bg-white shadow-lg flex items-center justify-center ${stat.color}`}>
                <stat.icon className="w-8 h-8" />
              </div>
              <div className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                {stat.value}
              </div>
              <div className="text-sm md:text-base text-gray-600">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}