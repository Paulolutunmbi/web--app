import React from "react";
import { Clock, Shield, CreditCard, Users, Truck, Award } from "lucide-react";
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function BenefitsSection() {
  const benefits = [
    {
      icon: Clock,
      title: "Entrega Ultra-Rápida",
      description: "Receba seus materiais em até 2 horas, 7 dias por semana",
      color: "bg-blue-500",
      link: null
    },
    {
      icon: Shield,
      title: "Garantia de Qualidade",
      description: "Todos os produtos são verificados e aprovados pelos nossos especialistas",
      color: "bg-green-500",
      link: createPageUrl("Suppliers")
    },
    {
      icon: CreditCard,
      title: "Pagamento Seguro",
      description: "Integração com SIBS, MB Way e outros métodos seguros",
      color: "bg-purple-500",
      link: null
    },
    {
      icon: Users,
      title: "Preços Especiais",
      description: "Descontos exclusivos para empresas de construção cadastradas",
      color: "bg-orange-500",
      link: null
    },
    {
      icon: Truck,
      title: "Rede de Transportadores",
      description: "Transportadores especializados com veículos adequados",
      color: "bg-red-500",
      link: createPageUrl("Transporters")
    },
    {
      icon: Award,
      title: "Resolução de Litígios",
      description: "Sistema profissional para resolver qualquer problema",
      color: "bg-indigo-500",
      link: createPageUrl("DisputeCenter")
    }
  ];

  const BenefitCard = ({ benefit }) => (
    <div className="group">
      <div className="bg-gray-50 rounded-2xl p-8 text-center hover:shadow-lg transition-all duration-300 transform group-hover:-translate-y-2 h-full flex flex-col">
        <div className={`w-16 h-16 ${benefit.color} rounded-full mx-auto mb-6 flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
          <benefit.icon className="w-8 h-8 text-white" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-3">
          {benefit.title}
        </h3>
        <p className="text-gray-600 leading-relaxed flex-grow">
          {benefit.description}
        </p>
      </div>
    </div>
  );

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Por que escolher o Construpreço?
          </h2>
          <p className="text-xl text-gray-600">
            A plataforma mais completa para materiais de construção
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {benefits.map((benefit, index) => (
            benefit.link ? (
              <Link to={benefit.link} key={index} className="block h-full">
                <BenefitCard benefit={benefit} />
              </Link>
            ) : (
              <BenefitCard key={index} benefit={benefit} />
            )
          ))}
        </div>
      </div>
    </section>
  );
}